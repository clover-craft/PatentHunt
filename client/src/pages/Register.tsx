import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Lightbulb, Eye, EyeOff } from "lucide-react";
import { Link, useLocation } from "wouter";

// Historic patent videos - artistic interpretations paying homage to great inventors
import edisonLightBulbVideo from "@assets/edison_light_bulb_artistic_interpretation.mp4";
import wattSteamEngineVideo from "@assets/watt_steam_engine_artistic_interpretation.mp4";
import magneticTapeRecorderVideo1 from "@assets/magnetic_tape_recorder_artistic_interpretation_v1.mp4";
import magneticTapeRecorderVideo2 from "@assets/magnetic_tape_recorder_artistic_interpretation_v2.mp4";

// Fallback patent drawings for variety
import telephonePatent from "@assets/stock_images/vintage_patent_drawi_c01c517f.jpg";
import televisionPatent from "@assets/stock_images/vintage_patent_drawi_654728ac.jpg";
import automobilePatent from "@assets/stock_images/vintage_patent_drawi_3cd570f3.jpg";

// Carousel items - mix of artistic video interpretations and historic drawings
const patentMedia = [
  { src: edisonLightBulbVideo, type: "video", inventor: "Thomas Edison", invention: "Incandescent Light Bulb", year: "1880" },
  { src: wattSteamEngineVideo, type: "video", inventor: "James Watt", invention: "Steam Engine", year: "1769" },
  { src: magneticTapeRecorderVideo1, type: "video", inventor: "Fritz Pfleumer", invention: "Magnetic Tape Recorder", year: "1928" },
  { src: telephonePatent, type: "image", inventor: "Alexander Graham Bell", invention: "Telephone", year: "1876" },
  { src: televisionPatent, type: "image", inventor: "Philo Farnsworth", invention: "Television System", year: "1927" },
  { src: automobilePatent, type: "image", inventor: "Karl Benz", invention: "Motorwagen", year: "1886" },
  { src: magneticTapeRecorderVideo2, type: "video", inventor: "Fritz Pfleumer", invention: "Magnetic Recording", year: "1928" },
];

const registerSchema = z.object({
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(20, "Username must be at most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Password must be at least 8 characters"),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords must match",
  path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Animated carousel - cycle through patent media every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % patentMedia.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterForm) => {
      const response = await apiRequest("POST", "/api/auth/register", {
        username: data.username,
        password: data.password,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Account created!",
        description: `Welcome to PatentHunt.AI, ${data.username}!`,
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      // Redirect to saved location or default to /generate
      const redirectTo = localStorage.getItem("redirectAfterLogin") || "/generate";
      localStorage.removeItem("redirectAfterLogin");
      
      setLocation(redirectTo);
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterForm) => {
    registerMutation.mutate(data);
  };

  const isPending = registerMutation.isPending;

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      {/* Animated Patent Background Carousel - Videos & Images */}
      <div className="absolute inset-0">
        {patentMedia.map((media, index) => (
          <div
            key={index}
            className="absolute inset-0 transition-opacity duration-2000 ease-in-out"
            style={{
              opacity: index === currentImageIndex ? 1 : 0,
            }}
          >
            {/* Render video or image based on type */}
            {media.type === "video" ? (
              <video
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
                src={media.src}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url(${media.src})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                }}
              />
            )}
            {/* Dark overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/60 to-black/70" />
          </div>
        ))}
        
        {/* Patent info overlay - bottom left */}
        <div className="absolute bottom-6 left-6 text-white/80 text-sm space-y-1 z-10">
          <p className="font-semibold text-white">
            {patentMedia[currentImageIndex].invention}
          </p>
          <p className="text-xs">
            {patentMedia[currentImageIndex].inventor} • {patentMedia[currentImageIndex].year}
          </p>
          <p className="text-xs italic">
            {patentMedia[currentImageIndex].type === "video" ? "Artistic Interpretation" : "Historic Patent Drawing"}
          </p>
        </div>

        {/* Carousel indicators */}
        <div className="absolute bottom-6 right-6 flex gap-2 z-10">
          {patentMedia.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentImageIndex(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentImageIndex 
                  ? 'w-8 bg-white' 
                  : 'w-2 bg-white/40 hover:bg-white/60'
              }`}
              aria-label={`View ${patentMedia[index].invention} patent`}
            />
          ))}
        </div>
      </div>

      {/* Register form with glass morphism effect */}
      <div className="w-full max-w-md space-y-8 relative z-20">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="p-3 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl shadow-2xl backdrop-blur-sm">
              <Lightbulb className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white drop-shadow-lg" data-testid="text-register-title">
            PatentHunt.AI
          </h1>
          <p className="text-white/90 drop-shadow-md">
            Transform industry problems into defensible patents
          </p>
        </div>

        <Card className="shadow-2xl border-0 backdrop-blur-md bg-white/95 dark:bg-gray-900/95" data-testid="card-register-form">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>
              Enter your details to start generating patent ideas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          data-testid="input-register-username"
                          placeholder="Enter your username"
                          disabled={isPending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type={showPassword ? "text" : "password"}
                            data-testid="input-register-password"
                            placeholder="Create a password (min 8 characters)"
                            disabled={isPending}
                            className="pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                            disabled={isPending}
                            data-testid="button-toggle-password-visibility"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            type={showConfirmPassword ? "text" : "password"}
                            data-testid="input-register-confirm"
                            placeholder="Confirm your password"
                            disabled={isPending}
                            className="pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            disabled={isPending}
                            data-testid="button-toggle-confirm-password-visibility"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                  data-testid="button-register-submit"
                  disabled={isPending}
                >
                  {isPending ? "Creating Account..." : "Create Account"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center">
            <div className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline" data-testid="link-to-login">
                Log in
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
