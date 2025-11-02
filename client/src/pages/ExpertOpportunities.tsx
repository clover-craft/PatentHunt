import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "wouter";
import { Briefcase, Clock, Users, DollarSign, X, Eye } from "lucide-react";
import { format } from "date-fns";
import type { Industry } from "@shared/schema";

// Job summary interface matching API response
interface JobSummary {
  id: string;
  jobNumber: string;
  title: string;
  industryId: string;
  payMin: number;
  payMax: number;
  postedAt: Date;
  applicantCount: number;
  viewCount: number;
  status: string;
}

interface JobsResponse {
  jobs: JobSummary[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export default function ExpertOpportunities() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState("open");
  const [sortBy, setSortBy] = useState<"newest" | "trending" | "pay">("newest");

  // Fetch industries
  const { data: industries = [], isLoading: industriesLoading } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
  });

  // Build query params for jobs
  const jobQueryParams = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter) {
      params.append("status", statusFilter);
    }
    if (selectedIndustries.length === 1) {
      params.append("industryId", selectedIndustries[0]);
    }
    params.append("limit", "50");
    params.append("offset", "0");
    return params.toString();
  }, [statusFilter, selectedIndustries]);

  // Fetch jobs
  const { data: jobsData, isLoading: jobsLoading } = useQuery<JobsResponse>({
    queryKey: ["/api/jobs", jobQueryParams],
    queryFn: async () => {
      const response = await fetch(`/api/jobs?${jobQueryParams}`);
      if (!response.ok) throw new Error("Failed to fetch jobs");
      return response.json();
    },
    refetchOnWindowFocus: true,
  });

  // Create industry map for quick lookups
  const industryMap = useMemo(() => {
    const map = new Map<string, Industry>();
    industries.forEach(industry => map.set(industry.id, industry));
    return map;
  }, [industries]);

  // Filter and sort jobs by search query, industries, and sort order (client-side)
  const filteredJobs = useMemo(() => {
    if (!jobsData?.jobs) return [];
    
    let jobs = [...jobsData.jobs];

    // Filter by selected industries (if multiple selected)
    if (selectedIndustries.length > 1) {
      jobs = jobs.filter(job => selectedIndustries.includes(job.industryId));
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      jobs = jobs.filter(job => {
        const industry = industryMap.get(job.industryId);
        return (
          job.title.toLowerCase().includes(query) ||
          job.jobNumber.toLowerCase().includes(query) ||
          industry?.name.toLowerCase().includes(query)
        );
      });
    }

    // Sort jobs
    if (sortBy === "newest") {
      jobs.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
    } else if (sortBy === "trending") {
      jobs.sort((a, b) => b.applicantCount - a.applicantCount);
    } else if (sortBy === "pay") {
      jobs.sort((a, b) => b.payMax - a.payMax);
    }

    return jobs;
  }, [jobsData, searchQuery, selectedIndustries, industryMap, sortBy]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedIndustries([]);
    setStatusFilter("open");
    setSortBy("newest");
  };

  const handleApplyNow = (jobId: string) => {
    setLocation(`/experts/job/${jobId}`);
  };

  const getIndustryColor = (industryName: string): string => {
    // Generate consistent colors based on industry name
    const colors = [
      "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
      "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
      "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
    ];
    const hash = industryName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const formatPayRange = (min: number, max: number): string => {
    return `$${min}-$${max}/hr`;
  };

  const isLoading = industriesLoading || jobsLoading;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6">
          <h1 className="text-3xl font-semibold text-foreground">Expert Opportunities</h1>
          <p className="text-muted-foreground mt-2">
            Browse open patent expert positions across various industries
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar - Left on desktop, Top on mobile */}
          <aside className="lg:w-64 flex-shrink-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Filters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Search Input */}
                <div className="space-y-2">
                  <Label htmlFor="search">Search</Label>
                  <Input
                    id="search"
                    data-testid="input-search"
                    placeholder="Search jobs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* Industry Filter */}
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  {industriesLoading ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select
                      value={selectedIndustries.length === 1 ? selectedIndustries[0] : "all"}
                      onValueChange={(value) => {
                        if (value === "all") {
                          setSelectedIndustries([]);
                        } else {
                          setSelectedIndustries([value]);
                        }
                      }}
                    >
                      <SelectTrigger id="industry" data-testid="select-industry">
                        <SelectValue placeholder="All Industries" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Industries</SelectItem>
                        {industries.map((industry) => (
                          <SelectItem key={industry.id} value={industry.id}>
                            {industry.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Status Filter */}
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Clear Filters Button */}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleClearFilters}
                  data-testid="button-clear-filters"
                >
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content - Job Listings */}
          <main className="flex-1">
            {/* Sort Buttons Row - Mercor Style */}
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <Button
                variant={sortBy === "trending" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("trending")}
                data-testid="button-sort-trending"
                className={sortBy === "trending" ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}
              >
                Trending
              </Button>
              <Button
                variant={sortBy === "newest" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("newest")}
                data-testid="button-sort-newest"
                className={sortBy === "newest" ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}
              >
                Newest
              </Button>
              <Button
                variant={sortBy === "pay" ? "default" : "outline"}
                size="sm"
                onClick={() => setSortBy("pay")}
                data-testid="button-sort-pay"
                className={sortBy === "pay" ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}
              >
                Most Pay
              </Button>
              <div className="ml-auto text-sm text-muted-foreground">
                {isLoading ? (
                  <Skeleton className="h-5 w-32" />
                ) : (
                  `${filteredJobs.length} ${filteredJobs.length === 1 ? 'opportunity' : 'opportunities'}`
                )}
              </div>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                    <CardFooter>
                      <Skeleton className="h-10 w-full" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!isLoading && filteredJobs.length === 0 && (
              <Card className="p-12">
                <div className="text-center">
                  <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No opportunities found</h3>
                  <p className="text-muted-foreground mb-4">
                    Try adjusting your filters to see more results
                  </p>
                  <Button variant="outline" onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                </div>
              </Card>
            )}

            {/* Job Cards Grid */}
            {!isLoading && filteredJobs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredJobs.map((job) => {
                  const industry = industryMap.get(job.industryId);
                  
                  return (
                    <Card
                      key={job.id}
                      data-testid={`card-job-${job.id}`}
                      className="hover-elevate flex flex-col"
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <Badge
                            data-testid={`badge-industry-${job.id}`}
                            className={getIndustryColor(industry?.name || "Unknown")}
                          >
                            {industry?.name || "Unknown Industry"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            #{job.jobNumber}
                          </span>
                        </div>
                        <CardTitle className="text-lg line-clamp-2">
                          {job.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-1">
                          {industry?.name || "Unknown Industry"} Patent Expert
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="flex-1 space-y-3">
                        <div className="flex items-center text-sm font-semibold text-foreground">
                          <DollarSign className="h-4 w-4 mr-2 flex-shrink-0 text-green-600 dark:text-green-400" />
                          <span>{formatPayRange(job.payMin, job.payMax)}</span>
                        </div>

                        <div className="flex items-center text-sm text-muted-foreground">
                          <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
                          <span>Posted {format(new Date(job.postedAt), "MMM d, yyyy")}</span>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center text-muted-foreground">
                            <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                            <span>
                              {job.applicantCount} {job.applicantCount === 1 ? 'applicant' : 'applicants'}
                            </span>
                          </div>
                          <div className="flex items-center text-muted-foreground">
                            <Eye className="h-4 w-4 mr-1 flex-shrink-0" />
                            <span>{job.viewCount || 0} views</span>
                          </div>
                        </div>
                      </CardContent>

                      <CardFooter>
                        <Button
                          className="w-full"
                          onClick={() => handleApplyNow(job.id)}
                          data-testid={`button-apply-${job.id}`}
                        >
                          Apply Now
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
