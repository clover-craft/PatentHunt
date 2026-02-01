import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest, getAdminHeaders } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Sparkles, 
  Briefcase, 
  FileText, 
  Users, 
  AlertCircle,
  MoreVertical,
  Plus,
  Search,
  Eye,
  Check,
  X,
  UserCheck,
  LogOut,
  Home,
  Settings,
  TrendingUp,
  DollarSign,
  Trash2,
  Lightbulb,
  Shield
} from "lucide-react";
import { format } from "date-fns";
import type { JobPosting, ExpertApplication, Industry, SavedPatent } from "@shared/schema";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Auth check
  const [adminUsername, setAdminUsername] = useState("");
  
  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    const username = localStorage.getItem("adminUsername");
    
    if (!token || !username) {
      toast({
        title: "Admin Login Required",
        description: "Please log in using the Admin Login page to access the dashboard.",
        variant: "destructive",
      });
      setLocation("/admin/login");
      return;
    }
    
    setAdminUsername(username);
  }, [setLocation, toast]);

  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [viewingApplications, setViewingApplications] = useState(false);
  const [deleteConfirmJob, setDeleteConfirmJob] = useState<string | null>(null);
  const [statusUpdateApp, setStatusUpdateApp] = useState<{ id: string; newStatus: string } | null>(null);
  const [createJobModalOpen, setCreateJobModalOpen] = useState(false);
  const [viewingPatent, setViewingPatent] = useState<any | null>(null);

  // Fetch data
  const { data: jobs = [], isLoading: loadingJobs } = useQuery<JobPosting[]>({
    queryKey: ["/api/admin/jobs"],
    queryFn: async () => {
      const headers = getAdminHeaders();
      const response = await fetch("/api/admin/jobs", { headers });
      if (!response.ok) throw new Error("Failed to fetch jobs");
      return response.json();
    },
  });

  const { data: industries = [] } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
  });

  const { data: applications = [], isLoading: loadingApplications } = useQuery<ExpertApplication[]>({
    queryKey: ["/api/admin/applications", selectedJob?.id],
    enabled: viewingApplications && !!selectedJob,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedJob?.id) params.append("jobPostingId", selectedJob.id);
      
      // Use centralized admin headers helper for consistent authorization
      const headers = getAdminHeaders();
      
      const response = await fetch(`/api/admin/applications?${params}`, { headers });
      if (!response.ok) throw new Error("Failed to fetch applications");
      return response.json();
    },
  });

  // Public Pool Patents Query
  const { data: publicPoolPatents = [], isLoading: loadingPublicPool } = useQuery<any[]>({
    queryKey: ["/api/patents/public-pool"],
    queryFn: async () => {
      const headers = getAdminHeaders();
      const response = await fetch("/api/patents/public-pool", { headers });
      if (!response.ok) throw new Error("Failed to fetch public pool patents");
      return response.json();
    },
  });

  // Mutations
  const updateApplicationStatus = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      return apiRequest("PUT", `/api/admin/applications/${id}`, { status, adminNotes: notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/applications"] });
      toast({ title: "Application status updated successfully" });
      setStatusUpdateApp(null);
    },
    onError: () => {
      toast({ title: "Failed to update application status", variant: "destructive" });
    },
  });

  const updateJobStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("PUT", `/api/admin/jobs/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/jobs"] });
      toast({ title: "Job status updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update job status", variant: "destructive" });
    },
  });

  const deleteJob = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/jobs/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/jobs"] });
      toast({ title: "Job deleted successfully" });
      setDeleteConfirmJob(null);
    },
    onError: () => {
      toast({ title: "Failed to delete job", variant: "destructive" });
    },
  });

  const createManualJob = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/admin/jobs/manual", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/jobs"] });
      toast({ title: "Manual job created successfully" });
      setCreateJobModalOpen(false);
    },
    onError: (error) => {
      toast({ title: "Failed to create job", description: error.message, variant: "destructive" });
    },
  });

  // Public Pool Patent Review Mutations
  const reviewPublicPoolPatent = useMutation({
    mutationFn: async ({ patentId, action }: { patentId: string; action: "approve" | "reject" | "delete" }) => {
      return apiRequest("PATCH", `/api/patents/${patentId}/review`, { action });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/patents/public-pool"] });
      toast({ 
        title: "Success", 
        description: `Patent ${variables.action === "delete" ? "deleted" : variables.action + "d"} successfully` 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to review patent", variant: "destructive" });
    },
  });

  // Filter jobs
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = !searchQuery || job.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || job.status === statusFilter;
    const matchesIndustry = industryFilter === "all" || job.industryId === industryFilter;
    return matchesSearch && matchesStatus && matchesIndustry;
  });

  // Calculate stats
  const stats = {
    totalJobs: jobs.length,
    openJobs: jobs.filter(j => j.status === "open").length,
    totalApplications: jobs.reduce((sum, j) => sum + (j.applicantCount || 0), 0),
    pendingReviews: 0, // Would need to calculate from applications
  };

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");
    setLocation("/admin/login");
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      open: { className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200", label: "Open" },
      draft: { className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200", label: "Draft" },
      filled: { className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200", label: "Filled" },
      closed: { className: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200", label: "Closed" },
    };
    const variant = variants[status] || variants.open;
    return <Badge className={`${variant.className} no-default-hover-elevate no-default-active-elevate`}>{variant.label}</Badge>;
  };

  const getIndustryName = (industryId: string) => {
    return industries.find(i => i.id === industryId)?.name || "Unknown";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 w-full border-b bg-card shadow-sm">
        <div className="flex h-16 items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3 hover-elevate rounded-lg px-2 py-1 -ml-2 cursor-pointer" data-testid="link-home">
            <Sparkles className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            <h1 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 dark:from-purple-400 dark:to-blue-400 bg-clip-text text-transparent">Patent Hunt Admin</h1>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome back, <span className="font-semibold">{adminUsername}</span>
            </span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout}
              data-testid="button-admin-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>
      <div className="container mx-auto p-6 space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalJobs}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Open Jobs</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.openJobs}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalApplications}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.pendingReviews}</div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for Jobs and Public Pool */}
        <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList data-testid="tabs-admin-dashboard">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
            <TabsTrigger value="jobs">Job Management</TabsTrigger>
            <TabsTrigger value="public-pool" data-testid="tab-public-pool">Public Pool</TabsTrigger>
            <TabsTrigger value="expert-reviews" data-testid="tab-expert-reviews">Expert Reviews</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-users">User Management</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab - Analytics Overview */}
          <TabsContent value="dashboard">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Admin Dashboard Overview</CardTitle>
                  <CardDescription>Key metrics and recent activity</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Recent Activity */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                        <Briefcase className="h-5 w-5 text-blue-600" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Job Postings</p>
                          <p className="text-xs text-muted-foreground">{stats.totalJobs} total jobs, {stats.openJobs} currently open</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                        <Users className="h-5 w-5 text-green-600" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Applications</p>
                          <p className="text-xs text-muted-foreground">{stats.totalApplications} applications received</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                        <FileText className="h-5 w-5 text-purple-600" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Public Pool Patents</p>
                          <p className="text-xs text-muted-foreground">{publicPoolPatents.length} visitor patents awaiting review</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button 
                        variant="outline" 
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => setCreateJobModalOpen(true)}
                        data-testid="button-quick-create-job"
                      >
                        <Plus className="h-6 w-6" />
                        <div>
                          <p className="font-semibold">Create Job</p>
                          <p className="text-xs text-muted-foreground">New job posting</p>
                        </div>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => {
                          const tabsList = document.querySelector('[data-testid="tabs-admin-dashboard"]');
                          const publicPoolTab = tabsList?.querySelector('[data-testid="tab-public-pool"]') as HTMLElement;
                          publicPoolTab?.click();
                        }}
                        data-testid="button-quick-review-patents"
                      >
                        <FileText className="h-6 w-6" />
                        <div>
                          <p className="font-semibold">Review Patents</p>
                          <p className="text-xs text-muted-foreground">{publicPoolPatents.length} pending</p>
                        </div>
                      </Button>
                      <Button 
                        variant="outline" 
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => setLocation("/")}
                        data-testid="button-quick-view-site"
                      >
                        <Home className="h-6 w-6" />
                        <div>
                          <p className="font-semibold">View Site</p>
                          <p className="text-xs text-muted-foreground">Public homepage</p>
                        </div>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Opportunities Tab - Public Job Board View */}
          <TabsContent value="opportunities">
            <Card>
              <CardHeader>
                <CardTitle>Expert Opportunities</CardTitle>
                <CardDescription>Public job board visible to all experts</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {loadingJobs ? (
                    <div className="text-center py-12 text-muted-foreground">
                      Loading opportunities...
                    </div>
                  ) : jobs.filter(j => j.status === "open").length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      No open opportunities available
                    </div>
                  ) : (
                    jobs.filter(j => j.status === "open").map((job) => (
                      <Card key={job.id} className="hover-elevate" data-testid={`card-opportunity-${job.id}`}>
                        <CardHeader>
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <CardTitle className="text-lg">{job.title}</CardTitle>
                              <CardDescription className="mt-1">
                                <div className="flex items-center gap-4 mt-2">
                                  <span className="flex items-center gap-1 text-sm">
                                    <Briefcase className="h-4 w-4" />
                                    {getIndustryName(job.industryId)}
                                  </span>
                                  <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 font-semibold">
                                    <DollarSign className="h-4 w-4" />
                                    ${job.payMin} - ${job.payMax}/hr
                                  </span>
                                </div>
                              </CardDescription>
                            </div>
                            <div className="text-right">
                              <Badge variant="secondary">Job #{job.jobNumber}</Badge>
                              <p className="text-xs text-muted-foreground mt-2">
                                {job.applicantCount || 0} applicant{job.applicantCount !== 1 ? 's' : ''}
                              </p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div 
                            className="text-sm text-muted-foreground line-clamp-2 mb-4"
                            dangerouslySetInnerHTML={{ __html: job.htmlContent }}
                          />
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>Posted {format(new Date(job.postedAt), "MMM d, yyyy")}</span>
                              <span>{job.yearsExperience}+ years exp required</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setLocation(`/experts/job/${job.id}`)}
                                data-testid={`button-view-opportunity-${job.id}`}
                              >
                                View Details
                              </Button>
                              <Button 
                                size="sm"
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                                onClick={() => setLocation(`/experts/job/${job.id}`)}
                                data-testid={`button-claim-opportunity-${job.id}`}
                              >
                                <UserCheck className="h-4 w-4 mr-1" />
                                Claim Opportunity
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Jobs Management Tab */}
          <TabsContent value="jobs">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Job Postings</CardTitle>
                    <CardDescription>Manage and monitor all expert recruitment jobs</CardDescription>
                  </div>
              <Dialog open={createJobModalOpen} onOpenChange={setCreateJobModalOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700" data-testid="button-create-job">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Job
                  </Button>
                </DialogTrigger>
                <CreateJobModal 
                  industries={industries}
                  onSubmit={(data) => createManualJob.mutate(data)}
                  isLoading={createManualJob.isPending}
                />
              </Dialog>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search jobs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-jobs"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="select-status-filter">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="filled">Filled</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={industryFilter} onValueChange={setIndustryFilter}>
                <SelectTrigger data-testid="select-industry-filter">
                  <SelectValue placeholder="All Industries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Industries</SelectItem>
                  {industries.map(ind => (
                    <SelectItem key={ind.id} value={ind.id}>{ind.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Applications</TableHead>
                    <TableHead>Posted Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingJobs ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        Loading jobs...
                      </TableCell>
                    </TableRow>
                  ) : filteredJobs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No jobs found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredJobs.map((job) => (
                      <TableRow key={job.id} className="hover-elevate" data-testid={`row-job-${job.id}`}>
                        <TableCell className="font-mono text-xs">{job.jobNumber}</TableCell>
                        <TableCell className="font-medium max-w-xs truncate">{job.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="no-default-hover-elevate no-default-active-elevate">
                            {getIndustryName(job.industryId)}
                          </Badge>
                        </TableCell>
                        <TableCell>{getStatusBadge(job.status)}</TableCell>
                        <TableCell className="text-center">
                          <button
                            className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
                            onClick={() => {
                              setSelectedJob(job);
                              setViewingApplications(true);
                            }}
                            data-testid={`button-view-applications-${job.id}`}
                          >
                            {job.applicantCount || 0}
                          </button>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(job.postedAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" data-testid={`button-actions-${job.id}`}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedJob(job);
                                  setViewingApplications(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Applications
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => updateJobStatus.mutate({ id: job.id, status: job.status === "open" ? "closed" : "open" })}
                              >
                                {job.status === "open" ? "Close Job" : "Reopen Job"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setDeleteConfirmJob(job.id)}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Public Pool Tab */}
      <TabsContent value="public-pool">
        <Card>
          <CardHeader>
            <CardTitle>Visitor Patents - Public Pool</CardTitle>
            <CardDescription>Review and manage patents generated by visitors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Visitor</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Problem</TableHead>
                    <TableHead>Ideas</TableHead>
                    <TableHead>Generated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingPublicPool ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        Loading visitor patents...
                      </TableCell>
                    </TableRow>
                  ) : publicPoolPatents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No visitor patents found
                      </TableCell>
                    </TableRow>
                  ) : (
                    publicPoolPatents.map((patent: any) => (
                      <TableRow key={patent.id} data-testid={`row-patent-${patent.id}`}>
                        <TableCell>
                          <div className="font-medium">{patent.visitorContact?.name || "N/A"}</div>
                          <div className="text-sm text-muted-foreground">{patent.visitorContact?.email || "N/A"}</div>
                        </TableCell>
                        <TableCell className="font-medium">{patent.request.industry}</TableCell>
                        <TableCell className="max-w-xs truncate">{patent.request.problem}</TableCell>
                        <TableCell className="text-center">{patent.request.numIdeas}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(patent.generatedAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{patent.publicPoolStatus || "pending"}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-blue-600 border-blue-600 hover:bg-blue-50"
                              onClick={() => setViewingPatent(patent)}
                              data-testid={`button-view-${patent.id}`}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 border-green-600 hover:bg-green-50"
                              onClick={() => reviewPublicPoolPatent.mutate({ patentId: patent.id, action: "approve" })}
                              disabled={reviewPublicPoolPatent.isPending}
                              data-testid={`button-approve-${patent.id}`}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-600 hover:bg-red-50"
                              onClick={() => reviewPublicPoolPatent.mutate({ patentId: patent.id, action: "reject" })}
                              disabled={reviewPublicPoolPatent.isPending}
                              data-testid={`button-reject-${patent.id}`}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-gray-600 border-gray-600 hover:bg-gray-50"
                              onClick={() => reviewPublicPoolPatent.mutate({ patentId: patent.id, action: "delete" })}
                              disabled={reviewPublicPoolPatent.isPending}
                              data-testid={`button-delete-${patent.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Expert Reviews Tab */}
      <TabsContent value="expert-reviews">
        <ExpertReviewsPanel />
      </TabsContent>

      {/* User Management Tab */}
      <TabsContent value="users">
        <UserManagementPanel />
      </TabsContent>
    </Tabs>
  </div>
      {/* Applications Modal */}
      <Dialog open={viewingApplications} onOpenChange={setViewingApplications}>
        <DialogContent className="max-w-5xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Applications for {selectedJob?.title}</DialogTitle>
            <DialogDescription>
              Review and manage applicant submissions
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Years Exp</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingApplications ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Loading applications...
                    </TableCell>
                  </TableRow>
                ) : applications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No applications yet
                    </TableCell>
                  </TableRow>
                ) : (
                  applications.map((app) => (
                    <TableRow key={app.id} data-testid={`row-application-${app.id}`}>
                      <TableCell className="font-medium">{app.fullName}</TableCell>
                      <TableCell className="text-sm">{app.email}</TableCell>
                      <TableCell>{app.yearsExperience} years</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(app.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{app.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 border-green-600 hover:bg-green-50"
                          onClick={() => setStatusUpdateApp({ id: app.id, newStatus: "accepted" })}
                          data-testid={`button-accept-${app.id}`}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-blue-600 border-blue-600 hover:bg-blue-50"
                          onClick={() => setStatusUpdateApp({ id: app.id, newStatus: "interview" })}
                          data-testid={`button-interview-${app.id}`}
                        >
                          <UserCheck className="h-4 w-4 mr-1" />
                          Interview
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 border-red-600 hover:bg-red-50"
                          onClick={() => setStatusUpdateApp({ id: app.id, newStatus: "rejected" })}
                          data-testid={`button-reject-${app.id}`}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Reject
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
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirmJob} onOpenChange={() => setDeleteConfirmJob(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the job posting and all associated applications. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmJob && deleteJob.mutate(deleteConfirmJob)}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Status Update Confirmation */}
      <AlertDialog open={!!statusUpdateApp} onOpenChange={() => setStatusUpdateApp(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Application Status</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update this application to "{statusUpdateApp?.newStatus}"? The applicant will be notified via email.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (statusUpdateApp) {
                  updateApplicationStatus.mutate({
                    id: statusUpdateApp.id,
                    status: statusUpdateApp.newStatus,
                  });
                }
              }}
              data-testid="button-confirm-status-update"
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Patent Details Modal */}
      <Dialog open={!!viewingPatent} onOpenChange={() => setViewingPatent(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Visitor Patent Details</DialogTitle>
            <DialogDescription>
              Review patent ideas before approval
            </DialogDescription>
          </DialogHeader>
          {viewingPatent && (
            <div className="space-y-6">
              {/* Visitor Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Visitor Information</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{viewingPatent.visitorContact?.name || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{viewingPatent.visitorContact?.email || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Industry</p>
                    <p className="font-medium">{viewingPatent.request.industry}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Generated</p>
                    <p className="font-medium">{format(new Date(viewingPatent.generatedAt), "MMM d, yyyy")}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Problem</p>
                    <p className="font-medium">{viewingPatent.request.problem}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Patent Ideas */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Patent Ideas ({viewingPatent.ideas?.length || 0})</h3>
                <div className="space-y-4">
                  {viewingPatent.ideas?.map((idea: any, index: number) => (
                    <Card key={idea.id || index}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-base">{idea.title}</CardTitle>
                          <Badge variant="secondary">Idea {index + 1}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground mb-1">Problem</p>
                          <p className="text-sm">{idea.problem}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground mb-1">Solution</p>
                          <p className="text-sm">{idea.solution}</p>
                        </div>
                        
                        {/* Scores */}
                        {idea.scores && (
                          <div className="grid grid-cols-3 gap-4 pt-2">
                            <div className="flex items-center gap-2">
                              <Lightbulb className="h-4 w-4 text-amber-600" />
                              <div>
                                <p className="text-xs text-muted-foreground">Novelty</p>
                                <p className="text-sm font-bold">{idea.scores.novelty}/10</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Shield className="h-4 w-4 text-green-600" />
                              <div>
                                <p className="text-xs text-muted-foreground">Defensibility</p>
                                <p className="text-sm font-bold">{idea.scores.defensibility}/10</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-blue-600" />
                              <div>
                                <p className="text-xs text-muted-foreground">Market Value</p>
                                <p className="text-sm font-bold">{idea.scores.marketValue}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  className="text-green-600 border-green-600 hover:bg-green-50"
                  onClick={() => {
                    reviewPublicPoolPatent.mutate({ patentId: viewingPatent.id, action: "approve" });
                    setViewingPatent(null);
                  }}
                  data-testid="button-modal-approve"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Approve Patent
                </Button>
                <Button
                  variant="outline"
                  className="text-red-600 border-red-600 hover:bg-red-50"
                  onClick={() => {
                    reviewPublicPoolPatent.mutate({ patentId: viewingPatent.id, action: "reject" });
                    setViewingPatent(null);
                  }}
                  data-testid="button-modal-reject"
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject Patent
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Create Job Modal Component
function CreateJobModal({ 
  industries, 
  onSubmit, 
  isLoading 
}: { 
  industries: Industry[]; 
  onSubmit: (data: any) => void; 
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    industryId: "",
    title: "",
    payMin: "",
    payMax: "",
    yearsExperience: "",
    description: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Create New Job Posting</DialogTitle>
        <DialogDescription>
          Manually create a job posting for expert recruitment
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="industry">Industry*</Label>
        <Select value={formData.industryId} onValueChange={(value) => setFormData({ ...formData, industryId: value })}>
          <SelectTrigger id="industry" data-testid="select-create-industry">
            <SelectValue placeholder="Select industry" />
          </SelectTrigger>
          <SelectContent>
            {industries.map(ind => (
              <SelectItem key={ind.id} value={ind.id}>{ind.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="title">Job Title*</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="Senior AI Patent Validator"
          required
          data-testid="input-create-title"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="payMin">Min Pay ($)*</Label>
          <Input
            id="payMin"
            type="number"
            value={formData.payMin}
            onChange={(e) => setFormData({ ...formData, payMin: e.target.value })}
            placeholder="50"
            required
            data-testid="input-create-paymin"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="payMax">Max Pay ($)*</Label>
          <Input
            id="payMax"
            type="number"
            value={formData.payMax}
            onChange={(e) => setFormData({ ...formData, payMax: e.target.value })}
            placeholder="120"
            required
            data-testid="input-create-paymax"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="yearsExperience">Years Experience Required*</Label>
        <Input
          id="yearsExperience"
          type="number"
          value={formData.yearsExperience}
          onChange={(e) => setFormData({ ...formData, yearsExperience: e.target.value })}
          placeholder="5"
          required
          data-testid="input-create-years"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Job Description*</Label>
        <textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Detailed job description..."
          required
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          data-testid="textarea-create-description"
        />
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button type="submit" disabled={isLoading} data-testid="button-submit-create-job">
          {isLoading ? "Creating..." : "Create Job Posting"}
        </Button>
      </div>
    </form>
    </DialogContent>
  );
}

// Expert Reviews Panel Component
function ExpertReviewsPanel() {
  const { toast } = useToast();
  const [createSessionOpen, setCreateSessionOpen] = useState(false);
  const [sessionName, setSessionName] = useState("");
  const [sessionPassword, setSessionPassword] = useState("");
  const [selectedPatentIds, setSelectedPatentIds] = useState<string[]>([]);

  // Fetch all patents for selection
  const { data: allPatents = [] } = useQuery<any[]>({
    queryKey: ["/api/patents"],
    queryFn: async () => {
      const response = await fetch("/api/patents", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch patents");
      return response.json();
    },
  });

  // Fetch expert review sessions
  const { data: sessions = [], isLoading: loadingSessions, refetch: refetchSessions } = useQuery<any[]>({
    queryKey: ["/api/expert-review/sessions"],
    queryFn: async () => {
      const headers = getAdminHeaders();
      const response = await fetch("/api/expert-review/sessions", { headers });
      if (!response.ok) throw new Error("Failed to fetch sessions");
      return response.json();
    },
  });

  // Fetch pending requests for admin approval
  const { data: pendingRequests = [], refetch: refetchRequests } = useQuery<any[]>({
    queryKey: ["/api/admin/expert-requests"],
    queryFn: async () => {
      const headers = getAdminHeaders();
      const response = await fetch("/api/admin/expert-requests", { headers });
      if (!response.ok) throw new Error("Failed to fetch requests");
      return response.json();
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const headers = { ...getAdminHeaders(), "Content-Type": "application/json" };
      const response = await fetch("/api/expert-review/sessions", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: sessionName, password: sessionPassword, patentIds: selectedPatentIds }),
      });
      if (!response.ok) throw new Error("Failed to create session");
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Session Created", description: `Access URL: /expert-review/${data.accessToken}` });
      setCreateSessionOpen(false);
      setSessionName("");
      setSessionPassword("");
      setSelectedPatentIds([]);
      refetchSessions();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const approveRequestMutation = useMutation({
    mutationFn: async ({ requestId, action }: { requestId: string; action: "approve" | "reject" }) => {
      const headers = { ...getAdminHeaders(), "Content-Type": "application/json" };
      const response = await fetch(`/api/admin/expert-requests/${requestId}/${action}`, {
        method: "POST",
        headers,
      });
      if (!response.ok) throw new Error("Failed to process request");
      return response.json();
    },
    onSuccess: (_, { action }) => {
      toast({ title: `Request ${action === "approve" ? "Approved" : "Rejected"}` });
      refetchRequests();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Link copied to clipboard" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Expert Review Sessions</h2>
          <p className="text-sm text-muted-foreground">Create and manage password-protected review sessions for experts</p>
        </div>
        <Dialog open={createSessionOpen} onOpenChange={setCreateSessionOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-session">
              <Plus className="w-4 h-4 mr-2" />
              Create Session
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create Expert Review Session</DialogTitle>
              <DialogDescription>
                Set up a password-protected session for experts to review patents
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="session-name">Session Name</Label>
                <Input
                  id="session-name"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  placeholder="Q1 2026 Healthcare Review"
                  data-testid="input-session-name"
                />
              </div>
              <div>
                <Label htmlFor="session-password">Password</Label>
                <Input
                  id="session-password"
                  type="password"
                  value={sessionPassword}
                  onChange={(e) => setSessionPassword(e.target.value)}
                  placeholder="Enter a secure password"
                  data-testid="input-session-password"
                />
              </div>
              <div>
                <Label>Select Patents ({selectedPatentIds.length} selected)</Label>
                <div className="max-h-60 overflow-y-auto border rounded-md p-2 mt-2 space-y-2">
                  {allPatents.map((patent: any) => (
                    <label
                      key={patent.id}
                      className="flex items-center gap-2 p-2 hover:bg-muted rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPatentIds.includes(patent.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPatentIds([...selectedPatentIds, patent.id]);
                          } else {
                            setSelectedPatentIds(selectedPatentIds.filter(id => id !== patent.id));
                          }
                        }}
                        className="rounded"
                      />
                      <div className="flex-1">
                        <div className="font-medium text-sm">{patent.problem}</div>
                        <div className="text-xs text-muted-foreground">{patent.industry} - {patent.subdomain}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <Button
                onClick={() => createSessionMutation.mutate()}
                disabled={!sessionName || !sessionPassword || selectedPatentIds.length === 0 || createSessionMutation.isPending}
                className="w-full"
                data-testid="button-submit-session"
              >
                {createSessionMutation.isPending ? "Creating..." : "Create Session"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Pending Requests for Approval */}
      {pendingRequests.length > 0 && (
        <Card className="border-orange-200 dark:border-orange-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              Pending Approval ({pendingRequests.length})
            </CardTitle>
            <CardDescription>Expert requests awaiting your approval before sharing</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pendingRequests.map((request: any) => (
                <div key={request.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary">{request.requestType.replace(/_/g, ' ')}</Badge>
                        <span className="text-sm text-muted-foreground">{request.expertName}</span>
                      </div>
                      <p className="text-sm mb-2">{request.requestDetails}</p>
                      {request.aiResponse && (
                        <div className="bg-muted p-3 rounded text-sm mt-2">
                          <p className="font-medium mb-1">AI Response (Preview):</p>
                          <p className="whitespace-pre-wrap text-muted-foreground">{request.aiResponse.slice(0, 500)}...</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => approveRequestMutation.mutate({ requestId: request.id, action: "approve" })}
                        disabled={approveRequestMutation.isPending}
                        data-testid={`button-approve-${request.id}`}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => approveRequestMutation.mutate({ requestId: request.id, action: "reject" })}
                        disabled={approveRequestMutation.isPending}
                        data-testid={`button-reject-${request.id}`}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sessions List */}
      <Card>
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingSessions ? (
            <div className="text-center py-8 text-muted-foreground">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No sessions yet. Create one to get started.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session Name</TableHead>
                  <TableHead>Patents</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessions.map((session: any) => (
                  <TableRow key={session.id} data-testid={`row-session-${session.id}`}>
                    <TableCell className="font-medium">{session.name}</TableCell>
                    <TableCell>{session.patentIds?.length || 0} patents</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(session.createdAt), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={session.isActive ? "default" : "secondary"}>
                        {session.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(`${window.location.origin}/expert-review/${session.accessToken}`)}
                        data-testid={`button-copy-link-${session.id}`}
                      >
                        Copy Link
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// User Management Panel Component
function UserManagementPanel() {
  const { toast } = useToast();
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [approvalFilter, setApprovalFilter] = useState<string>("pending");

  // Fetch all users
  const { data: users = [], isLoading: loadingUsers, refetch } = useQuery<any[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const headers = getAdminHeaders();
      const response = await fetch("/api/admin/users", { headers });
      if (!response.ok) throw new Error("Failed to fetch users");
      return response.json();
    },
  });

  // Approve user mutation
  const approveUser = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role?: string }) => {
      const headers = { ...getAdminHeaders(), "Content-Type": "application/json" };
      const response = await fetch(`/api/admin/users/${userId}/approve`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ role }),
      });
      if (!response.ok) throw new Error("Failed to approve user");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "User Approved", description: "User has been approved and can now access the platform." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to approve user", variant: "destructive" });
    },
  });

  // Reject/revoke user mutation  
  const rejectUser = useMutation({
    mutationFn: async (userId: string) => {
      const headers = getAdminHeaders();
      const response = await fetch(`/api/admin/users/${userId}/reject`, {
        method: "PATCH",
        headers,
      });
      if (!response.ok) throw new Error("Failed to reject user");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Access Revoked", description: "User access has been revoked." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to revoke access", variant: "destructive" });
    },
  });

  // Update user role mutation
  const updateRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const headers = { ...getAdminHeaders(), "Content-Type": "application/json" };
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ role }),
      });
      if (!response.ok) throw new Error("Failed to update role");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Role Updated", description: "User role has been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update role", variant: "destructive" });
    },
  });

  // Filter users
  const filteredUsers = users.filter((user: any) => {
    if (approvalFilter === "pending" && user.isApproved) return false;
    if (approvalFilter === "approved" && !user.isApproved) return false;
    if (roleFilter !== "all" && user.role !== roleFilter) return false;
    return true;
  });

  const pendingCount = users.filter((u: any) => !u.isApproved).length;

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      case "expert": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "inventor": return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
      case "investor": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
            <CardDescription>
              Manage user registrations, approvals, and role assignments
            </CardDescription>
          </div>
          {pendingCount > 0 && (
            <Badge variant="destructive" className="text-sm" data-testid="badge-pending-count">
              {pendingCount} Pending Approval
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Label className="text-sm">Approval Status:</Label>
            <Select value={approvalFilter} onValueChange={setApprovalFilter}>
              <SelectTrigger className="w-32" data-testid="select-approval-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-sm">Role:</Label>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-32" data-testid="select-role-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="expert">Expert</SelectItem>
                <SelectItem value="inventor">Inventor</SelectItem>
                <SelectItem value="investor">Investor</SelectItem>
                <SelectItem value="visitor">Visitor</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Users Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Referral</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingUsers ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No users found matching filters
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user: any) => (
                  <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                    <TableCell className="font-medium">{user.username}</TableCell>
                    <TableCell>
                      <Badge className={getRoleBadgeColor(user.role)} variant="outline">
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{user.industry || "-"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.referredBy || user.referralSource || "-"}
                    </TableCell>
                    <TableCell>
                      {user.isApproved ? (
                        <Badge variant="outline" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          <Check className="h-3 w-3 mr-1" />
                          Approved
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.createdAt ? format(new Date(user.createdAt), "MMM d, yyyy") : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-actions-${user.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {!user.isApproved && (
                            <>
                              <DropdownMenuItem 
                                onClick={() => approveUser.mutate({ userId: user.id })}
                                data-testid={`action-approve-${user.id}`}
                              >
                                <UserCheck className="h-4 w-4 mr-2 text-green-600" />
                                Approve (Keep Role)
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => approveUser.mutate({ userId: user.id, role: "expert" })}
                              >
                                <UserCheck className="h-4 w-4 mr-2 text-blue-600" />
                                Approve as Expert
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => approveUser.mutate({ userId: user.id, role: "inventor" })}
                              >
                                <Lightbulb className="h-4 w-4 mr-2 text-purple-600" />
                                Approve as Inventor
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => approveUser.mutate({ userId: user.id, role: "investor" })}
                              >
                                <DollarSign className="h-4 w-4 mr-2 text-green-600" />
                                Approve as Investor
                              </DropdownMenuItem>
                            </>
                          )}
                          {user.isApproved && (
                            <DropdownMenuItem 
                              onClick={() => rejectUser.mutate(user.id)}
                              className="text-red-600"
                              data-testid={`action-revoke-${user.id}`}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Revoke Access
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            onClick={() => updateRole.mutate({ userId: user.id, role: "admin" })}
                          >
                            <Shield className="h-4 w-4 mr-2 text-red-600" />
                            Set as Admin
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
