import { useQuery } from "@tanstack/react-query";
import { type SavedPatent, type BatchJob, type PatentIdea } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FileText, Loader2, Share2, ExternalLink, Lightbulb, Clock, Shield, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { useEffect } from "react";

export default function Dashboard() {
  const { toast } = useToast();
  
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

  if (patentsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />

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
        <AppHeader />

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

  const totalIdeas = patents?.reduce((sum, p) => sum + p.ideas.length, 0) || 0;
  const totalMarketValue = patents?.reduce((sum, p) => {
    const patentValue = p.ideas.reduce((ideaSum, idea) => {
      const value = parseInt(idea.scores.marketValue.replace(/[^0-9]/g, ''));
      return ideaSum + (isNaN(value) ? 0 : value);
    }, 0);
    return sum + patentValue;
  }, 0) || 0;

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

  // Group patents by industry and extract individual ideas
  type IndustryGroup = {
    industry: string;
    ideas: Array<{
      idea: PatentIdea;
      patent: SavedPatent;
    }>;
  };

  const industryGroups: IndustryGroup[] = patents ? Array.from(
    patents.reduce((map, patent) => {
      const industry = patent.request.industry;
      if (!map.has(industry)) {
        map.set(industry, { industry, ideas: [] });
      }
      patent.ideas.forEach(idea => {
        map.get(industry)!.ideas.push({ idea, patent });
      });
      return map;
    }, new Map<string, IndustryGroup>()).values()
  ) : [];

  const getNoveltyColor = (score: number) => {
    if (score >= 7) return "text-green-600 dark:text-green-500";
    if (score >= 4) return "text-accent";
    return "text-red-600 dark:text-red-500";
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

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
                  ${totalMarketValue.toLocaleString()}M+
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
                  ${estimatedCapital.toLocaleString()}M
                </p>
              </Card>
              
              <Card className="p-4">
                <p className="text-sm text-muted-foreground font-medium">Industries</p>
                <p className="text-3xl font-bold text-purple-600 dark:text-purple-500 mt-2" data-testid="text-industries-total">
                  {uniqueIndustries}
                </p>
              </Card>
            </div>

            {industryGroups.map((group) => (
              <div key={group.industry} className="space-y-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold" data-testid={`industry-${group.industry}`}>
                    {group.industry}
                  </h2>
                  <Badge variant="secondary">
                    {group.ideas.length} {group.ideas.length === 1 ? 'idea' : 'ideas'}
                  </Badge>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.ideas.map(({ idea, patent }, idx) => {
                    const marketValue = parseInt(idea.scores.marketValue.replace(/[^0-9]/g, '')) || 0;
                    
                    return (
                      <Card key={`${patent.id}-${idx}`} className="hover-elevate transition-all" data-testid={`card-idea-${patent.id}-${idx}`}>
                        <CardHeader className="space-y-2">
                          <CardTitle className="text-lg leading-tight">{idea.title}</CardTitle>
                          <CardDescription className="text-sm">
                            {patent.request.subdomain}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <p className="text-sm text-muted-foreground line-clamp-3">
                            {idea.problem}
                          </p>
                          
                          <div className="space-y-2">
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
                            
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm">
                                <DollarSign className="h-4 w-4 text-accent" />
                                <span className="text-muted-foreground">Market Value</span>
                              </div>
                              <span className="text-sm font-bold text-accent">
                                ${marketValue}M+
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Link href={`/patents/${patent.id}`} className="flex-1">
                              <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-idea-${patent.id}-${idx}`}>
                                <ExternalLink className="mr-2 h-3 w-3" />
                                Details
                              </Button>
                            </Link>
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleSharePatent(patent.id)}
                              data-testid={`button-share-idea-${patent.id}-${idx}`}
                            >
                              <Share2 className="mr-2 h-3 w-3" />
                              Share
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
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
    </div>
  );
}
