import { useQuery, useMutation } from "@tanstack/react-query";
import { type SavedPatent, type BatchJob, type PatentIdea, type CPPSScore, type ROIScore } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { FileText, Loader2, Share2, ExternalLink, Lightbulb, Clock, Shield, DollarSign, Award, ChevronDown, ChevronUp, Zap, Search, Briefcase, Gavel, Download, Trophy, ArrowUpDown, Sparkles, Users, Home, HelpCircle, History, X, Eye, AlertTriangle, Target, ArrowRight, Coins, TrendingUp, Pencil, Telescope } from "lucide-react";
import { Link } from "wouter";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InventorProfileModal } from "@/components/InventorProfileModal";
import { USPTOFormatModal } from "@/components/USPTOFormatModal";
import { ProfileWelcomeModal } from "@/components/ProfileWelcomeModal";
import { StatusBadge, type PatentStatus } from "@/components/StatusBadge";
import { StatusSelector } from "@/components/StatusSelector";
import { PatentAssignmentModal } from "@/components/PatentAssignmentModal";
import { WorkflowPipeline } from "@/components/WorkflowPipeline";
import { type InventorProfile } from "@shared/schema";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// Share History Popover Component
function ShareHistoryPopover({ industry }: { industry: string }) {
  const { data: shareHistory, isLoading } = useQuery<any[]>({
    queryKey: [`/api/pdf-share-history/${industry}`],
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <h4 className="font-semibold text-sm">Share History</h4>
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!shareHistory || shareHistory.length === 0) {
    return (
      <div className="space-y-3">
        <h4 className="font-semibold text-sm">Share History</h4>
        <p className="text-sm text-muted-foreground">No PDFs downloaded yet for this industry.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-sm">Share History</h4>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {shareHistory.map((record: any) => (
          <div key={record.id} className="flex items-start gap-2 p-2 rounded bg-muted/50 text-xs">
            <History className="h-3 w-3 mt-0.5 text-muted-foreground flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{record.sharedWith}</div>
              <div className="text-muted-foreground">
                {new Date(record.sharedAt).toLocaleDateString()} at{' '}
                {new Date(record.sharedAt).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [searchingPriorArt, setSearchingPriorArt] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "cpps-high" | "cpps-low">("newest");
  const [statusFilter, setStatusFilter] = useState<"all" | "cold" | "warm" | "hot" | "won" | "rejected">("all");
  const [recommendationFilter, setRecommendationFilter] = useState<"all" | "FILE_IMMEDIATELY" | "RECOMMENDED" | "REVISE_FIRST" | "NOT_RECOMMENDED" | "ABANDON">("all");
  const [viewMode, setViewMode] = useState<"pipeline" | "list">(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get("view") === "pipeline" ? "pipeline" : "list";
  });
  const [generatingUSPTO, setGeneratingUSPTO] = useState<string | null>(null);
  const [generatingPatentHuntReport, setGeneratingPatentHuntReport] = useState<string | null>(null);
  const [generatingPatentArt, setGeneratingPatentArt] = useState<string | null>(null);
  const [patentArtImage, setPatentArtImage] = useState<{ dataUrl: string; ideaId: string } | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [downloadingIndustrySummary, setDownloadingIndustrySummary] = useState<string | null>(null);
  const [downloadingLatestPDF, setDownloadingLatestPDF] = useState(false);
  const [showProfileWelcome, setShowProfileWelcome] = useState(false);
  const [hasCheckedProfiles, setHasCheckedProfiles] = useState(() => {
    // Check if user has already dismissed the profile welcome modal
    return localStorage.getItem("profileWelcomeDismissed") === "true";
  });
  const [generatingJobs, setGeneratingJobs] = useState(false);
  const [generatingBulkJobs, setGeneratingBulkJobs] = useState(false);
  const [dismissedBulkJobsCard, setDismissedBulkJobsCard] = useState(false);
  const [dismissedIndustryJobsCard, setDismissedIndustryJobsCard] = useState(false);
  const [industrySortOrder, setIndustrySortOrder] = useState<Record<string, "composite" | "novelty" | "defensibility" | "marketValue" | "cpps" | "roi">>({});
  const [industryDownloadCount, setIndustryDownloadCount] = useState<Record<string, string>>({});
  const [selectedPatentForIdeas, setSelectedPatentForIdeas] = useState<SavedPatent | null>(null);
  const [selectedIdeaForDetails, setSelectedIdeaForDetails] = useState<PatentIdea | null>(null);
  const [researchingDeepDive, setResearchingDeepDive] = useState<Set<string>>(new Set());
  
  const { data: patents, isLoading: patentsLoading, error: patentsError, refetch: refetchPatents } = useQuery<SavedPatent[]>({
    queryKey: ["/api/patents"],
  });

  const { data: batchJobs, refetch: refetchBatchJobs } = useQuery<BatchJob[]>({
    queryKey: ["/api/batch-jobs"],
  });

  // Cancel batch job mutation
  const cancelBatchJobMutation = useMutation({
    mutationFn: async (jobId: string) => {
      return await apiRequest("POST", `/api/batch-jobs/${jobId}/cancel`, {});
    },
    onSuccess: () => {
      toast({
        title: "Batch Job Cancelled",
        description: "The batch job has been successfully cancelled.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/batch-jobs"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Cancel",
        description: error.message || "Could not cancel the batch job. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update patent status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ patentId, status }: { patentId: string; status: string }) => {
      return await apiRequest("PATCH", `/api/patents/${patentId}/status`, { status });
    },
    onSuccess: () => {
      toast({
        title: "Status Updated",
        description: "Patent status has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Update",
        description: error.message || "Could not update patent status. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch inventor profiles to check if any exist
  const { data: profiles = [] } = useQuery<InventorProfile[]>({
    queryKey: ["/api/inventor-profiles"],
  });

  // Count pending/processing queries
  const queueCount = batchJobs?.reduce((sum, job) => {
    if (job.status === "pending" || job.status === "processing") {
      return sum + (job.totalJobs - job.completedJobs);
    }
    return sum;
  }, 0) || 0;

  const hasActiveJobs = batchJobs?.some(
    job => job.status === "pending" || job.status === "processing"
  ) || false;

  // Auto-refresh every 5 seconds if there are active batch jobs
  useEffect(() => {
    if (!hasActiveJobs) return;

    const interval = setInterval(() => {
      refetchPatents();
      refetchBatchJobs();
    }, 5000);

    return () => clearInterval(interval);
  }, [hasActiveJobs, refetchPatents, refetchBatchJobs]);

  // Check for profiles on first load and show welcome modal if needed
  useEffect(() => {
    if (profiles && !hasCheckedProfiles) {
      setHasCheckedProfiles(true);
      // Show welcome modal for first-time users or if they have no profiles
      if (profiles.length === 0) {
        // Small delay to let the dashboard render first
        setTimeout(() => {
          setShowProfileWelcome(true);
        }, 500);
      }
    }
  }, [profiles, hasCheckedProfiles]);

  const getShareToken = async (patentId: string): Promise<string | null> => {
    try {
      const response = await apiRequest("POST", `/api/patents/${patentId}/share`);
      const data = await response.json() as { shareToken: string };
      return data.shareToken;
    } catch (error) {
      return null;
    }
  };

  const handleSharePatent = async (patentId: string) => {
    try {
      const shareToken = await getShareToken(patentId);
      if (!shareToken) {
        throw new Error("Failed to generate share token");
      }
      
      // Create shareable URL with token
      const shareUrl = `${window.location.origin}/patents/shared/${shareToken}`;
      
      // Copy to clipboard
      await navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: "Link Copied!",
        description: "Shareable link copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate share link",
        variant: "destructive",
      });
    }
  };

  // Memoized status change handler for workflow pipeline
  const handleStatusChange = useCallback((patentId: string, newStatus: string) => {
    updateStatusMutation.mutate({ patentId, status: newStatus });
  }, [updateStatusMutation]);

  // Map legacy statuses to new workflow statuses
  const normalizeStatus = useCallback((status: string | null | undefined): "cold" | "warm" | "hot" | "won" | "rejected" => {
    const statusMap: Record<string, "cold" | "warm" | "hot" | "won" | "rejected"> = {
      "open": "cold",
      "assigned": "warm",
      "in_review": "warm",
      "validated": "hot",
      // New statuses map to themselves
      "cold": "cold",
      "warm": "warm",
      "hot": "hot",
      "won": "won",
      "rejected": "rejected"
    };
    return statusMap[status || ""] || "cold";
  }, []);

  const handlePriorArtSearch = async (patentId: string, ideaId: string) => {
    const key = `${patentId}-${ideaId}`;
    if (searchingPriorArt.has(key)) return;

    try {
      setSearchingPriorArt(prev => new Set(prev).add(key));
      
      toast({
        title: "Searching Prior Art",
        description: "AI is analyzing prior art for this invention...",
      });

      await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/prior-art`);
      
      // Refetch patents to get updated data with prior art results
      await refetchPatents();
      
      toast({
        title: "Prior Art Search Complete",
        description: "Results have been added to the patent idea",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to search prior art. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSearchingPriorArt(prev => {
        const newSet = new Set(prev);
        newSet.delete(key);
        return newSet;
      });
    }
  };

  const handleGenerateUSPTO = async (patentId: string, ideaId: string) => {
    // Always show modal to let user select profile
    setPendingUSPTOGeneration({ patentId, ideaId });
    setShowInventorProfileModal(true);
  };

  const handleInventorProfileComplete = async (profileId: string) => {
    // After profile is selected, show format selection modal
    if (!pendingUSPTOGeneration) return;
    
    setSelectedProfileId(profileId);
    setShowInventorProfileModal(false);
    setShowFormatModal(true);
  };
  
  const handleFormatModalClose = () => {
    setShowFormatModal(false);
    setSelectedProfileId(null);
    setPendingUSPTOGeneration(null);
    setGeneratingUSPTO(null);
  };

  const handleGeneratePatentHuntReport = async (patentId: string, ideaId: string) => {
    try {
      setGeneratingPatentHuntReport(`${patentId}-${ideaId}`);
      
      toast({
        title: "Generating PatentHunt Report",
        description: "AI is generating a comprehensive patent application. This may take 1-2 minutes...",
      });

      const response = await fetch(`/api/patents/${patentId}/ideas/${ideaId}/patenthunt-report`, {
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate report");
      }

      const blob = await response.blob();
      const contentDisposition = response.headers.get('content-disposition');
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const filename = filenameMatch ? filenameMatch[1] : 'patenthunt_analysis_report.md';

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "PatentHunt Report Generated",
        description: "Your comprehensive patent application has been downloaded.",
      });
    } catch (error) {
      console.error("Error generating PatentHunt report:", error);
      toast({
        title: "Report Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPatentHuntReport(null);
    }
  };

  const handleDeepResearch = async (patentId: string, ideaId: string) => {
    const key = `${patentId}-${ideaId}`;
    try {
      setResearchingDeepDive(prev => new Set(Array.from(prev).concat(key)));
      
      toast({
        title: "Deep Research Started",
        description: "AI is conducting comprehensive market and IP analysis. This may take a minute...",
      });

      const response = await fetch(`/api/patents/${patentId}/ideas/${ideaId}/deep-research`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start deep research");
      }

      const result = await response.json();

      toast({
        title: "Deep Research Complete",
        description: "Comprehensive analysis is ready. View it in the Research tab.",
      });

      // Invalidate patents query to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
    } catch (error) {
      console.error("Error triggering deep research:", error);
      toast({
        title: "Research Failed",
        description: error instanceof Error ? error.message : "Failed to complete deep research. Please try again.",
        variant: "destructive",
      });
    } finally {
      setResearchingDeepDive(prev => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleGeneratePatentArt = async (patentId: string, ideaId: string) => {
    try {
      setGeneratingPatentArt(`${patentId}-${ideaId}`);
      
      toast({
        title: "Generating Patent Art",
        description: "AI is creating USPTO-compliant patent drawings. This may take a moment...",
      });

      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/patent-art`, {});

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate patent art");
      }

      const data = await response.json();
      
      setPatentArtImage({ dataUrl: data.imageDataUrl, ideaId });

      toast({
        title: "Patent Art Generated",
        description: "Your USPTO-compliant drawing has been created. Click to download.",
      });
    } catch (error) {
      console.error("Error generating patent art:", error);
      toast({
        title: "Patent Art Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate patent art. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPatentArt(null);
    }
  };

  const downloadPatentArt = () => {
    if (!patentArtImage) return;
    const link = document.createElement('a');
    link.href = patentArtImage.dataUrl;
    link.download = `patent_art_${patentArtImage.ideaId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setPatentArtImage(null);
  };

  // Helper function to parse market value with M/B/K suffixes
  const parseMarketValue = (marketValue: string | null | undefined): number => {
    if (!marketValue) return 0;
    
    const cleanValue = marketValue.replace(/[$,]/g, '').trim();
    const match = cleanValue.match(/^([\d.]+)\s*([MBK])?/i);
    
    if (!match) return 0;
    
    const num = parseFloat(match[1]) || 0;
    const suffix = (match[2] || '').toUpperCase();
    
    if (suffix === 'B') return num * 1000; // Billions to millions
    if (suffix === 'M') return num; // Already in millions
    if (suffix === 'K') return num / 1000; // Thousands to millions
    return num; // Assume millions if no suffix
  };

  // Helper function to format market value for display
  const formatMarketValue = (valueInMillions: number): string => {
    if (valueInMillions >= 1000) {
      // Convert to billions
      const billions = valueInMillions / 1000;
      return `$${billions.toFixed(1)}B`;
    } else if (valueInMillions >= 1) {
      // Display in millions
      return `$${valueInMillions.toFixed(1)}M`;
    } else {
      // Display in thousands
      const thousands = valueInMillions * 1000;
      return `$${thousands.toFixed(0)}K`;
    }
  };

  // Calculate composite score for ranking (0-100) - memoized for performance
  const calculateCompositeScore = useCallback((idea: PatentIdea): number => {
    const noveltyWeight = 0.35;
    const defensibilityWeight = 0.35;
    const speedToClaimWeight = 0.20;
    const marketValueWeight = 0.10;
    
    // Safety check for scores object (legacy data compatibility)
    if (!idea.scores) {
      console.warn('Patent idea missing scores object:', idea.id);
      return 0;
    }
    
    // Normalize scores to 0-10 scale
    const novelty = idea.scores?.novelty || 0;
    const defensibility = idea.scores?.defensibility || 0;
    const speedToClaim = idea.scores?.speedToClaim || 5; // default to middle if not set
    
    // Normalize market value ($10M = 1 point, capped at 10)
    const marketValueInMillions = parseMarketValue(idea.scores?.marketValue || "$0");
    const marketValue = Math.min(10, marketValueInMillions / 10);
    
    const compositeScore = (
      (novelty * noveltyWeight) +
      (defensibility * defensibilityWeight) +
      (speedToClaim * speedToClaimWeight) +
      (marketValue * marketValueWeight)
    ) * 10; // Scale to 0-100
    
    return Math.round(compositeScore * 10) / 10; // Round to 1 decimal
  }, []);

  // Filter patents based on search query, status, and recommendation - memoized
  const filteredPatents = useMemo(() => {
    if (!patents) return [];

    // First filter by status (with normalization for legacy statuses)
    let filtered = patents;
    if (statusFilter !== "all") {
      filtered = filtered.filter(patent => normalizeStatus(patent.status) === statusFilter);
    }

    // Filter by CPPS recommendation
    if (recommendationFilter !== "all") {
      filtered = filtered.map(patent => ({
        ...patent,
        ideas: patent.ideas.filter(idea =>
          idea.cppsScores?.recommendation === recommendationFilter
        )
      })).filter(patent => patent.ideas.length > 0);
    }

    // Then filter by search query if provided
    if (!searchQuery.trim()) return filtered;

    const query = searchQuery.toLowerCase();

    return filtered.map(patent => ({
      ...patent,
      ideas: patent.ideas.filter(idea => {
        // Search in all text fields
        const searchableText = [
          idea.title,
          idea.problem,
          idea.solution,
          idea.marketOpportunity,
          idea.claims?.method,
          idea.claims?.device,
          idea.claims?.system,
          ...(idea.priorArtGaps || []),
          ...(idea.risks || []),
          ...(idea.nextSteps || []),
          idea.roi,
          idea.mvpCost,
          idea.mvpTimeframe,
          idea.provisionalPatentCost,
          patent.request.industry,
          patent.request.subdomain,
          // Also search in prior art if available
          idea.priorArt?.summary,
          idea.priorArt?.patentabilityAssessment,
          ...(idea.priorArt?.recommendations || []),
          ...(idea.priorArt?.similarPatents?.map(p => p.title) || []),
        ]
          .filter(Boolean) // Remove null/undefined values
          .join(' ')
          .toLowerCase();

        return searchableText.includes(query);
      })
    })).filter(patent => patent.ideas.length > 0);
  }, [patents, searchQuery, statusFilter, recommendationFilter, normalizeStatus]);

  // Group patents by industry and extract individual ideas with ranking
  type RankedIdea = {
    idea: PatentIdea;
    patent: SavedPatent;
    rank: number;
    compositeScore: number;
  };

  type IndustryGroup = {
    industry: string;
    ideas: RankedIdea[];
    topIdea: RankedIdea | null;
  };

  // Helper function to check if a patent is new (last 24 hours)
  const isNewPatent = (generatedAt: string): boolean => {
    const patentDate = new Date(generatedAt);
    const now = new Date();
    const hoursDiff = (now.getTime() - patentDate.getTime()) / (1000 * 60 * 60);
    return hoursDiff <= 24;
  };

  // Normalize industry names to consolidate similar categories
  const normalizeIndustryName = (industry: string): string => {
    const normalized = industry.toLowerCase().trim();
    // Consolidate Agriculture variants
    if (normalized.includes('agriculture') || normalized.includes('food') && normalized.includes('agri')) {
      return 'Food and Agriculture';
    }
    if (normalized === 'agriculture' || normalized === 'agriculture & food') {
      return 'Food and Agriculture';
    }
    return industry;
  };

  // Memoize industry grouping and ranking - expensive calculation
  const industryGroups: IndustryGroup[] = useMemo(() => {
    if (!filteredPatents.length) return [];

    // Sort patents based on sortOrder
    const sortedPatents = [...filteredPatents].sort((a, b) => {
      if (sortOrder === "cpps-high" || sortOrder === "cpps-low") {
        // Sort by highest/lowest CPPS score of any idea in the patent
        const aMaxCPPS = Math.max(...a.ideas.map(i => i.cppsScores?.cppsScore || 0));
        const bMaxCPPS = Math.max(...b.ideas.map(i => i.cppsScores?.cppsScore || 0));
        return sortOrder === "cpps-high" ? bMaxCPPS - aMaxCPPS : aMaxCPPS - bMaxCPPS;
      }
      const dateA = new Date(a.generatedAt).getTime();
      const dateB = new Date(b.generatedAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });
    
    return Array.from(
      sortedPatents.reduce((map, patent) => {
        const industry = normalizeIndustryName(patent.request.industry);
        if (!map.has(industry)) {
          map.set(industry, { industry, ideas: [], topIdea: null });
        }
        patent.ideas.forEach(idea => {
          const compositeScore = calculateCompositeScore(idea);
          map.get(industry)!.ideas.push({ idea, patent, rank: 0, compositeScore });
        });
        return map;
      }, new Map<string, IndustryGroup>()).values()
    ).map(group => {
      // Apply per-industry sorting
      const sortCriteria = industrySortOrder[group.industry] || "composite";
      
      group.ideas.sort((a, b) => {
        switch (sortCriteria) {
          case "roi":
            return (b.idea.roiScores?.roiScore || 0) - (a.idea.roiScores?.roiScore || 0);
          case "cpps":
            return (b.idea.cppsScores?.cppsScore || 0) - (a.idea.cppsScores?.cppsScore || 0);
          case "novelty":
            return (b.idea.scores?.novelty || 0) - (a.idea.scores?.novelty || 0);
          case "defensibility":
            return (b.idea.scores?.defensibility || 0) - (a.idea.scores?.defensibility || 0);
          case "marketValue":
            const aValue = parseInt((a.idea.scores?.marketValue || "$0").replace(/[^0-9]/g, '')) || 0;
            const bValue = parseInt((b.idea.scores?.marketValue || "$0").replace(/[^0-9]/g, '')) || 0;
            return bValue - aValue;
          case "composite":
          default:
            return b.compositeScore - a.compositeScore;
        }
      });
      
      // Assign ranks after sorting
      group.ideas.forEach((item, index) => {
        item.rank = index + 1;
      });
      group.topIdea = group.ideas[0] || null;
      return group;
    });
  }, [filteredPatents, calculateCompositeScore, sortOrder, industrySortOrder]);

  // Calculate statistics from patents
  const totalIdeas = patents?.reduce((sum, p) => sum + p.ideas.length, 0) || 0;
  const totalMarketValueRaw = patents?.reduce((sum, p) => {
    const patentValue = p.ideas.reduce((ideaSum, idea) => {
      return ideaSum + parseMarketValue(idea.scores?.marketValue || "$0");
    }, 0);
    return sum + patentValue;
  }, 0) || 0;
  
  // Reduce by 10% to remove legal fees
  const totalMarketValue = Math.round(totalMarketValueRaw * 0.90);

  const avgNovelty = patents && totalIdeas > 0
    ? (patents.reduce((sum, p) => 
        sum + p.ideas.reduce((ideaSum, idea) => ideaSum + (idea.scores?.novelty || 0), 0), 0
      ) / totalIdeas).toFixed(1)
    : "0";

  const avgDefensibility = patents && totalIdeas > 0
    ? (patents.reduce((sum, p) =>
        sum + p.ideas.reduce((ideaSum, idea) => ideaSum + (idea.scores?.defensibility || 0), 0), 0
      ) / totalIdeas).toFixed(1)
    : "0";

  // Calculate CPPS metrics
  const ideasWithCPPS = patents?.flatMap(p => p.ideas.filter(i => i.cppsScores?.cppsScore !== undefined)) || [];
  const avgCPPS = ideasWithCPPS.length > 0
    ? (ideasWithCPPS.reduce((sum, idea) => sum + (idea.cppsScores?.cppsScore || 0), 0) / ideasWithCPPS.length).toFixed(0)
    : null;

  const recommendationCounts = {
    FILE_IMMEDIATELY: ideasWithCPPS.filter(i => i.cppsScores?.recommendation === 'FILE_IMMEDIATELY').length,
    RECOMMENDED: ideasWithCPPS.filter(i => i.cppsScores?.recommendation === 'RECOMMENDED').length,
    REVISE_FIRST: ideasWithCPPS.filter(i => i.cppsScores?.recommendation === 'REVISE_FIRST').length,
    NOT_RECOMMENDED: ideasWithCPPS.filter(i => i.cppsScores?.recommendation === 'NOT_RECOMMENDED').length,
    ABANDON: ideasWithCPPS.filter(i => i.cppsScores?.recommendation === 'ABANDON').length,
  };

  // Estimated filing cost based on entity status (micro: $1,600, small: $3,200, large: $6,400)
  const totalEstimatedFilingCost = ideasWithCPPS.length * 3200; // Default to small entity

  // Estimate capital needed to MVP based on market value (typically 5-10% of market potential)
  const estimatedCapital = Math.round(totalMarketValue * 0.075); // 7.5% average

  // Count unique industries
  const uniqueIndustries = patents 
    ? new Set(patents.map(p => p.request.industry)).size 
    : 0;

  const getNoveltyColor = (score: number) => {
    if (score >= 7) return "text-green-600 dark:text-green-500";
    if (score >= 4) return "text-accent";
    return "text-red-600 dark:text-red-500";
  };

  // Early returns for loading and error states (must come after hooks)
  if (patentsLoading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center min-h-[400px]" data-testid="container-loading-dashboard">
          <div className="text-center space-y-4">
            <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading your saved patents...</p>
          </div>
        </div>
      </main>
    );
  }

  if (patentsError) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="border-destructive" data-testid="container-error-dashboard">
          <CardHeader>
            <CardTitle className="text-destructive">Error Loading Patents</CardTitle>
            <CardDescription>Failed to load your saved patents. Please try again.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  const handleGenerateExpertOpportunities = async () => {
    try {
      setGeneratingJobs(true);
      
      toast({
        title: "Generating Industry Jobs",
        description: "Creating ONE consolidated job posting per industry...",
      });

      const response = await apiRequest("POST", "/api/admin/regenerate-industry-jobs", {});
      const data = await response.json() as { 
        success: boolean; 
        created: Array<{ industry: string; jobId: string; action: string; patentCount: number }>;
        skipped: string[];
        message: string;
      };

      if (data.success) {
        const numCreated = data.created.filter(j => j.action === "created").length;
        const numUpdated = data.created.filter(j => j.action === "updated").length;
        
        toast({
          title: "Industry Jobs Generated!",
          description: `${data.created.length} industry jobs processed. ${numCreated} created, ${numUpdated} updated. ${data.skipped.length} industries skipped.`,
        });
      } else {
        throw new Error("Failed to generate industry jobs");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate industry job opportunities",
        variant: "destructive",
      });
    } finally {
      setGeneratingJobs(false);
    }
  };

  const handleBulkGenerateAllJobs = async () => {
    try {
      setGeneratingBulkJobs(true);
      
      toast({
        title: "Bulk Job Generation Started",
        description: "Processing all patents in the system... This may take a few minutes.",
      });

      const response = await apiRequest("POST", "/api/admin/generate-all-jobs", {});
      const data = await response.json() as { 
        success: boolean; 
        totalPatents: number;
        created: number; 
        skipped: number; 
        errors: number;
        errorDetails?: Array<{ patentId: string; error: string }>;
      };

      if (data.success) {
        toast({
          title: "Bulk Generation Complete!",
          description: `Processed ${data.totalPatents} patents: ${data.created} jobs created, ${data.skipped} skipped, ${data.errors} errors.`,
        });
      } else {
        throw new Error("Failed to bulk generate jobs");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to bulk generate jobs",
        variant: "destructive",
      });
    } finally {
      setGeneratingBulkJobs(false);
    }
  };

  const handleDownloadIndustrySummary = async (industry: string) => {
    try {
      setDownloadingIndustrySummary(industry);
      
      // Handle custom count value
      let countValue = industryDownloadCount[industry] || "all";
      if (countValue === "custom") {
        const customValue = industryDownloadCount[`${industry}_customValue`];
        
        // Validate custom value - must be a number between 1-1000
        if (customValue === undefined || customValue === null || customValue === "") {
          toast({
            title: "Invalid Count",
            description: "Please enter a number between 1 and 1000",
            variant: "destructive",
          });
          setDownloadingIndustrySummary(null);
          return;
        }
        
        const numericCount = parseInt(customValue);
        if (isNaN(numericCount) || numericCount < 1 || numericCount > 1000) {
          toast({
            title: "Invalid Count",
            description: "Please enter a number between 1 and 1000",
            variant: "destructive",
          });
          setDownloadingIndustrySummary(null);
          return;
        }
        
        countValue = String(numericCount);
      }
      
      const displayCount = countValue === "all" ? "all" : `top ${countValue}`;
      
      toast({
        title: "Generating Report",
        description: `Creating industry portfolio summary (${displayCount})...`,
      });

      // Build URL with optional count parameter
      let url = `/api/industry-summary/${encodeURIComponent(industry)}`;
      if (countValue !== "all") {
        url += `?count=${countValue}`;
      }

      const response = await fetch(url, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${industry.replace(/[^a-zA-Z0-9]/g, '_')}_Portfolio_Summary.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(a);

      toast({
        title: "Download Complete",
        description: "Industry summary has been downloaded",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate industry summary",
        variant: "destructive",
      });
    } finally {
      setDownloadingIndustrySummary(null);
    }
  };

  // Handler for downloading latest patent ideas as PDF
  const handleDownloadLatestPDF = async () => {
    try {
      setDownloadingLatestPDF(true);
      
      toast({
        title: "Generating Report",
        description: "Creating PDF of latest patent ideas...",
      });

      const response = await fetch("/api/latest-patents-pdf?count=20", {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `Latest_Patent_Ideas_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(a);

      toast({
        title: "Download Complete",
        description: "Latest patent ideas PDF has been downloaded",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate PDF",
        variant: "destructive",
      });
    } finally {
      setDownloadingLatestPDF(false);
    }
  };

  return (
    <div className="min-h-screen patent-blueprint-bg">
      {/* Breadcrumbs and Search Bar */}
      <div className="border-b bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
                  <BreadcrumbPage className="font-medium">My Patent Ideas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            
            {/* Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search patents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                data-testid="input-search-patents"
              />
            </div>
          </div>
        </div>
      </div>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!patents || patents.length === 0 ? (
          <div className="text-center py-16 space-y-4" data-testid="container-empty-dashboard">
            <div className="flex justify-center">
              <div className="p-6 bg-primary/10 rounded-full">
                <FileText className="h-12 w-12 text-primary" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">No Saved Patents Yet</h3>
              <p className="text-muted-foreground">
                Start generating patent ideas to build your IP portfolio
              </p>
            </div>
            <Link href="/">
              <Button size="lg" data-testid="button-get-started">
                <Lightbulb className="mr-2 h-5 w-5" />
                Get Started
              </Button>
            </Link>
          </div>
        ) : industryGroups.length === 0 ? (
          <div className="text-center py-16 space-y-4" data-testid="container-no-search-results">
            <div className="flex justify-center">
              <div className="p-6 bg-muted rounded-full">
                <Search className="h-12 w-12 text-muted-foreground" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">No Results Found</h3>
              <p className="text-muted-foreground">
                No patent ideas match your search query "{searchQuery}"
              </p>
            </div>
            <Button variant="outline" onClick={() => setSearchQuery("")} data-testid="button-clear-search">
              Clear Search
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Enhanced Batch Job Progress Indicators */}
            {batchJobs && batchJobs.filter(job => job.status === "pending" || job.status === "processing").length > 0 && (
              <div className="space-y-3">
                {batchJobs
                  .filter(job => job.status === "pending" || job.status === "processing")
                  .map((job) => {
                    const progress = (job.completedJobs / job.totalJobs) * 100;
                    const remaining = job.totalJobs - job.completedJobs;
                    
                    return (
                      <Card key={job.id} className="border-primary/30 bg-primary/5">
                        <CardContent className="pt-4">
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <Loader2 className="h-5 w-5 text-primary animate-spin flex-shrink-0" />
                                <div>
                                  <p className="font-semibold">{job.name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {job.completedJobs} of {job.totalJobs} completed • {remaining} remaining
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="border-primary/30 text-primary">
                                  {progress.toFixed(0)}%
                                </Badge>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => cancelBatchJobMutation.mutate(job.id)}
                                  disabled={cancelBatchJobMutation.isPending}
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  data-testid={`button-cancel-batch-${job.id}`}
                                  title="Cancel batch job"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <Progress value={progress} className="h-2" />
                            
                            {job.contextNotes && (
                              <Collapsible>
                                <CollapsibleTrigger className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
                                  <FileText className="h-3 w-3" />
                                  Context Notes
                                  <ChevronDown className="h-3 w-3" />
                                </CollapsibleTrigger>
                                <CollapsibleContent className="mt-2">
                                  <div className="text-xs text-muted-foreground whitespace-pre-wrap p-3 bg-background/50 rounded border max-h-32 overflow-y-auto">
                                    {job.contextNotes}
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            )}
                            
                            <p className="text-xs text-muted-foreground">
                              Auto-refreshing every 5s...
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            )}

            {/* Key Metrics - Reduced to 4 cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Total Patent Ideas</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="hover-elevate rounded-full p-0.5" data-testid="help-total-ideas">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 text-sm" align="start">
                      <div className="space-y-2">
                        <h4 className="font-semibold">How This is Calculated</h4>
                        <p className="text-muted-foreground">
                          Total count of all patent ideas generated across all your submissions. Each industry problem typically generates 1 patent idea with multiple claims.
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-xl sm:text-3xl font-bold mt-1 sm:mt-2" data-testid="text-total-ideas">
                  {totalIdeas.toLocaleString()}
                </p>
              </Card>
              
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Total Market Potential</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="hover-elevate rounded-full p-0.5" data-testid="help-market-potential">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 text-sm" align="start">
                      <div className="space-y-2">
                        <h4 className="font-semibold">How This is Calculated</h4>
                        <p className="text-muted-foreground">
                          Sum of all individual patent market values. Each patent's market value is AI-estimated based on industry size, addressable market, competitive landscape, and monetization potential.
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-xl sm:text-3xl font-bold text-accent mt-1 sm:mt-2" data-testid="text-total-market-value">
                  {formatMarketValue(totalMarketValue)}
                </p>
              </Card>
              
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Avg. Novelty Score</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="hover-elevate rounded-full p-0.5" data-testid="help-novelty">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 text-sm" align="start">
                      <div className="space-y-2">
                        <h4 className="font-semibold">How This is Calculated</h4>
                        <p className="text-muted-foreground">
                          Average novelty rating across all patents. Novelty is scored 1-10 based on uniqueness vs. prior art, technological innovation, non-obviousness, and originality of the solution approach.
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-xl sm:text-3xl font-bold text-secondary mt-1 sm:mt-2" data-testid="text-avg-novelty-score">
                  {avgNovelty}/10
                </p>
              </Card>
              
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Industries</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button className="hover-elevate rounded-full p-0.5" data-testid="help-industries">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground transition-colors" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 text-sm" align="start">
                      <div className="space-y-2">
                        <h4 className="font-semibold">How This is Calculated</h4>
                        <p className="text-muted-foreground">
                          Count of unique industries covered by your patent portfolio. Industries are automatically classified by AI based on the problem domain and application area.
                        </p>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <p className="text-xl sm:text-3xl font-bold text-purple-600 dark:text-purple-500 mt-1 sm:mt-2" data-testid="text-industries-total">
                  {uniqueIndustries}
                </p>
              </Card>
            </div>

            {/* Sorting Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-sm font-medium">Sort by:</span>
                  <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as typeof sortOrder)}>
                    <SelectTrigger className="w-full sm:w-[160px] min-w-0" data-testid="select-sort-order">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="cpps-high">CPPS Score (High)</SelectItem>
                      <SelectItem value="cpps-low">CPPS Score (Low)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Status:</span>
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as any)}>
                    <SelectTrigger className="w-full sm:w-[140px] min-w-0" data-testid="select-status-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="cold">Cold</SelectItem>
                      <SelectItem value="warm">Warm</SelectItem>
                      <SelectItem value="hot">Hot</SelectItem>
                      <SelectItem value="won">Won</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {ideasWithCPPS.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium">CPPS:</span>
                    <Select value={recommendationFilter} onValueChange={(value) => setRecommendationFilter(value as typeof recommendationFilter)}>
                      <SelectTrigger className="w-full sm:w-[180px] min-w-0" data-testid="select-recommendation-filter" id="dashboard-filter-recommendation">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All ({ideasWithCPPS.length} scored)</SelectItem>
                        <SelectItem value="FILE_IMMEDIATELY" disabled={recommendationCounts.FILE_IMMEDIATELY === 0}>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-green-500" />
                            File Immediately ({recommendationCounts.FILE_IMMEDIATELY})
                          </span>
                        </SelectItem>
                        <SelectItem value="RECOMMENDED" disabled={recommendationCounts.RECOMMENDED === 0}>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            Recommended ({recommendationCounts.RECOMMENDED})
                          </span>
                        </SelectItem>
                        <SelectItem value="REVISE_FIRST" disabled={recommendationCounts.REVISE_FIRST === 0}>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Revise First ({recommendationCounts.REVISE_FIRST})
                          </span>
                        </SelectItem>
                        <SelectItem value="NOT_RECOMMENDED" disabled={recommendationCounts.NOT_RECOMMENDED === 0}>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-orange-500" />
                            Not Recommended ({recommendationCounts.NOT_RECOMMENDED})
                          </span>
                        </SelectItem>
                        <SelectItem value="ABANDON" disabled={recommendationCounts.ABANDON === 0}>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-red-500" />
                            Abandon ({recommendationCounts.ABANDON})
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Latest Patents Section - Shows newest patents regardless of status */}
            <Collapsible defaultOpen={false}>
              <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Sparkles className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">Latest Patent Ideas</CardTitle>
                        <CardDescription>Your 20 most recent ideas across all statuses</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadLatestPDF}
                        disabled={downloadingLatestPDF}
                        data-testid="button-download-latest-pdf"
                      >
                        {downloadingLatestPDF ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-1.5" />
                            PDF
                          </>
                        )}
                      </Button>
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" data-testid="button-toggle-latest">
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                  </div>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <div className="space-y-2 max-h-[600px] overflow-y-auto">
                      {(() => {
                        // Get 20 most recent patents across all statuses
                        const sortedByDate = [...filteredPatents]
                          .sort((a, b) => {
                            const dateA = new Date(a.generatedAt || 0).getTime();
                            const dateB = new Date(b.generatedAt || 0).getTime();
                            return dateB - dateA; // Newest first
                          })
                          .slice(0, 20);

                        if (sortedByDate.length === 0) {
                          return (
                            <div className="text-center py-8 text-muted-foreground">
                              No patent ideas found
                            </div>
                          );
                        }

                        return sortedByDate.map((patent) => {
                          const ideasCount = Array.isArray(patent.ideas) ? patent.ideas.length : 0;
                          const isNew = isNewPatent(patent.generatedAt);
                          
                          return (
                            <Card 
                              key={patent.id}
                              className="hover-elevate cursor-pointer"
                              onClick={() => {
                                const industryGroup = industryGroups.find(
                                  g => g.industry === patent.request?.industry
                                );
                                if (industryGroup) {
                                  const element = document.getElementById(`industry-${patent.request.industry.toLowerCase().replace(/\s+/g, '-')}`);
                                  element?.scrollIntoView({ behavior: 'smooth' });
                                }
                              }}
                              data-testid={`latest-patent-${patent.id}`}
                            >
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <h4 className="font-semibold text-sm line-clamp-1">
                                        {patent.request?.industry || "Unknown Industry"}
                                      </h4>
                                      {isNew ? (
                                        <Badge variant="default" className="bg-green-500 text-white text-xs">
                                          <Sparkles className="h-3 w-3 mr-1" />
                                          New
                                        </Badge>
                                      ) : null}
                                    </div>
                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                      {patent.request?.subdomain || "General"}
                                    </p>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                      {patent.request?.problem || "No problem statement"}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      {new Date(patent.generatedAt || "").toLocaleDateString()} at {new Date(patent.generatedAt || "").toLocaleTimeString()}
                                    </p>
                                  </div>
                                  
                                  <div className="flex flex-col gap-1 flex-shrink-0">
                                    <StatusSelector
                                      patentId={patent.id}
                                      currentStatus={normalizeStatus(patent.status)}
                                      onStatusChange={handleStatusChange}
                                      disabled={updateStatusMutation.isPending}
                                    />
                                    <Badge 
                                      variant="secondary" 
                                      className="text-xs cursor-pointer hover-elevate"
                                      data-testid={`badge-ideas-count-${patent.id}`}
                                      onClick={() => setSelectedPatentForIdeas(patent)}
                                    >
                                      <Lightbulb className="h-3 w-3 mr-1" />
                                      {ideasCount} ideas
                                    </Badge>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        });
                      })()}
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>

            {/* Conditional View: Pipeline or List (based on URL param) */}
            {viewMode === "pipeline" ? (
              <div className="mt-6">
                <WorkflowPipeline 
                  patents={filteredPatents} 
                  onStatusChange={handleStatusChange}
                />
              </div>
            ) : (
            <Accordion type="multiple" defaultValue={[]} className="space-y-8 mt-6">
              {/* Top 30 Ideas Overall - Across All Industries */}
              {(() => {
                // Collect all ideas across all industries
                const allIdeasFlat = industryGroups.flatMap(group => 
                  group.ideas.map(item => ({ ...item, industry: group.industry }))
                );
                
                // Sort by composite score and get top 30 across ALL patents
                const top30Overall = allIdeasFlat
                  .sort((a, b) => b.compositeScore - a.compositeScore)
                  .slice(0, 30);
                
                if (top30Overall.length === 0) return null;
                
                return (
                  <AccordionItem value="top-30-overall" className="border rounded-lg">
                    <div className="px-4 sm:px-6 py-4">
                      <AccordionTrigger className="p-0 hover:no-underline [&>svg]:hidden" data-testid="industry-top-30">
                        <div className="flex items-center gap-3 text-left">
                          <Trophy className="h-5 w-5 text-accent shrink-0" />
                          <h2 className="text-base sm:text-lg font-semibold">
                            Top 30 Ideas
                          </h2>
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {top30Overall.length} ideas
                          </Badge>
                          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                        </div>
                      </AccordionTrigger>
                    </div>
                    <AccordionContent>
                      <div className="px-6 pb-6">
                        <p className="text-sm text-muted-foreground mb-4">
                          Your strongest patent opportunities ranked by overall potential (Novelty, Defensibility, Speed, Market Value)
                        </p>
                        <div className="space-y-3">
                          {top30Overall.map((rankedItem, index) => {
                            const { idea, patent, compositeScore, industry } = rankedItem;
                            
                            return (
                              <div 
                                key={`top-${patent.id}-${idea.id}`}
                                className="p-4 rounded-lg border hover-elevate transition-all"
                                data-testid={`top-idea-${index + 1}`}
                              >
                                <div className="flex items-center gap-4">
                                  {/* Rank Badge */}
                                  <div className="flex-shrink-0">
                                    <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold ${
                                      index === 0 ? 'bg-accent text-accent-foreground' :
                                      index === 1 ? 'bg-secondary text-secondary-foreground' :
                                      index === 2 ? 'bg-muted text-muted-foreground' :
                                      'bg-muted text-muted-foreground'
                                    }`}>
                                      #{index + 1}
                                    </div>
                                  </div>
                                  
                                  {/* Content */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 min-w-0">
                                        <h4 className="font-semibold text-base break-words">{idea.title}</h4>
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                                          <Badge variant="outline" className="text-xs">
                                            {industry}
                                          </Badge>
                                          <span className="text-xs text-muted-foreground">•</span>
                                          <span className="text-xs text-muted-foreground break-words">{patent.request.subdomain}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* Scores */}
                                  <div className="hidden sm:flex gap-2 md:gap-4 flex-shrink-0">
                                    <div className="text-center">
                                      <p className="text-xs text-muted-foreground">Novelty</p>
                                      <p className="text-sm font-semibold">{idea.scores?.novelty || 0}/10</p>
                                    </div>
                                    <div className="text-center">
                                      <p className="text-xs text-muted-foreground">Defense</p>
                                      <p className="text-sm font-semibold">{idea.scores?.defensibility || 0}/10</p>
                                    </div>
                                    <div className="text-center">
                                      <p className="text-xs text-muted-foreground">Market</p>
                                      <p className="text-sm font-semibold break-all">{idea.scores?.marketValue || "$0"}</p>
                                    </div>
                                    <div className="text-center">
                                      <p className="text-xs text-muted-foreground">Score</p>
                                      <p className="text-sm font-bold text-accent">{compositeScore}</p>
                                    </div>
                                  </div>
                                </div>
                                
                                {/* Action Buttons */}
                                <div className="flex flex-wrap gap-2 mt-3">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 min-w-0"
                                    onClick={() => handlePriorArtSearch(patent.id, idea.id)}
                                    disabled={searchingPriorArt.has(`${patent.id}-${idea.id}`)}
                                    data-testid={`button-prior-art-top-${patent.id}-${idea.id}`}
                                  >
                                    {searchingPriorArt.has(`${patent.id}-${idea.id}`) ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        Searching...
                                      </>
                                    ) : (
                                      <>
                                        <Search className="mr-2 h-3 w-3" />
                                        Prior Art
                                      </>
                                    )}
                                  </Button>
                                  <Link href={`/patents/${patent.id}?from=/dashboard`} className="flex-1 min-w-0">
                                    <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-top-${patent.id}-${idea.id}`}>
                                      <ExternalLink className="mr-2 h-3 w-3" />
                                      Details
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 min-w-0"
                                    onClick={() => handleSharePatent(patent.id)}
                                    data-testid={`button-share-top-${patent.id}-${idea.id}`}
                                  >
                                    <Share2 className="mr-2 h-3 w-3" />
                                    Share
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="flex-1 bg-gradient-to-r from-purple-400 to-blue-400 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all duration-300 text-white hover:text-purple-400 border-2 border-transparent"
                                    onClick={() => handleGenerateUSPTO(patent.id, idea.id)}
                                    disabled={generatingUSPTO === `${patent.id}-${idea.id}`}
                                    data-testid={`button-uspto-top-${patent.id}-${idea.id}`}
                                  >
                                    {generatingUSPTO === `${patent.id}-${idea.id}` ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        Generating...
                                      </>
                                    ) : (
                                      <>
                                        <Gavel className="mr-2 h-3 w-3" />
                                        USPTO Docs
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-amber-400 hover:shadow-[0_0_15px_rgba(245,158,11,0.5)] transition-all duration-300 text-white hover:text-amber-400 border-2 border-transparent"
                                    onClick={() => handleGeneratePatentArt(patent.id, idea.id)}
                                    disabled={generatingPatentArt === `${patent.id}-${idea.id}`}
                                    data-testid={`button-patent-art-top-${patent.id}-${idea.id}`}
                                  >
                                    {generatingPatentArt === `${patent.id}-${idea.id}` ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        Drawing...
                                      </>
                                    ) : (
                                      <>
                                        <Pencil className="mr-2 h-3 w-3" />
                                        Drawing
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all duration-300 text-white hover:text-emerald-400 border-2 border-transparent"
                                    onClick={() => handleGeneratePatentHuntReport(patent.id, idea.id)}
                                    disabled={generatingPatentHuntReport === `${patent.id}-${idea.id}`}
                                    data-testid={`button-patenthunt-report-top-${patent.id}-${idea.id}`}
                                  >
                                    {generatingPatentHuntReport === `${patent.id}-${idea.id}` ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        Report...
                                      </>
                                    ) : (
                                      <>
                                        <FileText className="mr-2 h-3 w-3" />
                                        Report
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })()} 
              {industryGroups.map((group) => (
                <AccordionItem key={group.industry} value={group.industry} className="border rounded-lg">
                  <div className="flex items-center justify-between px-4 sm:px-6 py-4 gap-4">
                    <AccordionTrigger className="flex-1 p-0 hover:no-underline [&>svg]:hidden" data-testid={`industry-${group.industry}`}>
                      <div className="flex items-center gap-3 text-left">
                        <h2 className="text-base sm:text-lg font-semibold">
                          {group.industry}
                        </h2>
                        <Badge variant="secondary" className="text-xs shrink-0">
                          {group.ideas.length} {group.ideas.length === 1 ? 'idea' : 'ideas'}
                        </Badge>
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 [[data-state=open]_&]:rotate-180" />
                      </div>
                    </AccordionTrigger>
                    <div className="flex items-center gap-2 shrink-0">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`button-share-history-${group.industry}`}
                          >
                            <History className="h-4 w-4" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80" align="end">
                          <ShareHistoryPopover industry={group.industry} />
                        </PopoverContent>
                      </Popover>
                      
                      <div className="flex items-center">
                        {industryDownloadCount[group.industry] === "custom" ? (
                          <div className="flex items-center">
                            <input
                              type="number"
                              min="1"
                              max="1000"
                              placeholder="#"
                              className="w-14 h-8 px-2 text-xs border rounded-l-md rounded-r-none border-r-0 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                              data-testid={`input-custom-count-${group.industry}`}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                const val = e.target.value;
                                setIndustryDownloadCount(prev => ({ 
                                  ...prev, 
                                  [`${group.industry}_customValue`]: val 
                                }));
                              }}
                              value={industryDownloadCount[`${group.industry}_customValue`] || ""}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-1 rounded-none border-y"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIndustryDownloadCount(prev => ({ 
                                  ...prev, 
                                  [group.industry]: "all" 
                                }));
                              }}
                              data-testid={`button-reset-count-${group.industry}`}
                            >
                              ×
                            </Button>
                          </div>
                        ) : (
                          <Select 
                            value={industryDownloadCount[group.industry] || "all"} 
                            onValueChange={(value) => {
                              setIndustryDownloadCount(prev => ({ 
                                ...prev, 
                                [group.industry]: value 
                              }));
                            }}
                          >
                            <SelectTrigger 
                              className="w-20 h-8 text-xs rounded-r-none border-r-0" 
                              data-testid={`select-download-count-${group.industry}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              <SelectItem value="5">Top 5</SelectItem>
                              <SelectItem value="10">Top 10</SelectItem>
                              <SelectItem value="20">Top 20</SelectItem>
                              <SelectItem value="50">Top 50</SelectItem>
                              <SelectItem value="100">Top 100</SelectItem>
                              <SelectItem value="custom">Custom...</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadIndustrySummary(group.industry);
                          }}
                          disabled={downloadingIndustrySummary === group.industry}
                          data-testid={`button-download-summary-${group.industry}`}
                          className="h-8 text-xs rounded-l-none"
                        >
                          {downloadingIndustrySummary === group.industry ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Download className="h-4 w-4 sm:mr-1.5" />
                              <span className="hidden sm:inline">PDF</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  <AccordionContent className="px-4 sm:px-6 pb-6">
                    {/* Sort controls for this industry */}
                    <div className="flex items-center gap-3 pb-4 border-b">
                      <span className="text-sm text-muted-foreground">Sort by:</span>
                      <Select
                        value={industrySortOrder[group.industry] || "composite"}
                        onValueChange={(value) => setIndustrySortOrder(prev => ({
                          ...prev,
                          [group.industry]: value as "composite" | "novelty" | "defensibility" | "marketValue" | "cpps" | "roi"
                        }))}
                      >
                        <SelectTrigger className="w-40 h-8 text-sm" data-testid={`select-industry-sort-${group.industry}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="roi">ROI Score</SelectItem>
                          <SelectItem value="cpps">CPPS Score</SelectItem>
                          <SelectItem value="composite">Composite Score</SelectItem>
                          <SelectItem value="marketValue">Market Value</SelectItem>
                          <SelectItem value="novelty">Novelty</SelectItem>
                          <SelectItem value="defensibility">Defensibility</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                      {group.ideas.map((rankedItem) => {
                        const { idea, patent, rank, compositeScore } = rankedItem;
                        const marketValue = parseInt((idea.scores?.marketValue || "$0").replace(/[^0-9]/g, '')) || 0;
                        const isTopRanked = rank === 1;
                        
                        return (
                          <Card 
                            key={`${patent.id}-${idea.id}`} 
                            className={`transition-all duration-300 hover:scale-[1.02] hover:-translate-y-2 hover:border-blue-400 hover:shadow-xl ${isTopRanked ? 'ring-2 ring-accent' : ''}`} 
                            data-testid={`card-idea-${patent.id}-${idea.id}`}
                          >
                            <CardHeader className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <CardTitle className="text-lg leading-tight">{idea.title}</CardTitle>
                                  <CardDescription className="text-sm mt-1">
                                    {patent.request.subdomain}
                                  </CardDescription>
                                </div>
                                <div className="flex flex-col gap-1 shrink-0 items-end">
                                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                    <Badge 
                                      variant="default"
                                      className={`text-white text-base sm:text-lg font-bold px-3 sm:px-4 py-1.5 sm:py-2 shadow-lg ${
                                        rank === 1 
                                          ? "bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500" 
                                          : rank === 2 
                                            ? "bg-gradient-to-r from-gray-400 via-slate-300 to-gray-400"
                                            : rank === 3
                                              ? "bg-gradient-to-r from-amber-700 via-orange-600 to-amber-700"
                                              : "bg-gradient-to-r from-gray-500 to-gray-600"
                                      }`}
                                      data-testid={`badge-rank-${rank}`}
                                    >
                                      #{rank}
                                    </Badge>
                                    {isNewPatent(patent.generatedAt) && (
                                      <Badge variant="default" className="bg-green-500 text-white text-xs px-2 py-0.5 flex items-center gap-1">
                                        <Sparkles className="h-3 w-3" />
                                        New
                                      </Badge>
                                    )}
                                  </div>
                                  <StatusBadge 
                                    status={normalizeStatus(patent.status)} 
                                    onStatusChange={(newStatus: PatentStatus) => {
                                      updateStatusMutation.mutate({ patentId: patent.id, status: newStatus });
                                    }}
                                    disabled={updateStatusMutation.isPending}
                                  />
                                  {isTopRanked && (
                                    <Badge variant="default" className="bg-accent text-accent-foreground">
                                      <Award className="h-3 w-3" />
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <p className="text-sm text-muted-foreground line-clamp-3">
                                {idea.problem}
                              </p>
                              
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <Zap className="h-4 w-4 text-purple-600 dark:text-purple-500" />
                                    <span className="text-muted-foreground">Composite</span>
                                  </div>
                                  <span className="text-sm font-bold text-purple-600 dark:text-purple-500">
                                    {compositeScore}/100
                                  </span>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <Lightbulb className="h-4 w-4 text-secondary" />
                                    <span className="text-muted-foreground">Novelty</span>
                                  </div>
                                  <span className={`text-sm font-bold ${getNoveltyColor(idea.scores?.novelty || 0)}`}>
                                    {idea.scores?.novelty || 0}/10
                                  </span>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <Shield className="h-4 w-4 text-green-600 dark:text-green-500" />
                                    <span className="text-muted-foreground">Defensibility</span>
                                  </div>
                                  <span className="text-sm font-bold text-green-600 dark:text-green-500">
                                    {idea.scores?.defensibility || 0}/10
                                  </span>
                                </div>
                                
                                {idea.scores?.speedToClaim && (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Clock className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                                      <span className="text-muted-foreground">Speed to Claim</span>
                                    </div>
                                    <span className="text-sm font-bold text-blue-600 dark:text-blue-500">
                                      {idea.scores.speedToClaim}/10
                                    </span>
                                  </div>
                                )}

                                {idea.scores?.detectability && (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Eye className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                                      <span className="text-muted-foreground">Detectability</span>
                                    </div>
                                    <span className={`text-sm font-bold ${idea.scores.detectability >= 7 ? 'text-green-600 dark:text-green-500' : idea.scores.detectability >= 5 ? 'text-orange-600 dark:text-orange-500' : 'text-red-600 dark:text-red-500'}`}>
                                      {idea.scores.detectability}/10
                                    </span>
                                  </div>
                                )}

                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <DollarSign className="h-4 w-4 text-accent" />
                                    <span className="text-muted-foreground">Market Value</span>
                                  </div>
                                  <span className="text-sm font-bold text-accent">
                                    ${marketValue}M+
                                  </span>
                                </div>

                                {idea.roiScores && (
                                  <div className="flex items-center justify-between pt-2 border-t">
                                    <div className="flex items-center gap-2 text-sm">
                                      <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
                                      <span className="text-muted-foreground font-medium">ROI Score</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className={`text-sm font-bold ${idea.roiScores.roiScore >= 70 ? 'text-emerald-600 dark:text-emerald-500' : idea.roiScores.roiScore >= 50 ? 'text-yellow-600 dark:text-yellow-500' : 'text-red-600 dark:text-red-500'}`}>
                                        {idea.roiScores.roiScore}/100
                                      </span>
                                      {idea.roiScores.isFileWorthy && (
                                        <Badge variant="outline" className="text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700">
                                          70+ FILE
                                        </Badge>
                                      )}
                                      {idea.roiScores.isGoldenPatent && (
                                        <Badge variant="outline" className="text-xs bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700">
                                          <Trophy className="h-3 w-3 mr-1" />
                                          GOLDEN
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                )}
                                
                                {idea.mvpCost && (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Briefcase className="h-4 w-4 text-blue-600 dark:text-blue-500" />
                                      <span className="text-muted-foreground">MVP Cost</span>
                                    </div>
                                    <span className="text-sm font-bold text-blue-600 dark:text-blue-500" data-testid={`text-mvp-cost-${patent.id}-${idea.id}`}>
                                      {idea.mvpCost}
                                    </span>
                                  </div>
                                )}
                                
                                {idea.provisionalPatentCost && (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Gavel className="h-4 w-4 text-purple-600 dark:text-purple-500" />
                                      <span className="text-muted-foreground">Provisional Patent</span>
                                    </div>
                                    <span className="text-sm font-bold text-purple-600 dark:text-purple-500" data-testid={`text-provisional-cost-${patent.id}-${idea.id}`}>
                                      {idea.provisionalPatentCost}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-2 pt-2">
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 min-w-0 transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                                    onClick={() => handlePriorArtSearch(patent.id, idea.id)}
                                    disabled={searchingPriorArt.has(`${patent.id}-${idea.id}`)}
                                    data-testid={`button-prior-art-${patent.id}-${idea.id}`}
                                  >
                                    {searchingPriorArt.has(`${patent.id}-${idea.id}`) ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        <span className="hidden sm:inline">Searching...</span>
                                        <span className="sm:hidden">Search</span>
                                      </>
                                    ) : (
                                      <>
                                        <Search className="mr-2 h-3 w-3" />
                                        <span className="hidden sm:inline">Prior Art</span>
                                        <span className="sm:hidden">Art</span>
                                      </>
                                    )}
                                  </Button>
                                  <Link href={`/patents/${patent.id}?from=/dashboard`} className="flex-1 min-w-0 group hover:underline">
                                    <Button variant="outline" size="sm" className="w-full transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid={`button-view-idea-${patent.id}-${idea.id}`}>
                                      <ExternalLink className="mr-2 h-3 w-3 transition-transform group-hover:translate-x-1" />
                                      Details
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 min-w-0 transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                                    onClick={() => handleSharePatent(patent.id)}
                                    data-testid={`button-share-idea-${patent.id}-${idea.id}`}
                                  >
                                    <Share2 className="mr-2 h-3 w-3" />
                                    Share
                                  </Button>
                                </div>
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="w-full bg-gradient-to-r from-purple-400 to-blue-400 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all duration-300 text-white hover:text-purple-400 border-2 border-transparent"
                                  onClick={() => handleGenerateUSPTO(patent.id, idea.id)}
                                  disabled={generatingUSPTO === `${patent.id}-${idea.id}`}
                                  data-testid={`button-uspto-${patent.id}-${idea.id}`}
                                >
                                  {generatingUSPTO === `${patent.id}-${idea.id}` ? (
                                    <>
                                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                      <span className="hidden sm:inline">Generating USPTO Docs...</span>
                                      <span className="sm:hidden">Generating...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Gavel className="mr-2 h-3 w-3" />
                                      <span className="hidden sm:inline">Generate USPTO Docs</span>
                                      <span className="sm:hidden">USPTO Docs</span>
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all duration-300 text-white hover:text-emerald-400 border-2 border-transparent"
                                  onClick={() => handleGeneratePatentHuntReport(patent.id, idea.id)}
                                  disabled={generatingPatentHuntReport === `${patent.id}-${idea.id}`}
                                  data-testid={`button-patenthunt-report-${patent.id}-${idea.id}`}
                                >
                                  {generatingPatentHuntReport === `${patent.id}-${idea.id}` ? (
                                    <>
                                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                      <span className="hidden sm:inline">Generating Report...</span>
                                      <span className="sm:hidden">Generating...</span>
                                    </>
                                  ) : (
                                    <>
                                      <FileText className="mr-2 h-3 w-3" />
                                      <span className="hidden sm:inline">PatentHunt Report</span>
                                      <span className="sm:hidden">Report</span>
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-cyan-400 hover:shadow-[0_0_15px_rgba(6,182,212,0.5)] transition-all duration-300 text-white hover:text-cyan-400 border-2 border-transparent"
                                  onClick={() => handleDeepResearch(patent.id, idea.id)}
                                  disabled={researchingDeepDive.has(`${patent.id}-${idea.id}`)}
                                  data-testid={`button-deep-research-${patent.id}-${idea.id}`}
                                >
                                  {researchingDeepDive.has(`${patent.id}-${idea.id}`) ? (
                                    <>
                                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                      <span className="hidden sm:inline">Researching...</span>
                                      <span className="sm:hidden">Research...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Telescope className="mr-2 h-3 w-3" />
                                      <span className="hidden sm:inline">Deep Dive Research</span>
                                      <span className="sm:hidden">Deep Dive</span>
                                    </>
                                  )}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            )}
          </div>
        )}
      </main>
      <footer className="border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-muted-foreground">
            Transforming industry problems into defensible patents • Powered by AI
          </p>
        </div>
      </footer>
      <ProfileWelcomeModal 
        open={showProfileWelcome}
        onOpenChange={(open) => {
          setShowProfileWelcome(open);
          if (!open) {
            // Remember the user dismissed the modal
            localStorage.setItem("profileWelcomeDismissed", "true");
          }
        }}
        profiles={profiles}
        onProfileSelected={(profileId) => {
          setSelectedProfileId(profileId);
          setShowProfileWelcome(false);
          localStorage.setItem("profileWelcomeDismissed", "true");
        }}
      />
      <InventorProfileModal
        open={showInventorProfileModal}
        onOpenChange={setShowInventorProfileModal}
        onComplete={handleInventorProfileComplete}
      />
      {pendingUSPTOGeneration && selectedProfileId && (
        <USPTOFormatModal
          isOpen={showFormatModal}
          onClose={handleFormatModalClose}
          patentId={pendingUSPTOGeneration.patentId}
          ideaId={pendingUSPTOGeneration.ideaId}
          profileId={selectedProfileId}
        />
      )}
      {/* Patent Art Dialog */}
      <Dialog open={patentArtImage !== null} onOpenChange={(open) => !open && setPatentArtImage(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-primary" />
              USPTO Patent Art - FIG. 1
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {patentArtImage && (
              <div className="border rounded-lg overflow-hidden bg-white">
                <img 
                  src={patentArtImage.dataUrl} 
                  alt="Generated Patent Art" 
                  className="w-full h-auto"
                />
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setPatentArtImage(null)}>
                Close
              </Button>
              <Button onClick={downloadPatentArt}>
                <Download className="mr-2 h-4 w-4" />
                Download PNG
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Patent Ideas Dialog */}
      <Dialog open={selectedPatentForIdeas !== null} onOpenChange={(open) => !open && setSelectedPatentForIdeas(null)}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Patent Ideas - {selectedPatentForIdeas?.request.industry}
            </DialogTitle>
            <DialogDescription asChild>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{selectedPatentForIdeas?.request.subdomain}</span>
                <span>•</span>
                <span>{Array.isArray(selectedPatentForIdeas?.ideas) ? selectedPatentForIdeas.ideas.length : 0} ideas</span>
              </div>
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            {selectedPatentForIdeas && Array.isArray(selectedPatentForIdeas.ideas) && selectedPatentForIdeas.ideas.map((idea, index) => {
              const compositeScore = ((idea.scores?.novelty || 0) * 30) + 
                                      ((idea.scores?.defensibility || 0) * 30) + 
                                      ((idea.scores?.speedToClaim || 0) * 20) + 
                                      (Math.min(parseInt((idea.scores?.marketValue || "$0").replace(/[^0-9]/g, '')) / 10, 20));
              const marketValue = parseInt((idea.scores?.marketValue || "$0").replace(/[^0-9]/g, '')) || 0;
              
              return (
                <Card key={idea.id || index} className="hover-elevate" data-testid={`dialog-idea-card-${index}`}>
                  <CardHeader className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <CardTitle className="text-base leading-tight flex items-center gap-2">
                          <span className="font-bold text-primary">#{index + 1}</span>
                          {idea.title}
                        </CardTitle>
                      </div>
                      <Badge variant="default" className="bg-accent text-accent-foreground">
                        {Math.round(compositeScore)}/100
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Problem:</p>
                      <p className="text-sm line-clamp-2">{idea.problem}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Solution:</p>
                      <p className="text-sm line-clamp-2">{idea.solution}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs">
                          <Lightbulb className="h-3 w-3 text-secondary" />
                          <span className="text-muted-foreground">Novelty</span>
                        </div>
                        <span className="text-xs font-bold">{idea.scores?.novelty || 0}/10</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs">
                          <Shield className="h-3 w-3 text-green-600" />
                          <span className="text-muted-foreground">Defense</span>
                        </div>
                        <span className="text-xs font-bold">{idea.scores?.defensibility || 0}/10</span>
                      </div>
                      
                      {idea.scores?.detectability !== undefined && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-xs">
                            <Eye className="h-3 w-3 text-orange-600 dark:text-orange-500" />
                            <span className="text-muted-foreground">Detectability</span>
                          </div>
                          <span className={`text-xs font-bold ${idea.scores.detectability >= 7 ? 'text-green-600 dark:text-green-500' : idea.scores.detectability >= 5 ? 'text-orange-600 dark:text-orange-500' : 'text-red-600 dark:text-red-500'}`}>
                            {idea.scores.detectability}/10
                          </span>
                        </div>
                      )}
                      
                      {idea.scores?.speedToClaim && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-xs">
                            <Clock className="h-3 w-3 text-blue-600" />
                            <span className="text-muted-foreground">Speed</span>
                          </div>
                          <span className="text-xs font-bold">{idea.scores.speedToClaim}/10</span>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs">
                          <DollarSign className="h-3 w-3 text-accent" />
                          <span className="text-muted-foreground">Market</span>
                        </div>
                        <span className="text-xs font-bold">${marketValue}M+</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => setSelectedIdeaForDetails(idea)}
                        data-testid={`button-view-full-${index}`}
                      >
                        <Eye className="mr-1 h-3 w-3" />
                        View Full
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          if (selectedPatentForIdeas) {
                            handlePriorArtSearch(selectedPatentForIdeas.id, idea.id);
                          }
                        }}
                        disabled={searchingPriorArt.has(`${selectedPatentForIdeas?.id}-${idea.id}`)}
                        data-testid={`button-prior-art-dialog-${index}`}
                      >
                        {searchingPriorArt.has(`${selectedPatentForIdeas?.id}-${idea.id}`) ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Searching...
                          </>
                        ) : (
                          <>
                            <Search className="mr-1 h-3 w-3" />
                            Prior Art
                          </>
                        )}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-purple-400 to-blue-400"
                        onClick={() => {
                          if (selectedPatentForIdeas) {
                            handleGenerateUSPTO(selectedPatentForIdeas.id, idea.id);
                            setSelectedPatentForIdeas(null);
                          }
                        }}
                        disabled={generatingUSPTO === `${selectedPatentForIdeas?.id}-${idea.id}`}
                        data-testid={`button-uspto-dialog-${index}`}
                      >
                        {generatingUSPTO === `${selectedPatentForIdeas?.id}-${idea.id}` ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Gavel className="mr-1 h-3 w-3" />
                            USPTO
                          </>
                        )}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500"
                        onClick={() => {
                          if (selectedPatentForIdeas) {
                            handleGeneratePatentArt(selectedPatentForIdeas.id, idea.id);
                          }
                        }}
                        disabled={generatingPatentArt === `${selectedPatentForIdeas?.id}-${idea.id}`}
                        data-testid={`button-patent-art-dialog-${index}`}
                      >
                        {generatingPatentArt === `${selectedPatentForIdeas?.id}-${idea.id}` ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Drawing...
                          </>
                        ) : (
                          <>
                            <Pencil className="mr-1 h-3 w-3" />
                            Drawing
                          </>
                        )}
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500"
                        onClick={() => {
                          if (selectedPatentForIdeas) {
                            handleGeneratePatentHuntReport(selectedPatentForIdeas.id, idea.id);
                            setSelectedPatentForIdeas(null);
                          }
                        }}
                        disabled={generatingPatentHuntReport === `${selectedPatentForIdeas?.id}-${idea.id}`}
                        data-testid={`button-patenthunt-report-dialog-${index}`}
                      >
                        {generatingPatentHuntReport === `${selectedPatentForIdeas?.id}-${idea.id}` ? (
                          <>
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            Report...
                          </>
                        ) : (
                          <>
                            <FileText className="mr-1 h-3 w-3" />
                            Report
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      {/* Patent Idea Full Details Dialog */}
      <Dialog open={selectedIdeaForDetails !== null} onOpenChange={(open) => !open && setSelectedIdeaForDetails(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              {selectedIdeaForDetails?.title}
            </DialogTitle>
            <DialogDescription>
              Full patent idea details and specifications
            </DialogDescription>
          </DialogHeader>
          
          {selectedIdeaForDetails && (
            <div className="space-y-6 mt-4">
              {/* Scores Summary */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Lightbulb className="h-4 w-4 text-secondary" />
                      <span className="text-xs font-medium text-muted-foreground">Novelty</span>
                    </div>
                    <p className="text-2xl font-bold">{selectedIdeaForDetails.scores?.novelty || 0}/10</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Shield className="h-4 w-4 text-green-600" />
                      <span className="text-xs font-medium text-muted-foreground">Defensibility</span>
                    </div>
                    <p className="text-2xl font-bold">{selectedIdeaForDetails.scores?.defensibility || 0}/10</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Eye className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                      <span className="text-xs font-medium text-muted-foreground">Detectability</span>
                    </div>
                    <p className={`text-2xl font-bold ${(selectedIdeaForDetails.scores?.detectability || 0) >= 7 ? 'text-green-600 dark:text-green-500' : (selectedIdeaForDetails.scores?.detectability || 0) >= 5 ? 'text-orange-600 dark:text-orange-500' : 'text-red-600 dark:text-red-500'}`}>
                      {selectedIdeaForDetails.scores?.detectability || 0}/10
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-medium text-muted-foreground">Speed to Claim</span>
                    </div>
                    <p className="text-2xl font-bold">{selectedIdeaForDetails.scores?.speedToClaim || 0}/10</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="h-4 w-4 text-accent" />
                      <span className="text-xs font-medium text-muted-foreground">Market Value</span>
                    </div>
                    <p className="text-2xl font-bold">{selectedIdeaForDetails.scores?.marketValue || "$0"}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Problem & Solution */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    Problem Statement
                  </h4>
                  <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.problem}
                  </p>
                </div>
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <Lightbulb className="h-4 w-4 text-primary" />
                    Proposed Solution
                  </h4>
                  <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.solution}
                  </p>
                </div>
              </div>

              {/* Market Opportunity */}
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-green-500" />
                  Market Opportunity
                </h4>
                <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg">
                  {selectedIdeaForDetails.marketOpportunity}
                </p>
              </div>

              {/* Claims */}
              {selectedIdeaForDetails.claims && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-purple-500" />
                    Patent Claims
                  </h4>
                  <div className="space-y-3 bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.claims.method && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">Method Claim</p>
                        <p className="text-sm mt-1">{selectedIdeaForDetails.claims.method}</p>
                      </div>
                    )}
                    {selectedIdeaForDetails.claims.device && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">Device Claim</p>
                        <p className="text-sm mt-1">{selectedIdeaForDetails.claims.device}</p>
                      </div>
                    )}
                    {selectedIdeaForDetails.claims.system && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">System Claim</p>
                        <p className="text-sm mt-1">{selectedIdeaForDetails.claims.system}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ROI */}
              {selectedIdeaForDetails.roi && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    ROI Analysis
                  </h4>
                  <p className="text-sm text-muted-foreground bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.roi}
                  </p>
                </div>
              )}

              {/* Prior Art Gaps */}
              {selectedIdeaForDetails.priorArtGaps && selectedIdeaForDetails.priorArtGaps.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <Search className="h-4 w-4 text-blue-500" />
                    Prior Art Gaps / Differentiators
                  </h4>
                  <ul className="space-y-2 bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.priorArtGaps.map((gap, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <ArrowRight className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{gap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Risks */}
              {selectedIdeaForDetails.risks && selectedIdeaForDetails.risks.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    Risks & Challenges
                  </h4>
                  <ul className="space-y-2 bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.risks.map((risk, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <AlertTriangle className="h-4 w-4 text-orange-400 flex-shrink-0 mt-0.5" />
                        <span className="text-muted-foreground">{risk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Next Steps */}
              {selectedIdeaForDetails.nextSteps && selectedIdeaForDetails.nextSteps.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <ArrowRight className="h-4 w-4 text-primary" />
                    Recommended Next Steps
                  </h4>
                  <ol className="space-y-2 bg-muted/30 p-4 rounded-lg">
                    {selectedIdeaForDetails.nextSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Badge variant="outline" className="h-5 w-5 p-0 flex items-center justify-center flex-shrink-0 text-xs">
                          {idx + 1}
                        </Badge>
                        <span className="text-muted-foreground">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Development Estimates */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Coins className="h-4 w-4 text-yellow-500" />
                      <span className="text-xs font-medium text-muted-foreground">MVP Cost</span>
                    </div>
                    <p className="text-lg font-bold">{selectedIdeaForDetails.mvpCost}</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-blue-500" />
                      <span className="text-xs font-medium text-muted-foreground">MVP Timeframe</span>
                    </div>
                    <p className="text-lg font-bold">{selectedIdeaForDetails.mvpTimeframe}</p>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Gavel className="h-4 w-4 text-purple-500" />
                      <span className="text-xs font-medium text-muted-foreground">Provisional Patent Cost</span>
                    </div>
                    <p className="text-lg font-bold">{selectedIdeaForDetails.provisionalPatentCost}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Prior Art Results (if available) */}
              {selectedIdeaForDetails.priorArt && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <Search className="h-4 w-4 text-purple-500" />
                    Prior Art Search Results
                  </h4>
                  <div className="bg-muted/30 p-4 rounded-lg space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Summary</p>
                      <p className="text-sm">{selectedIdeaForDetails.priorArt.summary}</p>
                    </div>
                    {selectedIdeaForDetails.priorArt.similarPatents && selectedIdeaForDetails.priorArt.similarPatents.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-2">Similar Patents Found</p>
                        <div className="space-y-3">
                          {selectedIdeaForDetails.priorArt.similarPatents.map((patent, idx) => (
                            <div key={idx} className="bg-background/50 p-3 rounded border">
                              <p className="font-medium text-sm">{patent.title}</p>
                              {patent.number && (
                                <p className="text-xs text-muted-foreground">Patent #{patent.number}</p>
                              )}
                              <p className="text-xs text-muted-foreground mt-1">Similarity: {patent.similarity}</p>
                              {patent.differentiators && patent.differentiators.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-xs font-medium">Key Differentiators:</p>
                                  <ul className="text-xs text-muted-foreground mt-1">
                                    {patent.differentiators.map((diff, didx) => (
                                      <li key={didx} className="flex items-start gap-1">
                                        <span className="text-primary">•</span> {diff}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Searched on: {new Date(selectedIdeaForDetails.priorArt.searchedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="flex justify-end pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedIdeaForDetails(null)}
                  data-testid="button-close-details"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
