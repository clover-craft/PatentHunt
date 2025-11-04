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

// Historic patent images paying homage to early inventors
import lightBulbPatent from "@assets/0_0_640_N_1762230465674.webp";
import telephonePatent from "@assets/stock_images/vintage_patent_drawi_c01c517f.jpg";
import televisionPatent from "@assets/stock_images/vintage_patent_drawi_654728ac.jpg";
import automobilePatent from "@assets/stock_images/vintage_patent_drawi_3cd570f3.jpg";
import computerPatent from "@assets/stock_images/vintage_patent_drawi_9a1e2c38.jpg";
import jetEnginePatent from "@assets/stock_images/vintage_patent_drawi_573d21b3.jpg";
import cassettePatent from "@assets/stock_images/vintage_patent_drawi_16ee5d4c.jpg";

const patentImages = [
  { src: lightBulbPatent, inventor: "Thomas Edison", invention: "Electric Lamp", year: "1880" },
  { src: telephonePatent, inventor: "Alexander Graham Bell", invention: "Telephone", year: "1876" },
  { src: televisionPatent, inventor: "Philo Farnsworth", invention: "Television", year: "1927" },
  { src: automobilePatent, inventor: "Karl Benz", invention: "Automobile", year: "1886" },
  { src: computerPatent, inventor: "Various Pioneers", invention: "Personal Computer", year: "1970s" },
  { src: jetEnginePatent, inventor: "Frank Whittle", invention: "Jet Engine", year: "1930" },
  { src: cassettePatent, inventor: "Philips", invention: "Cassette Tape", year: "1963" },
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

  // Animated carousel - cycle through patent images every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % patentImages.length);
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
      {/* Animated Patent Background Carousel */}
      <div className="absolute inset-0">
        {patentImages.map((patent, index) => (
          <div
            key={index}
            className="absolute inset-0 transition-opacity duration-2000 ease-in-out"
            style={{
              opacity: index === currentImageIndex ? 1 : 0,
              backgroundImage: `url(${patent.src})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {/* Dark overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/60 to-black/70" />
          </div>
        ))}
        
        {/* Patent info overlay - bottom left */}
        <div className="absolute bottom-6 left-6 text-white/80 text-sm space-y-1 z-10">
          <p className="font-semibold text-white">
            {patentImages[currentImageIndex].invention}
          </p>
          <p className="text-xs">
            {patentImages[currentImageIndex].inventor} • {patentImages[currentImageIndex].year}
          </p>
          <p className="text-xs italic">Historic Patent Drawing</p>
        </div>

        {/* Carousel indicators */}
        <div className="absolute bottom-6 right-6 flex gap-2 z-10">
          {patentImages.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentImageIndex(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentImageIndex 
                  ? 'w-8 bg-white' 
                  : 'w-2 bg-white/40 hover:bg-white/60'
              }`}
              aria-label={`View ${patentImages[index].invention} patent`}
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
