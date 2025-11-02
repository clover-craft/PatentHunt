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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Briefcase, DollarSign, Calendar, Users, Loader2, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

// Application form schema - omit jobPostingId as it comes from route params
const applicationFormSchema = insertExpertApplicationSchema.omit({ jobPostingId: true });
type ApplicationFormData = z.infer<typeof applicationFormSchema>;

export default function JobDetail() {
  const [, params] = useRoute("/experts/job/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  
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
        description: "We'll review your application and get back to you soon.",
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "closed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "filled":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "draft":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <Card data-testid="card-job-detail">
            <CardHeader>
              <Skeleton className="h-8 w-3/4 mb-4" />
              <div className="flex flex-wrap gap-4">
                <Skeleton className="h-6 w-32" />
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
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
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

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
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

        {/* Job Details Card */}
        <Card data-testid="card-job-detail" className="mb-8">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                <Briefcase className="h-3 w-3 mr-1" />
                Job #{job.jobNumber}
              </Badge>
              <Badge className={getStatusColor(job.status)}>
                {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
              </Badge>
            </div>
            <CardTitle className="text-2xl md:text-3xl mb-2">{job.title}</CardTitle>
            <CardDescription className="text-base">
              Patent Expert Opportunity
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Job Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Pay Range</p>
                  <p className="font-semibold">${job.payMin}-${job.payMax}/hr</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Posted</p>
                  <p className="font-semibold">{format(new Date(job.postedAt), "MMM d, yyyy")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Applicants</p>
                  <p className="font-semibold">{job.applicantCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Experience</p>
                  <p className="font-semibold">{job.yearsExperience}+ years</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Job Description HTML Content */}
            <div
              className="prose prose-sm md:prose-base dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: job.htmlContent }}
            />
          </CardContent>
        </Card>

        {/* Application Form or Success Message */}
        {applicationSubmitted ? (
          <Card>
            <CardContent className="p-12 text-center">
              <CheckCircle2 className="h-16 w-16 mx-auto text-green-500 mb-4" />
              <h3 className="text-2xl font-semibold mb-2" data-testid="text-success-message">
                Application Submitted!
              </h3>
              <p className="text-muted-foreground mb-6">
                Thank you for applying to this position. We'll review your application and get back to you soon.
              </p>
              <Button onClick={handleBackToJobBoard}>
                Browse More Opportunities
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Apply for this Position</CardTitle>
              <CardDescription>
                Fill out the form below to submit your application. All required fields are marked with an asterisk (*).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                  {/* Full Name */}
                  <FormField
                    control={form.control}
                    name="fullName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name*</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="John Smith"
                            data-testid="input-fullname"
                            disabled={submitApplicationMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Email */}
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
                            placeholder="john.smith@example.com"
                            data-testid="input-email"
                            disabled={submitApplicationMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Phone */}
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

                  {/* LinkedIn URL */}
                  <FormField
                    control={form.control}
                    name="linkedinUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>LinkedIn URL</FormLabel>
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
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Location */}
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

                  {/* Highest Degree */}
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
                              <SelectValue placeholder="Select your highest degree" />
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

                  {/* Years of Experience */}
                  <FormField
                    control={form.control}
                    name="yearsExperience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Years of Experience*</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            placeholder="5"
                            data-testid="input-years"
                            disabled={submitApplicationMutation.isPending}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Current Position */}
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
                            placeholder="Senior Patent Analyst"
                            data-testid="input-position"
                            disabled={submitApplicationMutation.isPending}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Specializations */}
                  <FormField
                    control={form.control}
                    name="specializations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Specializations*</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="List your key technical specializations..."
                            data-testid="textarea-specializations"
                            disabled={submitApplicationMutation.isPending}
                            className="min-h-24 resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Patent Experience */}
                  <FormField
                    control={form.control}
                    name="patentExperience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Patent Experience*</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Describe your patent experience..."
                            data-testid="textarea-patents"
                            disabled={submitApplicationMutation.isPending}
                            className="min-h-24 resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Why Interested */}
                  <FormField
                    control={form.control}
                    name="whyInterested"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Why are you interested in this opportunity?*</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Why are you interested in this opportunity?"
                            data-testid="textarea-interest"
                            disabled={submitApplicationMutation.isPending}
                            className="min-h-24 resize-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitApplicationMutation.isPending}
                    data-testid="button-submit-application"
                  >
                    {submitApplicationMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting Application...
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
