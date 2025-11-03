import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import { Search, TrendingUp, Clock, DollarSign, Users, Eye, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import type { Industry } from "@shared/schema";
import ReferralModal from "@/components/ReferralModal";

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

const ITEMS_PER_PAGE = 12;

export default function ExpertOpportunities() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"trending" | "newest" | "pay">("trending");
  const [currentPage, setCurrentPage] = useState(1);
  const [showReferralModal, setShowReferralModal] = useState(false);

  const { data: industries = [], isLoading: industriesLoading } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
  });

  const jobQueryParams = useMemo(() => {
    const params = new URLSearchParams();
    params.append("status", "open");
    params.append("limit", "100");
    params.append("offset", "0");
    return params.toString();
  }, []);

  const { data: jobsData, isLoading: jobsLoading } = useQuery<JobsResponse>({
    queryKey: ["/api/jobs", jobQueryParams],
    queryFn: async () => {
      const response = await fetch(`/api/jobs?${jobQueryParams}`);
      if (!response.ok) throw new Error("Failed to fetch jobs");
      return response.json();
    },
    refetchOnWindowFocus: true,
  });

  const industryMap = useMemo(() => {
    const map = new Map<string, Industry>();
    industries.forEach(industry => map.set(industry.id, industry));
    return map;
  }, [industries]);

  const filteredAndSortedJobs = useMemo(() => {
    if (!jobsData?.jobs) return [];
    
    let jobs = [...jobsData.jobs];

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

    if (sortBy === "newest") {
      jobs.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
    } else if (sortBy === "trending") {
      jobs.sort((a, b) => (b.applicantCount + b.viewCount) - (a.applicantCount + a.viewCount));
    } else if (sortBy === "pay") {
      jobs.sort((a, b) => b.payMax - a.payMax);
    }

    return jobs;
  }, [jobsData, searchQuery, industryMap, sortBy]);

  const totalPages = Math.ceil(filteredAndSortedJobs.length / ITEMS_PER_PAGE);
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedJobs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredAndSortedJobs, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 7;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const isLoading = industriesLoading || jobsLoading;

  return (
    <div className="min-h-screen bg-background">
      {/* Superior Top Navigation */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex items-center justify-between gap-4 py-4">
            {/* Logo */}
            <button
              onClick={() => setLocation("/")}
              className="flex items-center gap-2 group"
              data-testid="button-logo"
            >
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                PatentHunt.ai
              </span>
            </button>

            {/* Center Search */}
            <div className="flex-1 max-w-2xl mx-8 hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by job title, industry, or keywords..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  data-testid="input-search"
                  className="pl-10 bg-muted/50 border-0 h-11 focus-visible:ring-1"
                />
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setShowReferralModal(true)}
                data-testid="button-refer-earn"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Refer & Earn
              </Button>
            </div>
          </div>

          {/* Mobile Search */}
          <div className="md:hidden pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search jobs..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                data-testid="input-search-mobile"
                className="pl-10 bg-muted/50 border-0"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={sortBy === "trending" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSortBy("trending");
                setCurrentPage(1);
              }}
              data-testid="button-sort-trending"
              className={sortBy === "trending" 
                ? "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0" 
                : "hover-elevate"
              }
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Trending
            </Button>
            <Button
              variant={sortBy === "newest" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSortBy("newest");
                setCurrentPage(1);
              }}
              data-testid="button-sort-newest"
              className={sortBy === "newest" 
                ? "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0" 
                : "hover-elevate"
              }
            >
              <Clock className="h-4 w-4 mr-2" />
              Newest
            </Button>
            <Button
              variant={sortBy === "pay" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSortBy("pay");
                setCurrentPage(1);
              }}
              data-testid="button-sort-pay"
              className={sortBy === "pay" 
                ? "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0" 
                : "hover-elevate"
              }
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Most Pay
            </Button>
          </div>
          
          <div className="text-sm text-muted-foreground font-medium">
            {isLoading ? (
              <Skeleton className="h-5 w-32" />
            ) : (
              <span>
                {filteredAndSortedJobs.length} {filteredAndSortedJobs.length === 1 ? 'opportunity' : 'opportunities'}
              </span>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-card rounded-xl border p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                </div>
                <div className="flex items-center justify-between pt-4">
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && filteredAndSortedJobs.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-muted mb-4">
              <Search className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">No opportunities found</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {searchQuery ? "Try adjusting your search query" : "Check back soon for new expert opportunities"}
            </p>
            {searchQuery && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                data-testid="button-clear-search"
              >
                Clear Search
              </Button>
            )}
          </div>
        )}

        {/* Superior Job Cards Grid */}
        {!isLoading && paginatedJobs.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedJobs.map((job) => {
                const industry = industryMap.get(job.industryId);
                const daysAgo = Math.floor(
                  (Date.now() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60 * 24)
                );
                
                return (
                  <div
                    key={job.id}
                    onClick={() => setLocation(`/experts/job/${job.id}`)}
                    data-testid={`card-job-${job.id}`}
                    className="group bg-card rounded-xl border hover-elevate active-elevate-2 cursor-pointer transition-all duration-200"
                  >
                    <div className="p-6 space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <Badge 
                          variant="secondary"
                          className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-0"
                          data-testid={`badge-industry-${job.id}`}
                        >
                          {industry?.name || "Unknown"}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">
                          #{job.jobNumber}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                        {job.title}
                      </h3>

                      {/* Pay */}
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center flex-shrink-0">
                          <DollarSign className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <p className="font-bold text-lg text-foreground">
                            ${job.payMin} - ${job.payMax}
                          </p>
                          <p className="text-xs text-muted-foreground">per hour</p>
                        </div>
                      </div>

                      {/* Meta Info */}
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span>
                            {daysAgo === 0 
                              ? "Posted today" 
                              : daysAgo === 1 
                              ? "Posted yesterday" 
                              : `Posted ${daysAgo} days ago`
                            }
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Users className="h-4 w-4 flex-shrink-0" />
                            <span>{job.applicantCount} applied</span>
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Eye className="h-4 w-4 flex-shrink-0" />
                            <span>{job.viewCount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="pt-2">
                        <Button
                          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0"
                          data-testid={`button-apply-${job.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLocation(`/experts/job/${job.id}`);
                          }}
                        >
                          Apply Now
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Elegant Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12 flex-wrap">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  data-testid="button-prev-page"
                  className="hover-elevate"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                {getPageNumbers().map((page, idx) => (
                  page === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-muted-foreground">
                      ...
                    </span>
                  ) : (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="icon"
                      onClick={() => handlePageChange(page as number)}
                      data-testid={`button-page-${page}`}
                      className={currentPage === page 
                        ? "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0" 
                        : "hover-elevate"
                      }
                    >
                      {page}
                    </Button>
                  )
                ))}

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  data-testid="button-next-page"
                  className="hover-elevate"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <ReferralModal 
        open={showReferralModal} 
        onOpenChange={setShowReferralModal}
      />
    </div>
  );
}
