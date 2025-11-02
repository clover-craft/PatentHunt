import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { type JobPosting, type ExpertApplication, type Industry } from "@shared/schema";
import { Loader2, MoreVertical, Eye, XCircle, CheckCircle, Briefcase, FileText, UserCheck, Clock } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function AdminJobs() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<ExpertApplication | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [applicationsModalOpen, setApplicationsModalOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  
  const ITEMS_PER_PAGE = 10;

  const { data: jobs, isLoading: jobsLoading } = useQuery<JobPosting[]>({
    queryKey: ["/api/admin/jobs"],
  });

  const { data: applications = [], isLoading: applicationsLoading } = useQuery<ExpertApplication[]>({
    queryKey: ["/api/admin/applications"],
  });

  const { data: industries = [], isLoading: industriesLoading } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
  });

  // Create industry lookup map
  const industryMap = useMemo(() => {
    return industries.reduce((map, industry) => {
      map[industry.id] = industry.name;
      return map;
    }, {} as Record<string, string>);
  }, [industries]);

  // Filter jobs based on search
  const filteredJobs = useMemo(() => {
    if (!jobs) return [];
    if (!searchQuery.trim()) return jobs;
    
    const query = searchQuery.toLowerCase();
    return jobs.filter(job => 
      job.title.toLowerCase().includes(query) ||
      job.jobNumber.toLowerCase().includes(query)
    );
  }, [jobs, searchQuery]);

  // Paginate filtered jobs
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredJobs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredJobs, currentPage]);

  const totalPages = Math.ceil(filteredJobs.length / ITEMS_PER_PAGE);

  // Get applications for selected job
  const jobApplications = useMemo(() => {
    if (!selectedJobId) return [];
    return applications.filter(app => app.jobPostingId === selectedJobId);
  }, [applications, selectedJobId]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalJobs = jobs?.length || 0;
    const openJobs = jobs?.filter(j => j.status === "open").length || 0;
    const totalApplications = applications.length;
    const pendingReviews = applications.filter(a => a.status === "submitted").length;
    
    return { totalJobs, openJobs, totalApplications, pendingReviews };
  }, [jobs, applications]);

  // Update job status mutation
  const updateJobStatusMutation = useMutation({
    mutationFn: async ({ jobId, status }: { jobId: string; status: string }) => {
      await apiRequest("PUT", `/api/admin/jobs/${jobId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/jobs"] });
      toast({
        title: "Job Updated",
        description: "Job status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update job status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update application status mutation
  const updateApplicationMutation = useMutation({
    mutationFn: async ({ applicationId, status, adminNotes }: { applicationId: string; status: string; adminNotes?: string }) => {
      await apiRequest("PUT", `/api/admin/applications/${applicationId}`, { status, adminNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
      toast({
        title: "Application Updated",
        description: "Application status has been updated successfully.",
      });
      setDetailModalOpen(false);
      setSelectedApplication(null);
      setAdminNotes("");
      setSelectedStatus("");
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update application. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      open: { color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", label: "Open" },
      draft: { color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200", label: "Draft" },
      closed: { color: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200", label: "Closed" },
      filled: { color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", label: "Filled" },
    };
    const variant = variants[status] || variants.draft;
    return <Badge className={variant.color}>{variant.label}</Badge>;
  };

  const getApplicationStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; label: string }> = {
      submitted: { color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", label: "Submitted" },
      reviewing: { color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200", label: "Reviewing" },
      accepted: { color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", label: "Accepted" },
      rejected: { color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200", label: "Rejected" },
    };
    const variant = variants[status] || variants.submitted;
    return <Badge className={variant.color}>{variant.label}</Badge>;
  };

  const handleViewApplications = (jobId: string) => {
    setSelectedJobId(jobId);
    setApplicationsModalOpen(true);
  };

  const handleViewDetails = (application: ExpertApplication) => {
    setSelectedApplication(application);
    setAdminNotes(application.adminNotes || "");
    setSelectedStatus(application.status);
    setDetailModalOpen(true);
  };

  const handleQuickStatusChange = (applicationId: string, status: string) => {
    updateApplicationMutation.mutate({ applicationId, status });
  };

  const handleSaveDetails = () => {
    if (!selectedApplication) return;
    updateApplicationMutation.mutate({
      applicationId: selectedApplication.id,
      status: selectedStatus,
      adminNotes: adminNotes || undefined,
    });
  };

  if (jobsLoading || applicationsLoading || industriesLoading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
            <Skeleton className="h-12 w-64" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
            <Skeleton className="h-96" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage expert job board postings and applications</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="stat-total-jobs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalJobs}</div>
            </CardContent>
          </Card>

          <Card data-testid="stat-open-jobs">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Jobs</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.openJobs}</div>
            </CardContent>
          </Card>

          <Card data-testid="stat-total-applications">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalApplications}</div>
            </CardContent>
          </Card>

          <Card data-testid="stat-pending-reviews">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pendingReviews}</div>
            </CardContent>
          </Card>
        </div>

        {/* Jobs Table */}
        <Card>
          <CardHeader>
            <CardTitle>Job Postings</CardTitle>
            <CardDescription>Manage all expert job postings</CardDescription>
            <div className="pt-4">
              <Input
                placeholder="Search by job number or title..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="max-w-md"
                data-testid="input-search-jobs"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table data-testid="table-jobs">
                <TableHeader>
                  <TableRow>
                    <TableHead>Job Number</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applications</TableHead>
                    <TableHead>Posted Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedJobs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No jobs found
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedJobs.map((job) => (
                      <TableRow key={job.id}>
                        <TableCell className="font-mono text-sm">{job.jobNumber}</TableCell>
                        <TableCell className="font-medium">{job.title}</TableCell>
                        <TableCell>{industryMap[job.industryId] || "Unknown"}</TableCell>
                        <TableCell>{getStatusBadge(job.status)}</TableCell>
                        <TableCell>{job.applicantCount}</TableCell>
                        <TableCell>{format(new Date(job.postedAt), "MMM d, yyyy")}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                data-testid={`button-actions-${job.id}`}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleViewApplications(job.id)}
                                data-testid={`button-view-applications-${job.id}`}
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Applications
                              </DropdownMenuItem>
                              {job.status === "open" && (
                                <DropdownMenuItem
                                  onClick={() => updateJobStatusMutation.mutate({ jobId: job.id, status: "closed" })}
                                  disabled={updateJobStatusMutation.isPending}
                                >
                                  <XCircle className="mr-2 h-4 w-4" />
                                  Close Job
                                </DropdownMenuItem>
                              )}
                              {job.status === "closed" && (
                                <DropdownMenuItem
                                  onClick={() => updateJobStatusMutation.mutate({ jobId: job.id, status: "open" })}
                                  disabled={updateJobStatusMutation.isPending}
                                >
                                  <CheckCircle className="mr-2 h-4 w-4" />
                                  Reopen Job
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Applications Modal */}
        <Dialog open={applicationsModalOpen} onOpenChange={setApplicationsModalOpen}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Applications</DialogTitle>
              <DialogDescription>
                {jobApplications.length} application{jobApplications.length !== 1 ? 's' : ''} for this job
              </DialogDescription>
            </DialogHeader>
            <div className="overflow-x-auto">
              <Table data-testid="table-applications">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Years Exp.</TableHead>
                    <TableHead>Degree</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobApplications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No applications yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    jobApplications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">{app.fullName}</TableCell>
                        <TableCell>{app.email}</TableCell>
                        <TableCell>{app.yearsExperience}</TableCell>
                        <TableCell>{app.highestDegree}</TableCell>
                        <TableCell>{getApplicationStatusBadge(app.status)}</TableCell>
                        <TableCell>{format(new Date(app.createdAt), "MMM d, yyyy")}</TableCell>
                        <TableCell className="text-right space-x-2">
                          {app.status === "submitted" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-green-600 border-green-600 hover:bg-green-50 dark:hover:bg-green-950"
                                onClick={() => handleQuickStatusChange(app.id, "accepted")}
                                disabled={updateApplicationMutation.isPending}
                                data-testid={`button-accept-${app.id}`}
                              >
                                <CheckCircle className="mr-1 h-3 w-3" />
                                Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                                onClick={() => handleQuickStatusChange(app.id, "rejected")}
                                disabled={updateApplicationMutation.isPending}
                                data-testid={`button-reject-${app.id}`}
                              >
                                <XCircle className="mr-1 h-3 w-3" />
                                Reject
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleViewDetails(app)}
                            data-testid={`button-view-details-${app.id}`}
                          >
                            <Eye className="mr-1 h-3 w-3" />
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </DialogContent>
        </Dialog>

        {/* Application Detail Modal */}
        <Dialog open={detailModalOpen} onOpenChange={setDetailModalOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Application Details</DialogTitle>
              <DialogDescription>
                Review and manage application
              </DialogDescription>
            </DialogHeader>
            {selectedApplication && (
              <div className="space-y-6">
                {/* Contact Information */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Contact Information</h3>
                  <Separator />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Full Name</Label>
                      <p className="font-medium">{selectedApplication.fullName}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Email</Label>
                      <p className="font-medium">{selectedApplication.email}</p>
                    </div>
                    {selectedApplication.phone && (
                      <div>
                        <Label className="text-muted-foreground">Phone</Label>
                        <p className="font-medium">{selectedApplication.phone}</p>
                      </div>
                    )}
                    {selectedApplication.location && (
                      <div>
                        <Label className="text-muted-foreground">Location</Label>
                        <p className="font-medium">{selectedApplication.location}</p>
                      </div>
                    )}
                    {selectedApplication.linkedinUrl && (
                      <div className="md:col-span-2">
                        <Label className="text-muted-foreground">LinkedIn</Label>
                        <a
                          href={selectedApplication.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {selectedApplication.linkedinUrl}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Professional Background */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Professional Background</h3>
                  <Separator />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Highest Degree</Label>
                      <p className="font-medium">{selectedApplication.highestDegree}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Years of Experience</Label>
                      <p className="font-medium">{selectedApplication.yearsExperience}</p>
                    </div>
                    {selectedApplication.currentPosition && (
                      <div className="md:col-span-2">
                        <Label className="text-muted-foreground">Current Position</Label>
                        <p className="font-medium">{selectedApplication.currentPosition}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Detailed Information */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Additional Information</h3>
                  <Separator />
                  <div className="space-y-4">
                    <div>
                      <Label className="text-muted-foreground">Specializations</Label>
                      <p className="mt-1 whitespace-pre-wrap">{selectedApplication.specializations}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Patent Experience</Label>
                      <p className="mt-1 whitespace-pre-wrap">{selectedApplication.patentExperience}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Why Interested</Label>
                      <p className="mt-1 whitespace-pre-wrap">{selectedApplication.whyInterested}</p>
                    </div>
                  </div>
                </div>

                {/* Status and Notes */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">Admin Actions</h3>
                  <Separator />
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="status">Status</Label>
                      <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                        <SelectTrigger id="status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="submitted">Submitted</SelectItem>
                          <SelectItem value="reviewing">Reviewing</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="adminNotes">Admin Notes (Optional)</Label>
                      <Textarea
                        id="adminNotes"
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Add internal notes about this application..."
                        rows={4}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setDetailModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSaveDetails}
                    disabled={updateApplicationMutation.isPending}
                  >
                    {updateApplicationMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
