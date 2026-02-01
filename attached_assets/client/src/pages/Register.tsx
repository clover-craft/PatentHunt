import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Lightbulb, Eye, EyeOff, Briefcase, UserCog, TrendingUp } from "lucide-react";
import { Link, useLocation } from "wouter";

// Carousel items - artistic video interpretations paying homage to great inventors
// Videos are served from the public folder for reliable production deployment
const patentMedia = [
  { src: "/videos/edison_light_bulb_artistic_interpretation.mp4", type: "video", inventor: "Thomas Edison", invention: "Incandescent Light Bulb", year: "1880" },
  { src: "/videos/watt_steam_engine_artistic_interpretation.mp4", type: "video", inventor: "James Watt", invention: "Steam Engine", year: "1769" },
  { src: "/videos/magnetic_tape_recorder_artistic_interpretation_v1.mp4", type: "video", inventor: "Fritz Pfleumer", invention: "Magnetic Tape Recorder", year: "1928" },
  { src: "/videos/magnetic_tape_recorder_artistic_interpretation_v2.mp4", type: "video", inventor: "Fritz Pfleumer", invention: "Magnetic Recording", year: "1928" },
];

const registerSchema = z.object({
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters")
    .regex(/^[a-zA-Z0-9_@.]+$/, "Username can only contain letters, numbers, @, ., and underscores"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["inventor", "expert", "investor"], { required_error: "Please select a role" }),
  // Common fields
  industry: z.string().optional(),
  referralSource: z.string().optional(),
  referredBy: z.string().optional(),
  // Inventor-specific fields
  linkedinBio: z.string().optional(),
  patentCount: z.enum(["0", "1-5", "6-10", "11+"]).optional(),
  patentFamiliarity: z.enum(["beginner", "intermediate", "expert"]).optional(),
  // Expert-specific fields
  linkedinUrl: z.string().optional(),
  ndaAccepted: z.boolean().optional(),
  // Investor-specific fields
  investmentFocus: z.string().optional(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords must match",
  path: ["confirmPassword"],
}).refine(data => {
  // Validate inventor-specific required fields
  if (data.role === "inventor") {
    return !!(data.industry && data.linkedinBio && data.referredBy && data.patentCount && data.patentFamiliarity);
  }
  // Validate expert-specific required fields
  if (data.role === "expert") {
    return !!(data.industry && data.linkedinUrl && data.referredBy && data.ndaAccepted);
  }
  // Validate investor-specific required fields
  if (data.role === "investor") {
    return !!(data.industry && data.investmentFocus && data.referredBy);
  }
  return true;
}, {
  message: "Please fill in all required fields for your role",
  path: ["role"],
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
      role: undefined,
      industry: "",
      referralSource: "",
      referredBy: "",
      linkedinBio: "",
      patentCount: undefined,
      patentFamiliarity: undefined,
      linkedinUrl: "",
      ndaAccepted: false,
      investmentFocus: "",
    },
  });

  const selectedRole = form.watch("role");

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
        role: data.role,
        industry: data.industry || undefined,
        referralSource: data.referralSource || undefined,
        referredBy: data.referredBy || undefined,
        linkedinBio: data.linkedinBio || undefined,
        linkedinUrl: data.linkedinUrl || undefined,
        patentCount: data.patentCount || undefined,
        patentFamiliarity: data.patentFamiliarity || undefined,
        ndaAccepted: data.ndaAccepted || undefined,
        investmentFocus: data.investmentFocus || undefined,
      });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      
      // Check if user is approved (admin might be auto-approved)
      if (data.isApproved) {
        toast({
          title: "Account created!",
          description: `Welcome to PatentHunt.AI, ${data.username}!`,
        });
        
        // Role-based redirect after registration
        let redirectTo = localStorage.getItem("redirectAfterLogin");
        localStorage.removeItem("redirectAfterLogin");
        
        // If no saved redirect, use role-based defaults
        if (!redirectTo) {
          switch (data.role) {
            case "investor":
              redirectTo = "/experts/opportunities";
              break;
            case "expert":
              redirectTo = "/home";
              break;
            case "inventor":
            default:
              redirectTo = "/generate";
              break;
          }
        }
        
        setLocation(redirectTo);
      } else {
        // User requires admin approval
        toast({
          title: "Registration Submitted!",
          description: "Your account is pending approval. You will receive access once an administrator reviews your registration.",
        });
        
        // Clear any redirect and go to pending page or login
        localStorage.removeItem("redirectAfterLogin");
        setLocation("/login?pending=true");
      }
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
            className="absolute inset-0 transition-opacity ease-in-out"
            style={{
              opacity: index === currentImageIndex ? 1 : 0,
              transitionDuration: '3500ms',
            }}
          >
            {/* Render video */}
            <video
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
              src={media.src}
            />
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
            Artistic Interpretation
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
            Validating and commercializing breakthrough innovations
          </p>
        </div>

        <Card className="shadow-2xl border-0 backdrop-blur-md bg-white/95 dark:bg-gray-900/95" data-testid="card-register-form">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Create Account</CardTitle>
            <CardDescription>
              Join AI Venture Holdings' innovation validation platform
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
                          placeholder="Enter your username or email"
                          disabled={isPending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Role Selection */}
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>I am a...</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                        <FormControl>
                          <SelectTrigger data-testid="select-role">
                            <SelectValue placeholder="Select your role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="inventor" data-testid="option-inventor">
                            <div className="flex items-center gap-2">
                              <Briefcase className="h-4 w-4" />
                              <span>Internal Team - I create and manage innovation opportunities</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="expert" data-testid="option-expert">
                            <div className="flex items-center gap-2">
                              <UserCog className="h-4 w-4" />
                              <span>Expert - I validate technical feasibility and IP protectability</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="investor" data-testid="option-investor">
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4" />
                              <span>Investor - I acquire validated IP bundles and innovation portfolios</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Common Fields - shown for both roles */}
                {selectedRole && (
                  <>
                    <FormField
                      control={form.control}
                      name="industry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Industry *</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              data-testid="input-industry"
                              placeholder="e.g., Software, Healthcare, Finance"
                              disabled={isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="referredBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Referred by *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                            <FormControl>
                              <SelectTrigger data-testid="select-referred-by">
                                <SelectValue placeholder="Select who referred you" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Mike">Mike</SelectItem>
                              <SelectItem value="Corbin">Corbin</SelectItem>
                              <SelectItem value="Giresh">Giresh</SelectItem>
                              <SelectItem value="KG">KG</SelectItem>
                              <SelectItem value="Geoff">Geoff</SelectItem>
                              <SelectItem value="Jon">Jon</SelectItem>
                              <SelectItem value="Coby">Coby</SelectItem>
                              <SelectItem value="Alex">Alex</SelectItem>
                              <SelectItem value="Preston">Preston</SelectItem>
                              <SelectItem value="NICK">NICK</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {/* Inventor-Specific Fields */}
                {selectedRole === "inventor" && (
                  <>
                    <FormField
                      control={form.control}
                      name="linkedinBio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>LinkedIn Bio / Professional Summary *</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              data-testid="input-linkedin-bio"
                              placeholder="Tell us about your professional background..."
                              disabled={isPending}
                              rows={3}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="patentCount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Patents You've Filed *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                            <FormControl>
                              <SelectTrigger data-testid="select-patent-count">
                                <SelectValue placeholder="Select range" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="0">0 - First time filer</SelectItem>
                              <SelectItem value="1-5">1-5 patents</SelectItem>
                              <SelectItem value="6-10">6-10 patents</SelectItem>
                              <SelectItem value="11+">11+ patents</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="patentFamiliarity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Patent Process Familiarity *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                            <FormControl>
                              <SelectTrigger data-testid="select-familiarity">
                                <SelectValue placeholder="Select your experience level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner - New to patents</SelectItem>
                              <SelectItem value="intermediate">Intermediate - Filed a few patents</SelectItem>
                              <SelectItem value="expert">Expert - Extensive patent experience</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {/* Expert-Specific Fields */}
                {selectedRole === "expert" && (
                  <>
                    <FormField
                      control={form.control}
                      name="linkedinUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>LinkedIn Profile URL *</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              data-testid="input-linkedin-url"
                              placeholder="https://linkedin.com/in/yourprofile"
                              disabled={isPending}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="ndaAccepted"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={isPending}
                              data-testid="checkbox-nda"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>
                              I agree to sign an NDA before accessing confidential patent information *
                            </FormLabel>
                            <FormDescription className="text-xs">
                              All experts must sign a Non-Disclosure Agreement to protect intellectual property.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                      <p className="text-xs text-yellow-800 dark:text-yellow-200">
                        <strong>Note for Experts:</strong> Your account requires approval from AI Venture Holdings before you can access validation opportunities. You'll be notified once approved.
                      </p>
                    </div>
                  </>
                )}

                {/* Investor-Specific Fields */}
                {selectedRole === "investor" && (
                  <>
                    <FormField
                      control={form.control}
                      name="investmentFocus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Investment Focus *</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              data-testid="input-investment-focus"
                              placeholder="Describe your investment thesis and areas of interest (e.g., Early-stage medical devices, AI/ML technologies, sustainable energy solutions...)"
                              disabled={isPending}
                              rows={4}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Help us match you with relevant patent opportunities
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="linkedinUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>LinkedIn Profile URL (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              data-testid="input-investor-linkedin"
                              placeholder="https://linkedin.com/in/yourprofile"
                              disabled={isPending}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Adding your LinkedIn helps build credibility
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
                      <p className="text-xs text-blue-800 dark:text-blue-200">
                        <strong>Note for Investors:</strong> You'll receive access to validated IP bundles and innovation portfolios curated by AI Venture Holdings.
                      </p>
                    </div>
                  </>
                )}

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
