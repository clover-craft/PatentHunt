import { useQuery } from "@tanstack/react-query";
import { type SavedPatent, type BatchJob, type PatentIdea } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FileText, Loader2, Share2, ExternalLink, Lightbulb, Clock, Shield, DollarSign, Award, ChevronDown, Zap, Search, Briefcase, Gavel, Download, Trophy } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useState, useMemo, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { InventorProfileModal } from "@/components/InventorProfileModal";

export default function Dashboard() {
  const { toast } = useToast();
  const [searchingPriorArt, setSearchingPriorArt] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [generatingUSPTO, setGeneratingUSPTO] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [downloadingIndustrySummary, setDownloadingIndustrySummary] = useState<string | null>(null);
  const [industryOrder, setIndustryOrder] = useState<string[]>([]);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  
  const { data: patents, isLoading: patentsLoading, error: patentsError, refetch: refetchPatents } = useQuery<SavedPatent[]>({
    queryKey: ["/api/patents"],
  });

  const { data: batchJobs, refetch: refetchBatchJobs } = useQuery<BatchJob[]>({
    queryKey: ["/api/batch-jobs"],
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
    // After profile is selected, proceed with USPTO generation
    if (!pendingUSPTOGeneration) return;
    
    const { patentId, ideaId } = pendingUSPTOGeneration;
    const key = `${patentId}-${ideaId}`;
    setGeneratingUSPTO(key);
    
    try {
      toast({
        title: "Generating USPTO Documents",
        description: "AI is creating your provisional patent application package...",
      });

      const response = await fetch(`/api/patents/${patentId}/ideas/${ideaId}/generate-uspto`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ profileId }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate USPTO documents");
      }

      // Download the ZIP file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = response.headers.get("Content-Disposition")?.split("filename=")[1] || "USPTO_PACKAGE.zip";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "USPTO Package Ready",
        description: "Your provisional patent application has been downloaded",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate USPTO documents",
        variant: "destructive",
      });
    } finally {
      setGeneratingUSPTO(null);
      setPendingUSPTOGeneration(null);
    }
  };

  if (patentsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[400px]" data-testid="container-loading-dashboard">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
              <p className="text-muted-foreground">Loading your saved patents...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (patentsError) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-destructive" data-testid="container-error-dashboard">
            <CardHeader>
              <CardTitle className="text-destructive">Error Loading Patents</CardTitle>
              <CardDescription>Failed to load your saved patents. Please try again.</CardDescription>
            </CardHeader>
          </Card>
        </main>
      </div>
    );
  }

  // Helper function to parse market value with M/B/K suffixes
  const parseMarketValue = (marketValue: string): number => {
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

  const totalIdeas = patents?.reduce((sum, p) => sum + p.ideas.length, 0) || 0;
  const totalMarketValueRaw = patents?.reduce((sum, p) => {
    const patentValue = p.ideas.reduce((ideaSum, idea) => {
      return ideaSum + parseMarketValue(idea.scores.marketValue);
    }, 0);
    return sum + patentValue;
  }, 0) || 0;
  
  // Reduce by 10% to remove legal fees
  const totalMarketValue = Math.round(totalMarketValueRaw * 0.90);

  const avgNovelty = patents && totalIdeas > 0
    ? (patents.reduce((sum, p) => 
        sum + p.ideas.reduce((ideaSum, idea) => ideaSum + idea.scores.novelty, 0), 0
      ) / totalIdeas).toFixed(1)
    : "0";

  const avgDefensibility = patents && totalIdeas > 0
    ? (patents.reduce((sum, p) => 
        sum + p.ideas.reduce((ideaSum, idea) => ideaSum + idea.scores.defensibility, 0), 0
      ) / totalIdeas).toFixed(1)
    : "0";

  // Estimate capital needed to MVP based on market value (typically 5-10% of market potential)
  const estimatedCapital = Math.round(totalMarketValue * 0.075); // 7.5% average

  // Count unique industries
  const uniqueIndustries = patents 
    ? new Set(patents.map(p => p.request.industry)).size 
    : 0;

  // Calculate composite score for ranking (0-100) - memoized for performance
  const calculateCompositeScore = useCallback((idea: PatentIdea): number => {
    const noveltyWeight = 0.35;
    const defensibilityWeight = 0.35;
    const speedToClaimWeight = 0.20;
    const marketValueWeight = 0.10;
    
    // Normalize scores to 0-10 scale
    const novelty = idea.scores.novelty || 0;
    const defensibility = idea.scores.defensibility || 0;
    const speedToClaim = idea.scores.speedToClaim || 5; // default to middle if not set
    
    // Normalize market value ($10M = 1 point, capped at 10)
    const marketValueInMillions = parseMarketValue(idea.scores.marketValue);
    const marketValue = Math.min(10, marketValueInMillions / 10);
    
    const compositeScore = (
      (novelty * noveltyWeight) +
      (defensibility * defensibilityWeight) +
      (speedToClaim * speedToClaimWeight) +
      (marketValue * marketValueWeight)
    ) * 10; // Scale to 0-100
    
    return Math.round(compositeScore * 10) / 10; // Round to 1 decimal
  }, []);

  // Filter patents based on search query - memoized
  const filteredPatents = useMemo(() => {
    if (!patents) return [];
    if (!searchQuery.trim()) return patents;
    
    const query = searchQuery.toLowerCase();
    
    return patents.map(patent => ({
      ...patent,
      ideas: patent.ideas.filter(idea => 
        idea.title.toLowerCase().includes(query) ||
        idea.problem.toLowerCase().includes(query) ||
        idea.solution.toLowerCase().includes(query) ||
        patent.request.industry.toLowerCase().includes(query) ||
        patent.request.subdomain.toLowerCase().includes(query)
      )
    })).filter(patent => patent.ideas.length > 0);
  }, [patents, searchQuery]);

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

  // Memoize industry grouping and ranking - expensive calculation
  const industryGroups: IndustryGroup[] = useMemo(() => {
    if (!filteredPatents.length) return [];
    
    return Array.from(
      filteredPatents.reduce((map, patent) => {
        const industry = patent.request.industry;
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
      // Sort by composite score (highest first) and assign ranks
      group.ideas.sort((a, b) => b.compositeScore - a.compositeScore);
      group.ideas.forEach((item, index) => {
        item.rank = index + 1;
      });
      group.topIdea = group.ideas[0] || null;
      return group;
    });
  }, [filteredPatents, calculateCompositeScore]);

  // Load industry order from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('industryOrder');
    if (saved) {
      try {
        setIndustryOrder(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved industry order');
      }
    }
  }, []);

  // Save industry order to localStorage whenever it changes
  useEffect(() => {
    if (industryOrder.length > 0) {
      localStorage.setItem('industryOrder', JSON.stringify(industryOrder));
    }
  }, [industryOrder]);

  // Initialize order when industryGroups first load
  useEffect(() => {
    if (industryGroups.length > 0 && industryOrder.length === 0) {
      setIndustryOrder(industryGroups.map(g => g.industry));
    }
  }, [industryGroups, industryOrder.length]);

  // Order industryGroups based on saved order
  const orderedIndustryGroups = useMemo(() => {
    if (industryOrder.length === 0) return industryGroups;
    
    const ordered: IndustryGroup[] = [];
    const groupMap = new Map(industryGroups.map(g => [g.industry, g]));
    
    // Add industries in saved order
    industryOrder.forEach(industry => {
      const group = groupMap.get(industry);
      if (group) {
        ordered.push(group);
        groupMap.delete(industry);
      }
    });
    
    // Add any new industries that weren't in saved order
    groupMap.forEach(group => ordered.push(group));
    
    return ordered;
  }, [industryGroups, industryOrder]);

  // Handle drag end
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      setIndustryOrder((items) => {
        const oldIndex = items.indexOf(active.id as string);
        const newIndex = items.indexOf(over.id as string);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }, []);

  const getNoveltyColor = (score: number) => {
    if (score >= 7) return "text-green-600 dark:text-green-500";
    if (score >= 4) return "text-accent";
    return "text-red-600 dark:text-red-500";
  };

  const handleDownloadIndustrySummary = async (industry: string) => {
    try {
      setDownloadingIndustrySummary(industry);
      
      toast({
        title: "Generating Report",
        description: "Creating industry portfolio summary...",
      });

      const response = await fetch(`/api/industry-summary/${encodeURIComponent(industry)}`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${industry.replace(/[^a-zA-Z0-9]/g, '_')}_Portfolio_Summary.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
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

  return (
    <div className="min-h-screen bg-background">
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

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
            {queueCount > 0 && (
              <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary animate-pulse" />
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Queries in Queue</p>
                    <p className="text-2xl font-bold text-primary">
                      <span data-testid="text-queue-count">{queueCount}</span> processing
                    </p>
                    <p className="text-xs text-muted-foreground">Auto-refreshing every 5s...</p>
                  </div>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Total Patent Ideas</p>
                <p className="text-3xl font-bold mt-2" data-testid="text-total-ideas">
                  {totalIdeas}
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Total Market Potential</p>
                <p className="text-3xl font-bold text-accent mt-2" data-testid="text-total-market-value">
                  {formatMarketValue(totalMarketValue)}
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Avg. Novelty Score</p>
                <p className="text-3xl font-bold text-secondary mt-2" data-testid="text-avg-novelty-score">
                  {avgNovelty}/10
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Avg. Defensibility</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-500 mt-2" data-testid="text-avg-defensibility">
                  {avgDefensibility}/10
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Capital to MVP</p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-500 mt-2" data-testid="text-capital-mvp">
                  {formatMarketValue(estimatedCapital)}
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Industries</p>
                <p className="text-3xl font-bold text-purple-600 dark:text-purple-500 mt-2" data-testid="text-industries-total">
                  {uniqueIndustries}
                </p>
              </Card>
            </div>

            {/* Top 10 Ideas Overall - Across All Industries */}
            {(() => {
              // Collect all ideas across all industries
              const allIdeasFlat = industryGroups.flatMap(group => 
                group.ideas.map(item => ({ ...item, industry: group.industry }))
              );
              
              // Sort by composite score and get top 10
              const top10Overall = allIdeasFlat
                .sort((a, b) => b.compositeScore - a.compositeScore)
                .slice(0, 10);
              
              if (top10Overall.length === 0) return null;
              
              return (
                <Card className="mt-6">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Trophy className="h-6 w-6 text-accent" />
                      <CardTitle className="text-2xl">Top 10 Ideas - All Industries</CardTitle>
                    </div>
                    <CardDescription>
                      Your strongest patent opportunities ranked by overall potential (Novelty, Defensibility, Speed, Market Value)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {top10Overall.map((rankedItem, index) => {
                        const { idea, patent, compositeScore, industry } = rankedItem;
                        
                        return (
                          <div 
                            key={`top-${patent.id}-${idea.id}`}
                            className="flex items-center gap-4 p-4 rounded-lg border hover-elevate transition-all"
                            data-testid={`top-idea-${index + 1}`}
                          >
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
                                  <h4 className="font-semibold text-base truncate">{idea.title}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className="text-xs">
                                      {industry}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">•</span>
                                    <span className="text-xs text-muted-foreground">{patent.request.subdomain}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Scores */}
                            <div className="flex gap-4 flex-shrink-0">
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Novelty</p>
                                <p className="text-sm font-semibold">{idea.scores.novelty}/10</p>
                              </div>
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Defense</p>
                                <p className="text-sm font-semibold">{idea.scores.defensibility}/10</p>
                              </div>
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Market</p>
                                <p className="text-sm font-semibold">{idea.scores.marketValue}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground">Score</p>
                                <p className="text-sm font-bold text-accent">{compositeScore}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })()}

            <DndContext 
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext 
                items={orderedIndustryGroups.map(g => g.industry)}
                strategy={verticalListSortingStrategy}
              >
                <Accordion type="multiple" defaultValue={[]} className="space-y-4 mt-6">
                  {orderedIndustryGroups.map((group) => (
                    <SortableIndustryItem
                      key={group.industry}
                      group={group}
                      downloadingIndustrySummary={downloadingIndustrySummary}
                      handleDownloadIndustrySummary={handleDownloadIndustrySummary}
                      searchingPriorArt={searchingPriorArt}
                      generatingUSPTO={generatingUSPTO}
                      handleSearchPriorArt={handleSearchPriorArt}
                      handleGenerateUSPTO={handleGenerateUSPTO}
                    />
                  ))}
                </Accordion>
              </SortableContext>
            </DndContext>
                        const { idea, patent, rank, compositeScore } = rankedItem;
                        const marketValue = parseInt(idea.scores.marketValue.replace(/[^0-9]/g, '')) || 0;
                        const isTopRanked = rank === 1;
                        
                        return (
                          <Card 
                            key={`${patent.id}-${idea.id}`} 
                            className={`transition-all duration-300 hover:scale-[1.02] hover:-translate-y-2 hover:border-blue-400 hover:shadow-xl ${isTopRanked ? 'ring-2 ring-accent' : ''}`} 
                            data-testid={`card-idea-${patent.id}-${idea.id}`}
                          >
                            <CardHeader className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1">
                                  <CardTitle className="text-lg leading-tight">{idea.title}</CardTitle>
                                  <CardDescription className="text-sm mt-1">
                                    {patent.request.subdomain}
                                  </CardDescription>
                                </div>
                                <div className="flex flex-col gap-1">
                                  <Badge 
                                    variant={rank === 1 ? "default" : "secondary"} 
                                    className={rank === 1 ? "bg-accent text-accent-foreground" : ""}
                                  >
                                    #{rank}
                                  </Badge>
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
                                  <span className={`text-sm font-bold ${getNoveltyColor(idea.scores.novelty)}`}>
                                    {idea.scores.novelty}/10
                                  </span>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <Shield className="h-4 w-4 text-green-600 dark:text-green-500" />
                                    <span className="text-muted-foreground">Defensibility</span>
                                  </div>
                                  <span className="text-sm font-bold text-green-600 dark:text-green-500">
                                    {idea.scores.defensibility}/10
                                  </span>
                                </div>
                                
                                {idea.scores.speedToClaim && (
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
                                
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-sm">
                                    <DollarSign className="h-4 w-4 text-accent" />
                                    <span className="text-muted-foreground">Market Value</span>
                                  </div>
                                  <span className="text-sm font-bold text-accent">
                                    ${marketValue}M+
                                  </span>
                                </div>
                                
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
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1 transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
                                    onClick={() => handlePriorArtSearch(patent.id, idea.id)}
                                    disabled={searchingPriorArt.has(`${patent.id}-${idea.id}`)}
                                    data-testid={`button-prior-art-${patent.id}-${idea.id}`}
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
                                  <Link href={`/patents/${patent.id}`} className="flex-1 group hover:underline">
                                    <Button variant="outline" size="sm" className="w-full transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid={`button-view-idea-${patent.id}-${idea.id}`}>
                                      <ExternalLink className="mr-2 h-3 w-3 transition-transform group-hover:translate-x-1" />
                                      Details
                                    </Button>
                                  </Link>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    className="flex-1 transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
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
                                  className="w-full bg-purple-600 hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-600 transition-all duration-300"
                                  onClick={() => handleGenerateUSPTO(patent.id, idea.id)}
                                  disabled={generatingUSPTO === `${patent.id}-${idea.id}`}
                                  data-testid={`button-uspto-${patent.id}-${idea.id}`}
                                >
                                  {generatingUSPTO === `${patent.id}-${idea.id}` ? (
                                    <>
                                      <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                      Generating USPTO Docs...
                                    </>
                                  ) : (
                                    <>
                                      <Gavel className="mr-2 h-3 w-3" />
                                      Generate USPTO Docs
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

      <InventorProfileModal
        open={showInventorProfileModal}
        onOpenChange={setShowInventorProfileModal}
        onComplete={handleInventorProfileComplete}
      />
    </div>
  );
}
