import { useState, useMemo, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { 
  Search, 
  TrendingUp, 
  Sparkles, 
  DollarSign, 
  Users, 
  Bookmark, 
  Shield, 
  Award, 
  ChevronRight, 
  Filter,
  Clock,
  MapPin,
  Flame,
  Zap,
  Star,
  BookmarkCheck,
  Lightbulb,
  X,
  ChevronLeft,
  Home
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { Industry, JobPosting } from "@shared/schema";
import ReferralModal from "@/components/ReferralModal";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Link } from "wouter";

interface JobsResponse {
  jobs: JobPosting[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

const ITEMS_PER_PAGE = 12;

const EXPERIENCE_OPTIONS = [
  { value: "all", label: "All Levels" },
  { value: "1-3", label: "1-3 years" },
  { value: "3-5", label: "3-5 years" },
  { value: "5-7", label: "5-7 years" },
  { value: "7+", label: "7+ years" },
];

const POSTED_OPTIONS = [
  { value: "all", label: "Any time" },
  { value: "24h", label: "Last 24 hours" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

const AI_INSIGHTS = [
  { icon: Flame, text: "8 AI Safety projects rising this week", color: "text-orange-500" },
  { icon: Sparkles, text: "Biomedical averaging $156/hr this month", color: "text-emerald-500" },
  { icon: Zap, text: "12 new posts in last 24hrs", color: "text-blue-500" },
  { icon: Star, text: "Premium opportunities from MIT & Stanford", color: "text-purple-500" },
];

export default function ExpertOpportunities() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"relevance" | "newest" | "pay" | "applications">("relevance");
  const [currentPage, setCurrentPage] = useState(1);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showQuickApplyModal, setShowQuickApplyModal] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set());
  const [currentInsightIndex, setCurrentInsightIndex] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [selectedIndustries, setSelectedIndustries] = useState<Set<string>>(new Set());
  const [payRange, setPayRange] = useState<[number, number]>([0, 2000]);
  const [experienceFilter, setExperienceFilter] = useState("all");
  const [postedFilter, setPostedFilter] = useState("all");

  useEffect(() => {
    const saved = localStorage.getItem("savedJobs");
    if (saved) {
      setSavedJobs(new Set(JSON.parse(saved)));
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentInsightIndex((prev) => (prev + 1) % AI_INSIGHTS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const { data: industries = [], isLoading: industriesLoading } = useQuery<Industry[]>({
    queryKey: ["/api/industries"],
  });

  const { data: jobsData, isLoading: jobsLoading } = useQuery<JobsResponse>({
    queryKey: ["/api/jobs", "status=open&limit=100&offset=0"],
    queryFn: async () => {
      const response = await fetch("/api/jobs?status=open&limit=100&offset=0");
      if (!response.ok) throw new Error("Failed to fetch jobs");
      return response.json();
    },
    refetchInterval: 30000,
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

    if (selectedIndustries.size > 0) {
      jobs = jobs.filter(job => selectedIndustries.has(job.industryId));
    }

    jobs = jobs.filter(job => {
      const avgPay = (job.payMin + job.payMax) / 2;
      return avgPay >= payRange[0] && avgPay <= payRange[1];
    });

    if (experienceFilter !== "all") {
      const [min, max] = experienceFilter.includes("+") 
        ? [7, 100] 
        : experienceFilter.split("-").map(Number);
      jobs = jobs.filter(job => job.yearsExperience >= min && job.yearsExperience <= (max || 100));
    }

    if (postedFilter !== "all") {
      const now = new Date();
      const cutoff = new Date();
      if (postedFilter === "24h") cutoff.setHours(now.getHours() - 24);
      else if (postedFilter === "week") cutoff.setDate(now.getDate() - 7);
      else if (postedFilter === "month") cutoff.setMonth(now.getMonth() - 1);
      
      jobs = jobs.filter(job => new Date(job.postedAt) >= cutoff);
    }

    if (sortBy === "newest") {
      jobs.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
    } else if (sortBy === "pay") {
      jobs.sort((a, b) => b.payMax - a.payMax);
    } else if (sortBy === "applications") {
      jobs.sort((a, b) => {
        const totalA = (a.baseApplicantCount || 0) + a.applicantCount;
        const totalB = (b.baseApplicantCount || 0) + b.applicantCount;
        return totalB - totalA;
      });
    } else if (sortBy === "relevance") {
      jobs.sort((a, b) => {
        const scoreA = (a.baseApplicantCount || 0) + a.applicantCount + a.viewCount;
        const scoreB = (b.baseApplicantCount || 0) + b.applicantCount + b.viewCount;
        return scoreB - scoreA;
      });
    }

    return jobs;
  }, [jobsData, searchQuery, selectedIndustries, payRange, experienceFilter, postedFilter, sortBy, industryMap]);

  const totalPages = Math.ceil(filteredAndSortedJobs.length / ITEMS_PER_PAGE);
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredAndSortedJobs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredAndSortedJobs, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveJob = (jobId: string) => {
    const newSaved = new Set(savedJobs);
    if (newSaved.has(jobId)) {
      newSaved.delete(jobId);
    } else {
      newSaved.add(jobId);
    }
    setSavedJobs(newSaved);
    localStorage.setItem("savedJobs", JSON.stringify(Array.from(newSaved)));
  };

  const handleQuickApply = (jobId: string) => {
    setSelectedJobId(jobId);
    setShowQuickApplyModal(true);
  };

  const clearAllFilters = () => {
    setSelectedIndustries(new Set());
    setPayRange([0, 2000]);
    setExperienceFilter("all");
    setPostedFilter("all");
    setSearchQuery("");
    setCurrentPage(1);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedIndustries.size > 0) count++;
    if (payRange[0] !== 0 || payRange[1] !== 2000) count++;
    if (experienceFilter !== "all") count++;
    if (postedFilter !== "all") count++;
    return count;
  }, [selectedIndustries, payRange, experienceFilter, postedFilter]);

  const isLoading = industriesLoading || jobsLoading;
  const currentInsight = AI_INSIGHTS[currentInsightIndex];
  const CurrentInsightIcon = currentInsight.icon;

  const FilterContent = () => (
    <div className="space-y-6">
      <div className="space-y-3">
        <Label className="text-sm font-semibold">Search</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Job title, industry, keywords..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="pl-10"
            data-testid="input-filter-search"
          />
        </div>
      </div>
      
      <div className="space-y-3">
        <Label className="text-sm font-semibold">Industry</Label>
        <div className="max-h-64 overflow-y-auto space-y-2 pr-2">
          {industries.map((industry) => (
            <div key={industry.id} className="flex items-center gap-2">
              <Checkbox
                id={`industry-${industry.slug}`}
                checked={selectedIndustries.has(industry.id)}
                onCheckedChange={(checked) => {
                  const newSet = new Set(selectedIndustries);
                  if (checked) {
                    newSet.add(industry.id);
                  } else {
                    newSet.delete(industry.id);
                  }
                  setSelectedIndustries(newSet);
                  setCurrentPage(1);
                }}
                data-testid={`checkbox-industry-${industry.slug}`}
              />
              <Label 
                htmlFor={`industry-${industry.slug}`} 
                className="text-sm cursor-pointer flex-1"
              >
                {industry.name}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-semibold">Pay Range ($/hr)</Label>
        <div className="space-y-2">
          <Slider
            min={0}
            max={2000}
            step={10}
            value={payRange}
            onValueChange={(value) => {
              setPayRange(value as [number, number]);
              setCurrentPage(1);
            }}
            className="[&_.bg-primary]:bg-gradient-to-r [&_.bg-primary]:from-emerald-500 [&_.bg-primary]:to-cyan-500"
            data-testid="slider-pay-range"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="font-semibold text-emerald-600">${payRange[0]}</span>
            <span className="font-semibold text-cyan-600">${payRange[1]}+</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-semibold">Experience</Label>
        <Select
          value={experienceFilter}
          onValueChange={(value) => {
            setExperienceFilter(value);
            setCurrentPage(1);
          }}
        >
          <SelectTrigger data-testid="select-experience">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPERIENCE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-semibold">Posted</Label>
        <RadioGroup
          value={postedFilter}
          onValueChange={(value) => {
            setPostedFilter(value);
            setCurrentPage(1);
          }}
        >
          {POSTED_OPTIONS.map((option) => (
            <div key={option.value} className="flex items-center gap-2">
              <RadioGroupItem 
                value={option.value} 
                id={`posted-${option.value}`}
                data-testid={`radio-posted-${option.value}`}
              />
              <Label htmlFor={`posted-${option.value}`} className="text-sm cursor-pointer">
                {option.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b">
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-2 px-4 overflow-hidden">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2 flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentInsightIndex}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.5 }}
                  className="flex items-center gap-2"
                >
                  <CurrentInsightIcon className={`h-4 w-4 ${currentInsight.color}`} />
                  <span className="font-medium">{currentInsight.text}</span>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="hidden md:block text-sm font-medium">
              Showing {filteredAndSortedJobs.length} premium opportunities
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="flex items-center justify-between gap-4 py-4">
            <motion.button
              onClick={() => setLocation("/")}
              className="flex items-center gap-2 group"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              data-testid="button-logo"
            >
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent hidden sm:block">
                PatentHunt.ai
              </span>
            </motion.button>

            <motion.div
              className="flex-1 max-w-2xl mx-4 hidden md:block"
              animate={{ width: searchFocused ? "calc(100% + 20px)" : "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by job title, industry, or keywords..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  data-testid="input-search-opportunities"
                  className="pl-10 bg-muted/50 border-0 h-11 focus-visible:ring-2 focus-visible:ring-purple-500"
                />
              </div>
            </motion.div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => setShowReferralModal(true)}
                data-testid="button-refer-earn"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold border-0 shadow-lg hidden sm:flex"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Refer & Earn
              </Button>
            </div>
          </div>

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
      
      {/* Breadcrumbs */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3">
          <Breadcrumb data-testid="text-breadcrumb">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">
                    <Home className="h-4 w-4" />
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium">Expert Opportunities</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="flex gap-6">
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-32 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Filters</h2>
                {activeFilterCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllFilters}
                    className="text-xs"
                  >
                    Clear All
                  </Button>
                )}
              </div>
              
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap gap-2">
                  {Array.from(selectedIndustries).map((industryId) => {
                    const industry = industryMap.get(industryId);
                    return industry ? (
                      <motion.div
                        key={industryId}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                      >
                        <Badge variant="secondary" className="gap-1">
                          {industry.name}
                          <X 
                            className="h-3 w-3 cursor-pointer" 
                            onClick={() => {
                              const newSet = new Set(selectedIndustries);
                              newSet.delete(industryId);
                              setSelectedIndustries(newSet);
                            }}
                          />
                        </Badge>
                      </motion.div>
                    ) : null;
                  })}
                </div>
              )}

              <FilterContent />

              <div className="sticky bottom-4 pt-4 border-t">
                <Button
                  className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0"
                  onClick={() => {}}
                >
                  View {filteredAndSortedJobs.length} Results
                </Button>
              </div>
            </div>
          </aside>

          <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                className="lg:hidden fixed bottom-4 right-4 z-40 shadow-lg"
                data-testid="button-filters-mobile"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
                {activeFilterCount > 0 && (
                  <Badge className="ml-2 h-5 w-5 p-0 flex items-center justify-center rounded-full">
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="flex items-center justify-between">
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearAllFilters}
                    >
                      Clear All
                    </Button>
                  )}
                </SheetTitle>
              </SheetHeader>
              <div className="py-6">
                <FilterContent />
                <div className="pt-6">
                  <Button
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0"
                    onClick={() => setMobileFiltersOpen(false)}
                  >
                    View {filteredAndSortedJobs.length} Results
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          <main className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold">Premium Opportunities</h1>
                <div className="text-sm text-muted-foreground mt-1">
                  {isLoading ? (
                    <Skeleton className="h-4 w-48" />
                  ) : (
                    `${filteredAndSortedJobs.length} ${filteredAndSortedJobs.length === 1 ? 'opportunity' : 'opportunities'} available`
                  )}
                </div>
              </div>

              <Select
                value={sortBy}
                onValueChange={(value: any) => {
                  setSortBy(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-48" data-testid="select-sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="relevance">Relevance</SelectItem>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="pay">Highest Pay</SelectItem>
                  <SelectItem value="applications">Most Applications</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isLoading && (
              <div className="space-y-6">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-8"
                >
                  <div className="inline-flex items-center gap-2 text-purple-600 font-semibold">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <Sparkles className="h-5 w-5" />
                    </motion.div>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={Math.floor(Date.now() / 2000) % 3}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.5 }}
                      >
                        {Date.now() % 6000 < 2000 && "Synthesizing market intel..."}
                        {Date.now() % 6000 >= 2000 && Date.now() % 6000 < 4000 && "Analyzing 20 industries..."}
                        {Date.now() % 6000 >= 4000 && "Curating opportunities..."}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-card rounded-xl border p-6 space-y-4 relative overflow-hidden"
                    >
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-100/20 to-transparent"
                        animate={{
                          x: ["-100%", "100%"],
                        }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                      />
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-8 w-32" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                      <div className="flex gap-2">
                        <Skeleton className="h-8 flex-1" />
                        <Skeleton className="h-8 flex-1" />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {!isLoading && filteredAndSortedJobs.length === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-card rounded-xl border p-12 text-center"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-100 mb-4">
                  <Lightbulb className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No matches in your current filters</h3>
                <p className="text-muted-foreground mb-6">Try adjusting your filters or explore these popular combinations:</p>
                
                <div className="space-y-3 max-w-md mx-auto mb-6">
                  {[
                    { label: "AI Safety + Remote", count: 14 },
                    { label: "Biomedical + $120+", count: 8 },
                    { label: "Posted this week", count: 23 },
                  ].map((suggestion, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={clearAllFilters}
                      className="w-full flex items-center justify-between p-3 rounded-lg border hover-elevate active-elevate-2 text-left"
                    >
                      <span className="font-medium">{suggestion.label}</span>
                      <Badge variant="secondary">{suggestion.count} open</Badge>
                    </motion.button>
                  ))}
                </div>

                <div className="flex gap-3 justify-center">
                  <Button onClick={clearAllFilters} data-testid="button-reset-filters">
                    Reset Filters
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setLocation("/experts/opportunities")}
                    data-testid="button-browse-all"
                  >
                    Browse All
                  </Button>
                </div>
              </motion.div>
            )}

            {!isLoading && filteredAndSortedJobs.length > 0 && (
              <>
                <motion.div
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    visible: {
                      transition: {
                        staggerChildren: 0.05,
                      },
                    },
                  }}
                >
                  {paginatedJobs.map((job) => {
                    const industry = industryMap.get(job.industryId);
                    const totalApplicants = (job.baseApplicantCount || 0) + job.applicantCount;
                    const isFeatured = job.viewCount > 50 || totalApplicants > 10;
                    const isSaved = savedJobs.has(job.id);
                    const demand = totalApplicants > 20 ? "high" : totalApplicants > 10 ? "medium" : "low";
                    
                    return (
                      <JobCard
                        key={job.id}
                        job={job}
                        industry={industry}
                        isFeatured={isFeatured}
                        isSaved={isSaved}
                        demand={demand}
                        onSave={handleSaveJob}
                        onQuickApply={handleQuickApply}
                        onViewDetails={() => setLocation(`/experts/job/${job.id}`)}
                      />
                    );
                  })}
                </motion.div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      data-testid="button-page-prev"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    
                    {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          data-testid={`button-page-${pageNum}`}
                          className={currentPage === pageNum ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white border-0" : ""}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      data-testid="button-page-next"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <ReferralModal open={showReferralModal} onOpenChange={setShowReferralModal} />
      
      <Dialog open={showQuickApplyModal} onOpenChange={setShowQuickApplyModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quick Apply</DialogTitle>
            <DialogDescription>
              Apply to this opportunity in seconds with your saved profile.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">Quick apply functionality coming soon...</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface JobCardProps {
  job: JobPosting;
  industry?: Industry;
  isFeatured: boolean;
  isSaved: boolean;
  demand: "low" | "medium" | "high";
  onSave: (jobId: string) => void;
  onQuickApply: (jobId: string) => void;
  onViewDetails: () => void;
}

function JobCard({ job, industry, isFeatured, isSaved, demand, onSave, onQuickApply, onViewDetails }: JobCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  const demandColors = {
    low: "bg-slate-500",
    medium: "bg-amber-500",
    high: "bg-red-500",
  };

  const demandText = {
    low: "Steady Interest",
    medium: "High Demand",
    high: "Trending Now",
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="relative group"
      data-testid={`card-job-${job.id}`}
    >
      <div className={`
        bg-card rounded-xl border p-6 space-y-4 relative overflow-visible
        hover-elevate active-elevate-2 transition-all duration-300
        ${isFeatured ? 'ring-2 ring-purple-500/20' : ''}
      `}>
        {isFeatured && (
          <motion.div
            className="absolute inset-0 rounded-xl pointer-events-none"
            style={{
              background: "linear-gradient(90deg, #6366f1, #8b5cf6, #6366f1)",
              backgroundSize: "200% 100%",
            }}
            animate={{
              backgroundPosition: ["0% 0%", "100% 0%", "0% 0%"],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        )}
        
        <div className="relative z-10 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              {isFeatured && (
                <Badge className="bg-gradient-to-r from-purple-600 to-blue-600 text-white border-0 mb-2">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Featured
                </Badge>
              )}
            </div>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onSave(job.id)}
              data-testid={`button-save-${job.id}`}
              className="p-2 rounded-full hover-elevate"
            >
              {isSaved ? (
                <BookmarkCheck className="h-5 w-5 text-purple-600" />
              ) : (
                <Bookmark className="h-5 w-5 text-muted-foreground" />
              )}
            </motion.button>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-1 line-clamp-2">
              {job.title.replace(/^Subject Matter Expert - /i, '')}
            </h3>
            
            <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
              ${job.payMin}-${job.payMax}/hr
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 w-6 rounded-full ${
                    i < (demand === "high" ? 5 : demand === "medium" ? 3 : 1)
                      ? demandColors[demand]
                      : "bg-muted"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-muted-foreground">{demandText[demand]}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Contract</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span>Remote</span>
            </div>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(job.postedAt), { addSuffix: true })}</span>
          </div>

          {industry && (
            <Badge variant="secondary" className="font-medium">
              {industry.name}
            </Badge>
          )}

          <div className="bg-muted/50 rounded-lg p-3 space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{(job.baseApplicantCount || 0) + job.applicantCount} applications</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                <DollarSign className="h-4 w-4" />
                <span>High value</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => onQuickApply(job.id)}
              className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0"
              data-testid={`button-quick-apply-${job.id}`}
            >
              Quick Apply
            </Button>
            <Button
              variant="outline"
              onClick={onViewDetails}
              className="flex-1"
              data-testid={`button-view-details-${job.id}`}
            >
              View Details
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="absolute left-full top-0 ml-4 w-64 bg-card border rounded-xl p-4 shadow-xl z-50 hidden xl:block"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-600" />
                <span className="font-semibold text-sm">Intelligence</span>
              </div>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" />
                  <span className="text-muted-foreground">Elite institutions</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-emerald-500" />
                  <span className="text-muted-foreground">Avg. $42K earned by similar experts</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-blue-500" />
                  <span className="text-muted-foreground">Fast hiring process</span>
                </div>
              </div>

              <div className="pt-2 border-t text-xs text-muted-foreground">
                <p className="font-bold text-sm mb-1">Top Requirement:</p>
                <p>Ph.D. in {industry?.name || "relevant field"} with 5+ years experience</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
