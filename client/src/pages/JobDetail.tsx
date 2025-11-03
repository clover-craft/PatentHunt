import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExpertApplicationSchema, type JobPosting } from "@shared/schema";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Briefcase, 
  DollarSign, 
  Calendar, 
  Users, 
  Loader2, 
  CheckCircle2,
  MapPin,
  Clock,
  Eye,
  Sparkles,
  Upload,
  FileText,
  Share2,
  Star,
  Award,
  TrendingUp,
  Shield,
  Zap
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

// Application form schema - omit jobPostingId as it comes from route params
// Add validation for required fields to prevent empty submissions
const applicationFormSchema = insertExpertApplicationSchema
  .omit({ jobPostingId: true, status: true })
  .extend({
    fullName: z.string().min(1, "Full name is required"),
    email: z.string().email("Valid email is required"),
    highestDegree: z.string().min(1, "Highest degree is required"),
    yearsExperience: z.number().min(0, "Years of experience must be 0 or greater"),
    specializations: z.string().min(10, "Please provide at least 10 characters describing your specializations"),
    patentExperience: z.string().min(10, "Please provide at least 10 characters describing your patent experience"),
    whyInterested: z.string().min(10, "Please provide at least 10 characters explaining why you're interested"),
  });
type ApplicationFormData = z.infer<typeof applicationFormSchema>;

export default function JobDetail() {
  const [, params] = useRoute("/experts/job/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [viewIncremented, setViewIncremented] = useState(false);
  
  const jobId = params?.id;

  // Invalidate job list when leaving this page (to show updated view count)
  useEffect(() => {
    return () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    };
  }, []);

  // Fetch job details
  const { data: job, isLoading, error } = useQuery<JobPosting>({
    queryKey: ["/api/jobs", jobId],
    queryFn: async () => {
      const response = await fetch(`/api/jobs/${jobId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Job posting not found");
        }
        throw new Error("Failed to fetch job posting");
      }
      return response.json();
    },
    enabled: !!jobId,
  });

  // Increment view count when page loads (only once)
  useEffect(() => {
    if (job && !viewIncremented) {
      fetch(`/api/jobs/${jobId}/view`, { method: "POST" })
        .then(() => setViewIncremented(true))
        .catch(console.error);
    }
  }, [job, jobId, viewIncremented]);

  // Application form
  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: undefined,
      linkedinUrl: undefined,
      location: undefined,
      highestDegree: "",
      yearsExperience: 0,
      currentPosition: undefined,
      specializations: "",
      patentExperience: "",
      whyInterested: "",
      resumeUrl: undefined,
    },
  });

  // Submit application mutation
  const submitApplicationMutation = useMutation({
    mutationFn: async (data: ApplicationFormData) => {
      const response = await apiRequest("POST", `/api/jobs/${jobId}/apply`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Application submitted successfully!",
        description: "We'll review your application and respond within 48-72 hours.",
      });
      setApplicationSubmitted(true);
      // Invalidate job query to update applicant count
      queryClient.invalidateQueries({ queryKey: ["/api/jobs", jobId] });
    },
    onError: (error: Error) => {
      const errorMessage = error.message || "Failed to submit application";
      toast({
        title: "Application failed",
        description: errorMessage.includes("duplicate") 
          ? "You have already applied to this position."
          : errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: ApplicationFormData) => {
    submitApplicationMutation.mutate(data);
  };

  const handleBackToJobBoard = () => {
    setLocation("/experts/opportunities");
  };

  const handleStartApplication = () => {
    setShowApplicationForm(true);
    // Smooth scroll to form
    setTimeout(() => {
      const formElement = document.getElementById('application-form');
      if (formElement) {
        formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <Skeleton className="h-8 w-3/4 mb-4" />
                  <div className="flex flex-wrap gap-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-6 w-32" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-1">
              <Card>
                <CardContent className="p-6">
                  <Skeleton className="h-24 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          <Button
            variant="outline"
            onClick={handleBackToJobBoard}
            data-testid="button-back"
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Job Board
          </Button>
          <Card>
            <CardContent className="p-12 text-center">
              <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Job Not Found</h3>
              <p className="text-muted-foreground mb-4">
                {error?.message || "This job posting could not be found."}
              </p>
              <Button onClick={handleBackToJobBoard}>
                Back to Job Board
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const daysAgo = Math.floor((new Date().getTime() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60 * 24));

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Back Button */}
        <Button
          variant="outline"
          onClick={handleBackToJobBoard}
          data-testid="button-back"
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Job Board
        </Button>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN - Job Details (60%) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Header Card */}
            <Card data-testid="card-job-detail" className="overflow-hidden">
              {/* Gradient Header */}
              <div className="h-2 bg-gradient-to-r from-purple-600 to-blue-600" />
              
              <CardHeader className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-gradient-to-r from-purple-100 to-blue-100 text-purple-800 dark:from-purple-900/50 dark:to-blue-900/50 dark:text-purple-200">
                    <Briefcase className="h-3 w-3 mr-1" />
                    Job #{job.jobNumber}
                  </Badge>
                  {job.status === 'open' && (
                    <Badge className="bg-gradient-to-r from-green-500 to-emerald-600 text-white">
                      <Zap className="h-3 w-3 mr-1" />
                      Open Position
                    </Badge>
                  )}
                  <Badge variant="outline" className="gap-1">
                    <Eye className="h-3 w-3" />
                    {job.viewCount} views
                  </Badge>
                </div>

                <div>
                  <h1 className="text-3xl md:text-4xl font-bold mb-2" data-testid="text-job-title">
                    {job.title}
                  </h1>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Sparkles className="h-4 w-4" />
                    <span className="font-medium">PatentHunt.ai Expert Opportunity</span>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
                  <div className="flex items-start gap-2">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                      <DollarSign className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Pay Range</p>
                      <p className="font-bold text-sm">${job.payMin}-${job.payMax}/hr</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/50">
                      <Calendar className="h-4 w-4 text-purple-700 dark:text-purple-300" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Posted</p>
                      <p className="font-bold text-sm">{daysAgo === 0 ? 'Today' : `${daysAgo}d ago`}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
                      <Users className="h-4 w-4 text-blue-700 dark:text-blue-300" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Applicants</p>
                      <p className="font-bold text-sm">{job.applicantCount}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/50">
                      <Award className="h-4 w-4 text-orange-700 dark:text-orange-300" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Experience</p>
                      <p className="font-bold text-sm">{job.yearsExperience}+ yrs</p>
                    </div>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Tabbed Content */}
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-4">
                <TabsTrigger value="details" data-testid="tab-details">
                  <FileText className="h-4 w-4 mr-2" />
                  Details
                </TabsTrigger>
                <TabsTrigger value="about" data-testid="tab-about">
                  <Sparkles className="h-4 w-4 mr-2" />
                  About
                </TabsTrigger>
                <TabsTrigger value="faq" data-testid="tab-faq">
                  <Shield className="h-4 w-4 mr-2" />
                  FAQ
                </TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Briefcase className="h-5 w-5" />
                      Job Description
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div
                      className="prose prose-sm md:prose-base dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ __html: job.htmlContent }}
                    />
                  </CardContent>
                </Card>

                {/* Key Highlights */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-yellow-500" />
                      Why This Opportunity Stands Out
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 text-white">
                          <TrendingUp className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">High-Impact Innovation</h4>
                          <p className="text-sm text-muted-foreground">
                            Shape cutting-edge patent concepts that could transform entire industries
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 text-white">
                          <DollarSign className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Competitive Compensation</h4>
                          <p className="text-sm text-muted-foreground">
                            Earn ${job.payMin}-${job.payMax}/hour for your specialized expertise
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 text-white">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Fully Remote</h4>
                          <p className="text-sm text-muted-foreground">
                            Work from anywhere while contributing to groundbreaking IP development
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="about">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-purple-600" />
                      About PatentHunt.ai
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-muted-foreground">
                      PatentHunt.ai is revolutionizing the patent development process by connecting cutting-edge 
                      AI technology with world-class subject matter experts. Our platform transforms industry 
                      problems into comprehensive, defensible patent concepts.
                    </p>
                    <div className="grid gap-4 pt-4">
                      <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20">
                        <Award className="h-6 w-6 text-purple-600 flex-shrink-0 mt-1" />
                        <div>
                          <h4 className="font-semibold mb-1">Industry Leadership</h4>
                          <p className="text-sm text-muted-foreground">
                            Working with Fortune 500 companies and innovative startups to secure their intellectual property
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
                        <Shield className="h-6 w-6 text-blue-600 flex-shrink-0 mt-1" />
                        <div>
                          <h4 className="font-semibold mb-1">Expert Network</h4>
                          <p className="text-sm text-muted-foreground">
                            Join a global community of top-tier patent experts, engineers, and innovators
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="faq">
                <Card>
                  <CardHeader>
                    <CardTitle>Frequently Asked Questions</CardTitle>
                    <CardDescription>
                      Everything you need to know about applying and working with us
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem value="item-1">
                        <AccordionTrigger>How long does the review process take?</AccordionTrigger>
                        <AccordionContent>
                          We typically review applications within 48-72 hours. Qualified candidates will be contacted 
                          for a brief technical interview to discuss the patent opportunity in detail.
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="item-2">
                        <AccordionTrigger>What is the expected time commitment?</AccordionTrigger>
                        <AccordionContent>
                          Most projects require {job.estimatedHours || '10-20'} hours of expert review and validation. 
                          You'll have flexibility to complete the work on your own schedule within the agreed timeframe.
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="item-3">
                        <AccordionTrigger>Do I need prior patent experience?</AccordionTrigger>
                        <AccordionContent>
                          While patent experience is valuable, we prioritize deep domain expertise. If you're a subject 
                          matter expert in the relevant field with strong technical knowledge, we encourage you to apply.
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="item-4">
                        <AccordionTrigger>How and when do I get paid?</AccordionTrigger>
                        <AccordionContent>
                          Payment is processed upon successful completion of the project deliverables. We offer multiple 
                          payment methods and can accommodate your preferred payment schedule (hourly or project-based).
                        </AccordionContent>
                      </AccordionItem>
                      <AccordionItem value="item-5">
                        <AccordionTrigger>Will I be named on the patent?</AccordionTrigger>
                        <AccordionContent>
                          As an expert consultant, you'll be validating and refining patent concepts. The original inventors 
                          retain patent rights, but your contribution will be professionally recognized in project documentation.
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Referral Section */}
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-lg bg-white/20">
                    <Share2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">Earn $750 by Referring Experts</h3>
                    <p className="text-white/90 mb-4">
                      Know someone perfect for this role? Refer qualified experts and earn $750 when they 
                      complete their first project.
                    </p>
                    <Button 
                      variant="secondary" 
                      className="bg-white text-purple-700 hover:bg-white/90"
                      onClick={handleBackToJobBoard}
                      data-testid="button-refer-expert"
                    >
                      Learn About Referrals
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Application Form Section */}
            {showApplicationForm && !applicationSubmitted && (
              <Card id="application-form" data-testid="card-application-form">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-2xl">
                    <Sparkles className="h-6 w-6 text-purple-600" />
                    Submit Your Application
                  </CardTitle>
                  <CardDescription className="text-base">
                    Complete the form below to apply for this expert opportunity. All fields marked with * are required.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                      {/* Personal Information Section */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Users className="h-5 w-5" />
                          Personal Information
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="fullName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Full Name*</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder="Dr. Jane Smith"
                                    data-testid="input-fullname"
                                    disabled={submitApplicationMutation.isPending}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email*</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    type="email"
                                    placeholder="jane.smith@example.com"
                                    data-testid="input-email"
                                    disabled={submitApplicationMutation.isPending}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    value={field.value || ""}
                                    type="tel"
                                    placeholder="+1 (555) 123-4567"
                                    data-testid="input-phone"
                                    disabled={submitApplicationMutation.isPending}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="location"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Location</FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    value={field.value || ""}
                                    placeholder="San Francisco, CA"
                                    data-testid="input-location"
                                    disabled={submitApplicationMutation.isPending}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="linkedinUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>LinkedIn Profile</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  value={field.value || ""}
                                  type="url"
                                  placeholder="https://linkedin.com/in/yourprofile"
                                  data-testid="input-linkedin"
                                  disabled={submitApplicationMutation.isPending}
                                />
                              </FormControl>
                              <FormDescription>
                                Optional but recommended for faster review
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Separator />

                      {/* Professional Background Section */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <Award className="h-5 w-5" />
                          Professional Background
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="highestDegree"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Highest Degree*</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                  disabled={submitApplicationMutation.isPending}
                                >
                                  <FormControl>
                                    <SelectTrigger data-testid="select-degree">
                                      <SelectValue placeholder="Select degree" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="Bachelor's">Bachelor's</SelectItem>
                                    <SelectItem value="Master's">Master's</SelectItem>
                                    <SelectItem value="PhD">PhD</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="yearsExperience"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Years of Experience*</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min="0"
                                    placeholder="10"
                                    data-testid="input-years"
                                    disabled={submitApplicationMutation.isPending}
                                    value={field.value}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      // Convert to number, default to 0 for empty string
                                      field.onChange(value === '' ? 0 : parseInt(value, 10));
                                    }}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="currentPosition"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Current Position</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  value={field.value || ""}
                                  placeholder="Senior Patent Analyst / Technical Consultant"
                                  data-testid="input-position"
                                  disabled={submitApplicationMutation.isPending}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="specializations"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Technical Specializations*</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="List your key areas of expertise (e.g., machine learning, biotech, semiconductors...)"
                                  data-testid="textarea-specializations"
                                  disabled={submitApplicationMutation.isPending}
                                  className="min-h-24 resize-none"
                                />
                              </FormControl>
                              <FormDescription>
                                Describe your technical domains and areas of deep expertise
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <Separator />

                      {/* Patent Experience Section */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          Patent & Innovation Experience
                        </h3>

                        <FormField
                          control={form.control}
                          name="patentExperience"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Patent Experience*</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Describe your patent-related experience, including any patents you've been named on, reviewed, or developed..."
                                  data-testid="textarea-patents"
                                  disabled={submitApplicationMutation.isPending}
                                  className="min-h-32 resize-none"
                                />
                              </FormControl>
                              <FormDescription>
                                Share any experience with patents, IP development, or innovation projects
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="whyInterested"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Why This Opportunity?*</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="What excites you about this patent development opportunity? How does it align with your expertise?"
                                  data-testid="textarea-interest"
                                  disabled={submitApplicationMutation.isPending}
                                  className="min-h-32 resize-none"
                                />
                              </FormControl>
                              <FormDescription>
                                Help us understand your motivation and fit for this project
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="resumeUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Resume / CV Link</FormLabel>
                              <FormControl>
                                <div className="flex flex-col gap-2">
                                  <div className="relative">
                                    <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                      {...field}
                                      value={field.value || ""}
                                      type="url"
                                      placeholder="https://drive.google.com/... or https://dropbox.com/..."
                                      data-testid="input-resume"
                                      disabled={submitApplicationMutation.isPending}
                                      className="pl-10"
                                    />
                                  </div>
                                </div>
                              </FormControl>
                              <FormDescription>
                                Provide a link to your resume (Google Drive, Dropbox, personal website, etc.)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Submit Button */}
                      <div className="pt-4">
                        <Button
                          type="submit"
                          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-lg py-6"
                          disabled={submitApplicationMutation.isPending}
                          data-testid="button-submit-application"
                        >
                          {submitApplicationMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Submitting Your Application...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="mr-2 h-5 w-5" />
                              Submit Application
                            </>
                          )}
                        </Button>
                        <p className="text-sm text-muted-foreground text-center mt-3">
                          By submitting, you agree to our Terms of Service and Privacy Policy
                        </p>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}

            {/* Success State */}
            {applicationSubmitted && (
              <Card className="overflow-hidden">
                <div className="h-2 bg-gradient-to-r from-green-500 to-emerald-600" />
                <CardContent className="p-12 text-center">
                  <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 mb-6">
                    <CheckCircle2 className="h-12 w-12 text-white" />
                  </div>
                  <h3 className="text-3xl font-bold mb-3" data-testid="text-success-message">
                    Application Submitted Successfully!
                  </h3>
                  <p className="text-lg text-muted-foreground mb-6 max-w-md mx-auto">
                    Thank you for applying! We'll review your application and respond within 48-72 hours.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button onClick={handleBackToJobBoard} size="lg" variant="outline">
                      Browse More Opportunities
                    </Button>
                    <Button 
                      onClick={() => setLocation("/")} 
                      size="lg"
                      className="bg-gradient-to-r from-purple-600 to-blue-600"
                    >
                      Return to Dashboard
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* RIGHT COLUMN - Sticky Sidebar (40%) */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 space-y-4">
              {/* Pay Card */}
              <Card className="overflow-hidden">
                <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-6 text-white">
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="h-5 w-5" />
                    <span className="text-sm font-medium opacity-90">Hourly Rate</span>
                  </div>
                  <div className="text-4xl font-bold mb-1">
                    ${job.payMin}-${job.payMax}
                  </div>
                  <p className="text-sm opacity-90">Per hour · Remote work</p>
                </div>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Contract Type
                      </span>
                      <span className="font-semibold">Hourly</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Location
                      </span>
                      <span className="font-semibold">Remote</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Posted
                      </span>
                      <span className="font-semibold">{formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}</span>
                    </div>
                    {job.estimatedHours && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Est. Hours
                        </span>
                        <span className="font-semibold">{job.estimatedHours} hours</span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  {!applicationSubmitted && !showApplicationForm && (
                    <Button
                      onClick={handleStartApplication}
                      className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-6 text-lg"
                      data-testid="button-start-application"
                    >
                      <Sparkles className="mr-2 h-5 w-5" />
                      Start Application
                    </Button>
                  )}

                  {showApplicationForm && !applicationSubmitted && (
                    <Button
                      onClick={() => {
                        const formElement = document.getElementById('application-form');
                        if (formElement) {
                          formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      variant="outline"
                      className="w-full"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back to Application
                    </Button>
                  )}

                  {applicationSubmitted && (
                    <div className="text-center py-4">
                      <CheckCircle2 className="h-8 w-8 mx-auto text-green-500 mb-2" />
                      <p className="font-semibold text-green-600 dark:text-green-400">
                        Application Submitted
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Social Proof Card */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                    Activity
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{job.viewCount} people viewed this</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{job.applicantCount} applications received</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tips Card */}
              <Card className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20 border-purple-200 dark:border-purple-800">
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-purple-600" />
                    Application Tips
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                      <span>Highlight relevant patent or IP experience</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                      <span>Be specific about your technical expertise</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                      <span>Include links to published work or LinkedIn</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
