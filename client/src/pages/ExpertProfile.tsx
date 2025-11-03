import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, X, AlertCircle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

const DOMAIN_INTERESTS = [
  "Software Engineering",
  "Legal",
  "Design",
  "Creative",
  "Hobby",
  "Medical",
  "Science",
  "Finance",
  "Generalist"
];

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIMEZONES = [
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Asia/Tokyo", "Asia/Shanghai", "Australia/Sydney"
];

const resumeTabSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  resumeUrl: z.string().optional(),
  summary: z.string().optional(),
});

const availabilityTabSchema = z.object({
  availabilityToStart: z.enum(["immediately", "1-week", "2-weeks", "1-month"]).optional(),
  preferredTimeCommitment: z.number().min(0).max(168).optional(),
  timezone: z.string().optional(),
  workingHours: z.any().optional(),
});

const workPreferencesTabSchema = z.object({
  domainInterests: z.array(z.string()).optional(),
  otherInterests: z.string().optional(),
  minCompensationFullTime: z.number().min(0).optional(),
  minCompensationPartTime: z.number().min(0).optional(),
});

const communicationsTabSchema = z.object({
  emailNotifications: z.boolean(),
  smsNotifications: z.boolean(),
  fullTimeOpportunities: z.boolean(),
  partTimeOpportunities: z.boolean(),
  referralOpportunities: z.boolean(),
  jobOpportunities: z.boolean(),
  workUpdates: z.boolean(),
  unsubscribeAll: z.boolean(),
});

const accountTabSchema = z.object({
  profilePictureUrl: z.string().optional(),
  generateProfilePicture: z.boolean(),
  payoutPreferencesSetup: z.boolean(),
});

export default function ExpertProfile() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("resume");
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [workingHours, setWorkingHours] = useState<Record<string, { enabled: boolean; start: string; end: string }>>({});
  
  // For MVP, use a hardcoded email. In production, get from session
  const userEmail = "expert@example.com";

  // Fetch expert profile
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["/api/expert/profile", userEmail],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/expert/profile?email=${encodeURIComponent(userEmail)}`);
        if (res.status === 404) {
          return null;
        }
        if (!res.ok) throw new Error("Failed to fetch profile");
        return res.json();
      } catch (err) {
        console.error("Error fetching profile:", err);
        return null;
      }
    },
  });

  // Resume Tab Form
  const resumeForm = useForm({
    resolver: zodResolver(resumeTabSchema),
    defaultValues: {
      fullName: profile?.fullName || "",
      email: profile?.email || userEmail,
      phone: profile?.phone || "",
      city: profile?.city || "",
      country: profile?.country || "",
      linkedinUrl: profile?.linkedinUrl || "",
      resumeUrl: profile?.resumeUrl || "",
      summary: profile?.summary || "",
    },
    values: profile ? {
      fullName: profile.fullName || "",
      email: profile.email || userEmail,
      phone: profile.phone || "",
      city: profile.city || "",
      country: profile.country || "",
      linkedinUrl: profile.linkedinUrl || "",
      resumeUrl: profile.resumeUrl || "",
      summary: profile.summary || "",
    } : undefined,
  });

  // Availability Tab Form
  const availabilityForm = useForm({
    resolver: zodResolver(availabilityTabSchema),
    defaultValues: {
      availabilityToStart: profile?.availabilityToStart || undefined,
      preferredTimeCommitment: profile?.preferredTimeCommitment || undefined,
      timezone: profile?.timezone || undefined,
      workingHours: profile?.workingHours || {},
    },
    values: profile ? {
      availabilityToStart: profile.availabilityToStart || undefined,
      preferredTimeCommitment: profile.preferredTimeCommitment || undefined,
      timezone: profile.timezone || undefined,
      workingHours: profile.workingHours || {},
    } : undefined,
  });

  // Work Preferences Tab Form
  const workPreferencesForm = useForm({
    resolver: zodResolver(workPreferencesTabSchema),
    defaultValues: {
      domainInterests: profile?.domainInterests || [],
      otherInterests: profile?.otherInterests || "",
      minCompensationFullTime: profile?.minCompensationFullTime || undefined,
      minCompensationPartTime: profile?.minCompensationPartTime || undefined,
    },
    values: profile ? {
      domainInterests: profile.domainInterests || [],
      otherInterests: profile.otherInterests || "",
      minCompensationFullTime: profile.minCompensationFullTime || undefined,
      minCompensationPartTime: profile.minCompensationPartTime || undefined,
    } : undefined,
  });

  // Communications Tab Form
  const communicationsForm = useForm({
    resolver: zodResolver(communicationsTabSchema),
    defaultValues: {
      emailNotifications: profile?.emailNotifications ?? true,
      smsNotifications: profile?.smsNotifications ?? false,
      fullTimeOpportunities: profile?.fullTimeOpportunities ?? true,
      partTimeOpportunities: profile?.partTimeOpportunities ?? true,
      referralOpportunities: profile?.referralOpportunities ?? true,
      jobOpportunities: profile?.jobOpportunities ?? true,
      workUpdates: profile?.workUpdates ?? true,
      unsubscribeAll: profile?.unsubscribeAll ?? false,
    },
    values: profile ? {
      emailNotifications: profile.emailNotifications ?? true,
      smsNotifications: profile.smsNotifications ?? false,
      fullTimeOpportunities: profile.fullTimeOpportunities ?? true,
      partTimeOpportunities: profile.partTimeOpportunities ?? true,
      referralOpportunities: profile.referralOpportunities ?? true,
      jobOpportunities: profile.jobOpportunities ?? true,
      workUpdates: profile.workUpdates ?? true,
      unsubscribeAll: profile.unsubscribeAll ?? false,
    } : undefined,
  });

  // Account Tab Form
  const accountForm = useForm({
    resolver: zodResolver(accountTabSchema),
    defaultValues: {
      profilePictureUrl: profile?.profilePictureUrl || "",
      generateProfilePicture: profile?.generateProfilePicture ?? false,
      payoutPreferencesSetup: profile?.payoutPreferencesSetup ?? false,
    },
    values: profile ? {
      profilePictureUrl: profile.profilePictureUrl || "",
      generateProfilePicture: profile.generateProfilePicture ?? false,
      payoutPreferencesSetup: profile.payoutPreferencesSetup ?? false,
    } : undefined,
  });

  // Update selected domains when profile loads
  useState(() => {
    if (profile?.domainInterests) {
      setSelectedDomains(profile.domainInterests);
    }
    if (profile?.workingHours) {
      setWorkingHours(profile.workingHours);
    }
  });

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!profile) {
        // Create profile
        return apiRequest("POST", "/api/expert/profile", {
          ...data,
          email: userEmail,
        });
      } else {
        // Update profile
        return apiRequest("PUT", `/api/expert/profile?email=${encodeURIComponent(userEmail)}`, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expert/profile"] });
      toast({
        title: "Success",
        description: "Profile saved successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save profile",
        variant: "destructive",
      });
    },
  });

  const handleSaveResume = resumeForm.handleSubmit((data) => {
    saveMutation.mutate(data);
  });

  const handleSaveAvailability = availabilityForm.handleSubmit((data) => {
    saveMutation.mutate({ ...data, workingHours });
  });

  const handleSaveWorkPreferences = workPreferencesForm.handleSubmit((data) => {
    saveMutation.mutate({ ...data, domainInterests: selectedDomains });
  });

  const handleSaveCommunications = communicationsForm.handleSubmit((data) => {
    saveMutation.mutate(data);
  });

  const handleSaveAccount = accountForm.handleSubmit((data) => {
    saveMutation.mutate(data);
  });

  const toggleDomain = (domain: string) => {
    setSelectedDomains(prev =>
      prev.includes(domain) ? prev.filter(d => d !== domain) : [...prev, domain]
    );
  };

  const toggleWorkingDay = (day: string) => {
    setWorkingHours(prev => ({
      ...prev,
      [day]: prev[day]?.enabled
        ? { ...prev[day], enabled: false }
        : { enabled: true, start: "09:00", end: "17:00" }
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" data-testid="loading-profile" />
      </div>
    );
  }

  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-foreground" data-testid="text-profile-title">Expert Profile</h1>
        <p className="text-muted-foreground mt-1">Manage your profile and preferences</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-8" data-testid="tabs-profile-navigation">
          <TabsTrigger value="resume" data-testid="tab-resume">Resume</TabsTrigger>
          <TabsTrigger value="availability" data-testid="tab-availability">Availability</TabsTrigger>
          <TabsTrigger value="work-preferences" data-testid="tab-work-preferences">Work Preferences</TabsTrigger>
          <TabsTrigger value="communications" data-testid="tab-communications">Communications</TabsTrigger>
          <TabsTrigger value="account" data-testid="tab-account">Account</TabsTrigger>
        </TabsList>

        {/* Resume Tab */}
        <TabsContent value="resume">
          <Card>
            <CardHeader>
              <CardTitle>Resume Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    data-testid="input-fullname"
                    {...resumeForm.register("fullName")}
                  />
                  {resumeForm.formState.errors.fullName && (
                    <p className="text-sm text-destructive">{resumeForm.formState.errors.fullName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    readOnly
                    disabled
                    data-testid="input-email"
                    {...resumeForm.register("email")}
                    className="bg-muted"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    data-testid="input-phone"
                    {...resumeForm.register("phone")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    data-testid="input-city"
                    {...resumeForm.register("city")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    data-testid="input-country"
                    {...resumeForm.register("country")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
                  <Input
                    id="linkedinUrl"
                    type="url"
                    placeholder="https://linkedin.com/in/yourprofile"
                    data-testid="input-linkedin"
                    {...resumeForm.register("linkedinUrl")}
                  />
                  {resumeForm.formState.errors.linkedinUrl && (
                    <p className="text-sm text-destructive">{resumeForm.formState.errors.linkedinUrl.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="resumeUrl">Resume URL</Label>
                <Input
                  id="resumeUrl"
                  placeholder="Upload resume to cloud and paste URL"
                  data-testid="input-resume-url"
                  {...resumeForm.register("resumeUrl")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="summary">Professional Summary</Label>
                <Textarea
                  id="summary"
                  rows={5}
                  placeholder="Brief overview of your experience and expertise..."
                  data-testid="textarea-summary"
                  {...resumeForm.register("summary")}
                />
              </div>

              <Button
                onClick={handleSaveResume}
                disabled={saveMutation.isPending}
                className="w-full"
                data-testid="button-save-resume"
              >
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Resume
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Availability Tab */}
        <TabsContent value="availability">
          <Card>
            <CardHeader>
              <CardTitle>Availability Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="availabilityToStart">Availability to Start</Label>
                  <Select
                    value={availabilityForm.watch("availabilityToStart")}
                    onValueChange={(value: any) => availabilityForm.setValue("availabilityToStart", value)}
                  >
                    <SelectTrigger id="availabilityToStart" data-testid="select-availability-start">
                      <SelectValue placeholder="Select availability" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="immediately">Immediately</SelectItem>
                      <SelectItem value="1-week">1 Week</SelectItem>
                      <SelectItem value="2-weeks">2 Weeks</SelectItem>
                      <SelectItem value="1-month">1 Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preferredTimeCommitment">Preferred Hours per Week</Label>
                  <Input
                    id="preferredTimeCommitment"
                    type="number"
                    min="0"
                    max="168"
                    placeholder="40"
                    data-testid="input-time-commitment"
                    {...availabilityForm.register("preferredTimeCommitment", { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={availabilityForm.watch("timezone")}
                    onValueChange={(value) => availabilityForm.setValue("timezone", value)}
                  >
                    <SelectTrigger id="timezone" data-testid="select-timezone">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map(tz => (
                        <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Working Hours by Weekday</Label>
                {WEEKDAYS.map(day => (
                  <div key={day} className="flex items-center gap-4 p-3 border rounded-lg" data-testid={`weekday-${day}`}>
                    <Switch
                      checked={workingHours[day]?.enabled || false}
                      onCheckedChange={() => toggleWorkingDay(day)}
                      data-testid={`switch-${day}`}
                    />
                    <span className="capitalize text-sm font-medium w-24">{day}</span>
                    {workingHours[day]?.enabled && (
                      <div className="flex gap-2 items-center">
                        <Input
                          type="time"
                          value={workingHours[day]?.start || "09:00"}
                          onChange={(e) => setWorkingHours(prev => ({
                            ...prev,
                            [day]: { ...prev[day], start: e.target.value }
                          }))}
                          className="w-32"
                          data-testid={`input-start-${day}`}
                        />
                        <span className="text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={workingHours[day]?.end || "17:00"}
                          onChange={(e) => setWorkingHours(prev => ({
                            ...prev,
                            [day]: { ...prev[day], end: e.target.value }
                          }))}
                          className="w-32"
                          data-testid={`input-end-${day}`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <Button
                onClick={handleSaveAvailability}
                disabled={saveMutation.isPending}
                className="w-full"
                data-testid="button-save-availability"
              >
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Availability
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Work Preferences Tab */}
        <TabsContent value="work-preferences">
          <Card>
            <CardHeader>
              <CardTitle>Work Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label>Domain Interests</Label>
                <div className="flex flex-wrap gap-2">
                  {DOMAIN_INTERESTS.map(domain => (
                    <Badge
                      key={domain}
                      variant={selectedDomains.includes(domain) ? "default" : "outline"}
                      className="cursor-pointer hover-elevate active-elevate-2"
                      onClick={() => toggleDomain(domain)}
                      data-testid={`badge-domain-${domain.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      {domain}
                      {selectedDomains.includes(domain) && (
                        <X className="ml-1 h-3 w-3" />
                      )}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="otherInterests">Other Interests</Label>
                <Textarea
                  id="otherInterests"
                  rows={3}
                  placeholder="Describe any other areas of interest..."
                  data-testid="textarea-other-interests"
                  {...workPreferencesForm.register("otherInterests")}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minCompensationFullTime">Min Annual Compensation (Full-Time)</Label>
                  <Input
                    id="minCompensationFullTime"
                    type="number"
                    min="0"
                    placeholder="120000"
                    data-testid="input-min-compensation-fulltime"
                    {...workPreferencesForm.register("minCompensationFullTime", { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minCompensationPartTime">Min Hourly Rate (Part-Time)</Label>
                  <Input
                    id="minCompensationPartTime"
                    type="number"
                    min="0"
                    placeholder="75"
                    data-testid="input-min-compensation-parttime"
                    {...workPreferencesForm.register("minCompensationPartTime", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <Button
                onClick={handleSaveWorkPreferences}
                disabled={saveMutation.isPending}
                className="w-full"
                data-testid="button-save-work-preferences"
              >
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Work Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Communications Tab */}
        <TabsContent value="communications">
          <Card>
            <CardHeader>
              <CardTitle>Communication Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label className="text-sm font-medium">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive updates via email</p>
                  </div>
                  <Switch
                    checked={communicationsForm.watch("emailNotifications")}
                    onCheckedChange={(checked) => communicationsForm.setValue("emailNotifications", checked)}
                    data-testid="switch-email-notifications"
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label className="text-sm font-medium">SMS Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive updates via text message</p>
                  </div>
                  <Switch
                    checked={communicationsForm.watch("smsNotifications")}
                    onCheckedChange={(checked) => communicationsForm.setValue("smsNotifications", checked)}
                    data-testid="switch-sms-notifications"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Opportunity Types</Label>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="text-sm">Full-Time Opportunities</Label>
                    <Switch
                      checked={communicationsForm.watch("fullTimeOpportunities")}
                      onCheckedChange={(checked) => communicationsForm.setValue("fullTimeOpportunities", checked)}
                      data-testid="switch-fulltime-opportunities"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="text-sm">Part-Time Opportunities</Label>
                    <Switch
                      checked={communicationsForm.watch("partTimeOpportunities")}
                      onCheckedChange={(checked) => communicationsForm.setValue("partTimeOpportunities", checked)}
                      data-testid="switch-parttime-opportunities"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="text-sm">Referral Opportunities</Label>
                    <Switch
                      checked={communicationsForm.watch("referralOpportunities")}
                      onCheckedChange={(checked) => communicationsForm.setValue("referralOpportunities", checked)}
                      data-testid="switch-referral-opportunities"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="text-sm">Job Opportunities</Label>
                    <Switch
                      checked={communicationsForm.watch("jobOpportunities")}
                      onCheckedChange={(checked) => communicationsForm.setValue("jobOpportunities", checked)}
                      data-testid="switch-job-opportunities"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <Label className="text-sm">Work Updates</Label>
                    <Switch
                      checked={communicationsForm.watch("workUpdates")}
                      onCheckedChange={(checked) => communicationsForm.setValue("workUpdates", checked)}
                      data-testid="switch-work-updates"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                    <Label className="text-sm font-medium">Unsubscribe from All</Label>
                    <Switch
                      checked={communicationsForm.watch("unsubscribeAll")}
                      onCheckedChange={(checked) => communicationsForm.setValue("unsubscribeAll", checked)}
                      data-testid="switch-unsubscribe-all"
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSaveCommunications}
                disabled={saveMutation.isPending}
                className="w-full"
                data-testid="button-save-communications"
              >
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Communication Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Account Tab */}
        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label>Profile Picture</Label>
                  {accountForm.watch("profilePictureUrl") ? (
                    <div className="mt-2">
                      <img
                        src={accountForm.watch("profilePictureUrl")}
                        alt="Profile"
                        className="w-24 h-24 rounded-full object-cover"
                        data-testid="img-profile-picture"
                      />
                    </div>
                  ) : (
                    <div className="mt-2 w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-muted-foreground text-sm">No image</span>
                    </div>
                  )}
                  <Input
                    type="url"
                    placeholder="Profile picture URL"
                    className="mt-2"
                    data-testid="input-profile-picture-url"
                    {...accountForm.register("profilePictureUrl")}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label className="text-sm font-medium">Auto-Generate Profile Picture</Label>
                    <p className="text-sm text-muted-foreground">Use AI to generate a profile picture</p>
                  </div>
                  <Switch
                    checked={accountForm.watch("generateProfilePicture")}
                    onCheckedChange={(checked) => accountForm.setValue("generateProfilePicture", checked)}
                    data-testid="switch-generate-profile-picture"
                  />
                </div>

                {!accountForm.watch("payoutPreferencesSetup") && (
                  <div className="flex items-start gap-3 p-4 border-l-4 border-accent bg-accent/10 rounded">
                    <AlertCircle className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-sm">Setup Payment Method</p>
                      <p className="text-sm text-muted-foreground">You need to set up your payout preferences before accepting contracts.</p>
                      <Button variant="outline" size="sm" className="mt-2" data-testid="button-setup-payout">
                        Setup Payout Preferences
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <Label className="text-sm font-medium">Payout Preferences Configured</Label>
                  <Switch
                    checked={accountForm.watch("payoutPreferencesSetup")}
                    onCheckedChange={(checked) => accountForm.setValue("payoutPreferencesSetup", checked)}
                    data-testid="switch-payout-preferences"
                  />
                </div>
              </div>

              <div className="pt-4 border-t space-y-3">
                <Button
                  variant="outline"
                  className="w-full"
                  data-testid="button-change-email"
                >
                  Change Email
                </Button>
                <Button
                  variant="destructive"
                  className="w-full"
                  data-testid="button-delete-account"
                >
                  Delete Account
                </Button>
              </div>

              <Button
                onClick={handleSaveAccount}
                disabled={saveMutation.isPending}
                className="w-full"
                data-testid="button-save-account"
              >
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Account Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
