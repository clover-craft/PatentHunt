import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { type SavedPatent } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Lightbulb, Calendar, TrendingUp, FileText, Loader2, Home, Shield, DollarSign, AlertTriangle, CheckCircle2, ChevronRight, Download, Search, Clock, Coins, HelpCircle, MessageSquare, ChevronDown } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { InventorProfileModal } from "@/components/InventorProfileModal";
import { FeedbackModal } from "@/components/FeedbackModal";

export default function PatentView() {
  const [matchShared, paramsShared] = useRoute("/patents/shared/:shareToken");
  const [matchDirect, paramsDirect] = useRoute("/patents/:id");
  const { toast } = useToast();
  const [generatingUSPTO, setGeneratingUSPTO] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string; format: 'individual' | 'combined' | 'both' } | null>(null);
  const [searchingPriorArt, setSearchingPriorArt] = useState<Set<string>>(new Set());
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<{ patentId: string; ideaId: string; ideaTitle: string } | null>(null);
  
  const shareToken = paramsShared?.shareToken;
  const patentId = paramsDirect?.id;
  
  // Determine which endpoint to use based on the route
  const isSharedRoute = matchShared;
  const queryKey = isSharedRoute 
    ? ["/api/patents/shared", shareToken]
    : ["/api/patents", patentId];

  const { data: patent, isLoading, error } = useQuery<SavedPatent>({
    queryKey,
    enabled: !!(shareToken || patentId),
  });

  const handleGenerateUSPTO = async (patentId: string, ideaId: string, format: 'individual' | 'combined' | 'both') => {
    setPendingUSPTOGeneration({ patentId, ideaId, format });
    setShowInventorProfileModal(true);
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
      
      // Refetch patent to get updated data with prior art results
      await queryClient.invalidateQueries({ queryKey });
      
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

  const handleInventorProfileComplete = async (profileId: string) => {
    console.log("[USPTO] handleInventorProfileComplete called with profileId:", profileId);
    console.log("[USPTO] pendingUSPTOGeneration:", pendingUSPTOGeneration);
    
    if (!pendingUSPTOGeneration) {
      console.error("[USPTO] No pending generation found!");
      return;
    }
    
    const { patentId, ideaId, format } = pendingUSPTOGeneration;
    console.log("[USPTO] Starting generation:", { patentId, ideaId, format, profileId });
    setGeneratingUSPTO(ideaId);
    
    try {
      const formatDescriptions = {
        individual: "5 separate PDFs (ADS, Specification, Claims, Abstract, Drawings)",
        combined: "single combined PDF",
        both: "6 files (5 individual PDFs + 1 combined PDF)"
      };

      toast({
        title: "Generating USPTO Documents",
        description: `Creating ${formatDescriptions[format]}...`,
      });

      console.log("[USPTO] Making API request to:", `/api/patents/${patentId}/ideas/${ideaId}/generate-uspto-docs`);
      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/generate-uspto-docs`, {
        profileId,
        format,
      });
      console.log("[USPTO] API response received");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      
      // Get filename from Content-Disposition header
      const contentDisposition = response.headers.get("Content-Disposition");
      const filenameMatch = contentDisposition?.match(/filename="?(.+?)"?$/);
      const filename = filenameMatch ? filenameMatch[1] : `patent-${ideaId}-uspto.${format === 'combined' ? 'pdf' : 'zip'}`;
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "USPTO Documents Ready!",
        description: `Your ${formatDescriptions[format]} ${format === 'combined' ? 'has' : 'have'} been downloaded and ready to file.`,
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate USPTO documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingUSPTO(null);
      setPendingUSPTOGeneration(null);
    }
  };

  const handleOpenFeedback = (patentId: string, ideaId: string, ideaTitle: string) => {
    setFeedbackTarget({ patentId, ideaId, ideaTitle });
    setShowFeedbackModal(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Patent View</h1>
                <p className="text-sm text-muted-foreground">Shared Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[400px]" data-testid="container-loading-patent">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
              <p className="text-muted-foreground">Loading patent ideas...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !patent) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Patent View</h1>
                <p className="text-sm text-muted-foreground">Shared Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-destructive" data-testid="container-error-patent">
            <CardHeader>
              <CardTitle className="text-destructive">Patent Not Found</CardTitle>
              <CardDescription>The patent you're looking for doesn't exist or has been removed.</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/">
                <Button>
                  <Home className="mr-2 h-4 w-4" />
                  Go to Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 7) return "text-green-600 dark:text-green-500";
    if (score >= 5) return "text-yellow-600 dark:text-yellow-500";
    return "text-red-600 dark:text-red-500";
  };

  const getScoreBadgeColor = (score: number) => {
    if (score >= 7) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    if (score >= 5) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4" data-testid="breadcrumbs">
            <Link href="/" className="hover:text-foreground transition-colors">
              <span>Home</span>
            </Link>
            <ChevronRight className="h-4 w-4" />
            <Link href="/dashboard" className="hover:text-foreground transition-colors">
              <span>Dashboard</span>
            </Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground font-medium">Patent Details</span>
          </nav>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold" data-testid="text-patent-view-title">Patent Ideas</h1>
                <p className="text-sm text-muted-foreground">
                  Generated {format(new Date(patent.generatedAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-go-dashboard">
                <Home className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <Card data-testid="card-patent-context">
            <CardHeader>
              <CardTitle>Patent Context</CardTitle>
              <CardDescription>Industry and problem statement</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  <FileText className="mr-1 h-3 w-3" />
                  {patent.request.industry}
                </Badge>
                <Badge variant="secondary">
                  <TrendingUp className="mr-1 h-3 w-3" />
                  {patent.request.subdomain}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{patent.request.problem}</p>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {patent.ideas.map((idea, index) => (
              <Card key={index} data-testid={`card-patent-idea-${index}`} className="hover-elevate">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2" data-testid={`text-idea-title-${index}`}>
                        {idea.title}
                      </CardTitle>
                      <div className="flex flex-wrap gap-2 mb-3">
                        <Badge className={getScoreBadgeColor(Number(idea.scores.novelty))}>
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Novelty: {idea.scores.novelty}/10
                        </Badge>
                        <Badge className={getScoreBadgeColor(Number(idea.scores.defensibility))}>
                          <Shield className="mr-1 h-3 w-3" />
                          Defensibility: {idea.scores.defensibility}/10
                        </Badge>
                        <Badge className={getScoreBadgeColor(Number(idea.scores.marketValue))}>
                          <DollarSign className="mr-1 h-3 w-3" />
                          Market: {idea.scores.marketValue}
                        </Badge>
                        {idea.mvpCost && (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            <Coins className="mr-1 h-3 w-3" />
                            MVP: {idea.mvpCost}
                          </Badge>
                        )}
                        {idea.mvpTimeframe && (
                          <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                            <Clock className="mr-1 h-3 w-3" />
                            {idea.mvpTimeframe}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {patent.id && (
                      <div className="flex gap-2 flex-wrap">
                        {!isSharedRoute && !idea.priorArt && (
                          <Button
                            variant="outline"
                            onClick={() => handlePriorArtSearch(patent.id, idea.id)}
                            disabled={searchingPriorArt.has(`${patent.id}-${idea.id}`)}
                            data-testid={`button-prior-art-${index}`}
                          >
                            {searchingPriorArt.has(`${patent.id}-${idea.id}`) ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Searching...
                              </>
                            ) : (
                              <>
                                <Search className="mr-2 h-4 w-4" />
                                Search Prior Art
                              </>
                            )}
                          </Button>
                        )}
                        {!isSharedRoute && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                disabled={generatingUSPTO === idea.id}
                                data-testid={`button-generate-uspto-${index}`}
                              >
                                {generatingUSPTO === idea.id ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <Download className="mr-2 h-4 w-4" />
                                    Generate USPTO Docs
                                    <ChevronDown className="ml-2 h-4 w-4" />
                                  </>
                                )}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleGenerateUSPTO(patent.id, idea.id, 'individual')}
                                data-testid={`menu-item-individual-${index}`}
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                <div className="flex flex-col">
                                  <span className="font-medium">Individual PDFs</span>
                                  <span className="text-xs text-muted-foreground">5 separate documents (ZIP)</span>
                                </div>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleGenerateUSPTO(patent.id, idea.id, 'combined')}
                                data-testid={`menu-item-combined-${index}`}
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                <div className="flex flex-col">
                                  <span className="font-medium">Combined PDF</span>
                                  <span className="text-xs text-muted-foreground">Single merged document</span>
                                </div>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleGenerateUSPTO(patent.id, idea.id, 'both')}
                                data-testid={`menu-item-both-${index}`}
                              >
                                <Download className="mr-2 h-4 w-4" />
                                <div className="flex flex-col">
                                  <span className="font-medium">Both Formats</span>
                                  <span className="text-xs text-muted-foreground">6 files: 5 individual + 1 combined (ZIP)</span>
                                </div>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        <Button
                          variant="outline"
                          onClick={() => handleOpenFeedback(patent.id, idea.id, idea.title)}
                          data-testid={`button-feedback-${index}`}
                        >
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Expert Feedback
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">Problem</h3>
                    <p className="text-sm text-muted-foreground">{idea.problem}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">Solution</h3>
                    <p className="text-sm text-muted-foreground">{idea.solution}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">Claims</h3>
                    <div className="space-y-2">
                      {idea.claims.method && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Method Claim:</p>
                          <p className="text-sm text-muted-foreground pl-4">{idea.claims.method}</p>
                        </div>
                      )}
                      {idea.claims.device && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">Device Claim:</p>
                          <p className="text-sm text-muted-foreground pl-4">{idea.claims.device}</p>
                        </div>
                      )}
                      {idea.claims.system && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">System Claim:</p>
                          <p className="text-sm text-muted-foreground pl-4">{idea.claims.system}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {idea.risks && idea.risks.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
                        Key Risks
                      </h3>
                      <ul className="space-y-1 pl-4">
                        {idea.risks.map((risk, riskIndex) => (
                          <li key={riskIndex} className="text-sm text-muted-foreground list-disc">
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {idea.nextSteps && idea.nextSteps.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2">Next Steps</h3>
                      <ol className="space-y-1 pl-4">
                        {idea.nextSteps.map((step, stepIndex) => (
                          <li key={stepIndex} className="text-sm text-muted-foreground list-decimal">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {idea.roi && (
                    <div className="bg-muted/50 rounded-lg p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <h3 className="text-sm font-semibold text-foreground">ROI Estimate</h3>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-sm">
                                Return on Investment (ROI) estimate shows the expected financial benefit of implementing this patent. 
                                This includes potential cost savings, revenue increases, or market advantages over a typical 2-3 year period.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <p className="text-sm text-muted-foreground">{idea.roi}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>

      <InventorProfileModal
        open={showInventorProfileModal}
        onOpenChange={setShowInventorProfileModal}
        onComplete={handleInventorProfileComplete}
      />

      {feedbackTarget && (
        <FeedbackModal
          open={showFeedbackModal}
          onOpenChange={setShowFeedbackModal}
          patentId={feedbackTarget.patentId}
          ideaId={feedbackTarget.ideaId}
          ideaTitle={feedbackTarget.ideaTitle}
        />
      )}
    </div>
  );
}
