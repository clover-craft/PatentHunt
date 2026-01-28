import { type PatentIdea, type CPPSScore } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { ScoreExplanation } from "@/components/ScoreExplanation";
import {
  Shield,
  TrendingUp,
  FileText,
  Download,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Gavel,
  UserCheck,
  X,
  Calendar,
  Clock,
  Zap,
  Scale,
  Target,
  DollarSign,
  Info,
  Wand2,
  Search,
  Loader2
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PatentCardProps {
  idea: PatentIdea;
  index: number;
  patentId?: string;
  onDownloadPDF?: (idea: PatentIdea) => void;
  onGenerateUSPTO?: (patentId: string, ideaId: string) => void;
  onPriorArtSearch?: (idea: PatentIdea) => void;
  onDeepResearch?: (idea: PatentIdea) => void;
  assignedToExpert?: string | null;
  assignedExpertName?: string | null;
  assignedAt?: string | null;
  estimatedCompletionDate?: string | null;
  isAdmin?: boolean;
}

export function PatentCard({ idea, index, patentId, onDownloadPDF, onGenerateUSPTO, onPriorArtSearch, onDeepResearch, assignedToExpert, assignedExpertName, assignedAt, estimatedCompletionDate, isAdmin }: PatentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { toast } = useToast();
  
  // Fetch experts list (only if admin)
  const { data: experts, isLoading: expertsLoading } = useQuery<Array<{ id: string; username: string }>>({
    queryKey: ["/api/experts"],
    enabled: isAdmin === true,
  });

  // Assign patent mutation
  const assignMutation = useMutation({
    mutationFn: async ({ expertUserId, expertName }: { expertUserId: string; expertName: string }) => {
      if (!patentId) throw new Error("Patent ID required");
      await apiRequest("POST", `/api/patents/${patentId}/assign`, {
        expertUserId,
        expertName,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
      toast({
        title: "Patent Assigned",
        description: "Patent has been assigned to expert successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Assignment Failed",
        description: "Failed to assign patent to expert.",
        variant: "destructive",
      });
    },
  });

  // Unassign patent mutation
  const unassignMutation = useMutation({
    mutationFn: async () => {
      if (!patentId) throw new Error("Patent ID required");
      await apiRequest("POST", `/api/patents/${patentId}/unassign`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
      toast({
        title: "Patent Unassigned",
        description: "Patent has been unassigned successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Unassignment Failed",
        description: "Failed to unassign patent.",
        variant: "destructive",
      });
    },
  });

  const handleAssign = (expertUserId: string) => {
    // Prevent assignment if another mutation is pending
    if (assignMutation.isPending || unassignMutation.isPending) return;
    
    const expert = experts?.find(e => e.id === expertUserId);
    if (expert) {
      assignMutation.mutate({
        expertUserId: expert.id,
        expertName: expert.username,
      });
    }
  };

  const handleUnassign = () => {
    // Prevent unassignment if another mutation is pending
    if (assignMutation.isPending || unassignMutation.isPending) return;
    
    unassignMutation.mutate();
  };

  const isAnyMutationPending = assignMutation.isPending || unassignMutation.isPending;
  
  const getNoveltyColor = (score: number) => {
    if (score >= 7) return "bg-secondary text-secondary-foreground";
    if (score >= 5) return "bg-accent text-accent-foreground";
    return "bg-destructive text-destructive-foreground";
  };

  const getNoveltyIcon = (score: number) => {
    if (score >= 7) return <CheckCircle2 className="h-3.5 w-3.5" />;
    return <AlertCircle className="h-3.5 w-3.5" />;
  };

  // CPPS Score helpers
  const getCPPSColor = (score: number) => {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 60) return "text-blue-600 dark:text-blue-400";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
    if (score >= 20) return "text-orange-600 dark:text-orange-400";
    return "text-red-600 dark:text-red-400";
  };

  const getCPPSBgColor = (score: number) => {
    if (score >= 80) return "bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800";
    if (score >= 60) return "bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800";
    if (score >= 40) return "bg-yellow-100 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800";
    if (score >= 20) return "bg-orange-100 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800";
    return "bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800";
  };

  const getRecommendationLabel = (recommendation: string) => {
    const labels: Record<string, { text: string; color: string }> = {
      FILE_IMMEDIATELY: { text: "FILE IMMEDIATELY", color: "bg-green-500 text-white" },
      RECOMMENDED: { text: "RECOMMENDED", color: "bg-blue-500 text-white" },
      REVISE_FIRST: { text: "REVISE FIRST", color: "bg-yellow-500 text-black" },
      NOT_RECOMMENDED: { text: "NOT RECOMMENDED", color: "bg-orange-500 text-white" },
      ABANDON: { text: "ABANDON", color: "bg-red-500 text-white" },
    };
    return labels[recommendation] || { text: recommendation, color: "bg-gray-500 text-white" };
  };

  const cppsScores = idea.cppsScores;
  const isAssigned = !!assignedToExpert;

  return (
    <Card 
      className={cn(
        "hover-elevate transition-all duration-200",
        isAssigned && "opacity-60 bg-muted/30"
      )}
      data-testid={`card-patent-${idea.id}`}
    >
      <CardHeader className="space-y-3 pb-4">
        {/* CPPS Score Header */}
        {cppsScores && (
          <div
            className={cn(
              "flex items-center justify-between p-3 -mx-6 -mt-6 border-b",
              getCPPSBgColor(cppsScores.cppsScore)
            )}
            id={`patent-card-cpps-score-${idea.id}`}
          >
            <div className="flex items-center gap-3">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2">
                      <div className={cn("text-3xl font-bold", getCPPSColor(cppsScores.cppsScore))}>
                        {cppsScores.cppsScore.toFixed(0)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <div className="font-semibold">CPPS</div>
                        <div>/100</div>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-xs">
                    <p className="font-semibold mb-1">Comprehensive Patent Potential Score</p>
                    <p className="text-xs">Research-backed 0-100 score combining novelty, legal strength, market opportunity, and financial efficiency.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge
                className={cn("text-xs font-bold px-3 py-1", getRecommendationLabel(cppsScores.recommendation).color)}
                id={`patent-card-recommendation-badge-${idea.id}`}
              >
                {getRecommendationLabel(cppsScores.recommendation).text}
              </Badge>
              <ScoreExplanation
                cppsScores={cppsScores}
                cppsInputData={idea.cppsInputData}
                compact={false}
              />
            </div>
          </div>
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs font-semibold px-2 py-1">
              IDEA #{index + 1}
            </Badge>
            <Badge className={cn("text-xs font-semibold px-2 py-1 flex items-center gap-1", getNoveltyColor(idea.scores.novelty))}>
              {getNoveltyIcon(idea.scores.novelty)}
              {idea.scores.novelty >= 7 ? "Novel" : idea.scores.novelty >= 5 ? "Review" : "Pivot"}
            </Badge>
            {idea.cppsInputData?.trlLevel && (
              <Badge variant="secondary" className="text-xs px-2 py-1">
                TRL {idea.cppsInputData.trlLevel}
              </Badge>
            )}
          </div>
          <Badge className="bg-accent text-accent-foreground text-xs font-semibold px-2 py-1 whitespace-nowrap">
            {idea.scores.marketValue}
          </Badge>
        </div>

        <h3 className="text-xl font-bold leading-tight" data-testid={`text-title-${idea.id}`}>
          {idea.title}
        </h3>

        {/* Assignment UI (Admin Only) */}
        {isAdmin && patentId && (
          <div className="border-t pt-3 space-y-2">
            {isAssigned ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">
                      Assigned to: <span className="text-primary font-semibold">{assignedExpertName}</span>
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleUnassign}
                    disabled={isAnyMutationPending}
                    data-testid={`button-unassign-${idea.id}`}
                  >
                    <X className="h-4 w-4 mr-1" />
                    {isAnyMutationPending ? "Processing..." : "Unassign"}
                  </Button>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground pl-6">
                  {assignedAt && (
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>Assigned {format(new Date(assignedAt), "MMM d, yyyy")}</span>
                    </div>
                  )}
                  {estimatedCompletionDate && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>Due {format(new Date(estimatedCompletionDate), "MMM d, yyyy")}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <UserCheck className="h-4 w-4 text-muted-foreground" />
                <Select 
                  onValueChange={handleAssign} 
                  disabled={isAnyMutationPending || expertsLoading || !experts || experts.length === 0}
                >
                  <SelectTrigger className="w-full" data-testid={`select-assign-expert-${idea.id}`}>
                    <SelectValue 
                      placeholder={
                        expertsLoading 
                          ? "Loading experts..." 
                          : !experts || experts.length === 0 
                            ? "No experts available" 
                            : "Assign to Expert..."
                      } 
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {experts?.map(expert => (
                      <SelectItem key={expert.id} value={expert.id}>
                        {expert.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 overflow-hidden">
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Problem</p>
              <p className="text-sm leading-relaxed break-words">{idea.problem}</p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <Lightbulb className="h-4 w-4 mt-0.5 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Solution</p>
              <p className="text-sm leading-relaxed font-medium break-words">{idea.solution}</p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <TrendingUp className="h-4 w-4 mt-0.5 text-accent shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Market Opportunity</p>
              <p className="text-sm leading-relaxed break-words">{idea.marketOpportunity}</p>
            </div>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <h4 className="text-sm font-semibold uppercase tracking-wide">Patent Claims</h4>
          </div>
          <div className="space-y-2 pl-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">Method Claim:</p>
              <p className="text-sm leading-relaxed break-words">{idea.claims.method}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">Device Claim:</p>
              <p className="text-sm leading-relaxed break-words">{idea.claims.device}</p>
            </div>
            {idea.claims.system && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">System Claim:</p>
                <p className="text-sm leading-relaxed break-words">{idea.claims.system}</p>
              </div>
            )}
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <h4 className="text-sm font-semibold uppercase tracking-wide">Scores</h4>
          </div>

          {/* CPPS Sub-Scores Breakdown */}
          {cppsScores && (
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-muted/30 rounded-lg"
              id={`patent-card-scores-breakdown-${idea.id}`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Zap className="h-3 w-3 text-yellow-500" />
                  <p className="text-xs text-muted-foreground font-medium">Novelty</p>
                </div>
                <Progress value={cppsScores.noveltyScore} className="h-2" />
                <p className="text-sm font-bold">{cppsScores.noveltyScore.toFixed(0)}/100</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Scale className="h-3 w-3 text-blue-500" />
                  <p className="text-xs text-muted-foreground font-medium">Legal</p>
                </div>
                <Progress value={cppsScores.legalScore} className="h-2" />
                <p className="text-sm font-bold">{cppsScores.legalScore.toFixed(0)}/100</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <Target className="h-3 w-3 text-green-500" />
                  <p className="text-xs text-muted-foreground font-medium">Market</p>
                </div>
                <Progress value={cppsScores.marketScore} className="h-2" />
                <p className="text-sm font-bold">{cppsScores.marketScore.toFixed(0)}/100</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3 text-purple-500" />
                  <p className="text-xs text-muted-foreground font-medium">Financial</p>
                </div>
                <Progress value={cppsScores.financialScore} className="h-2" />
                <p className="text-sm font-bold">{cppsScores.financialScore.toFixed(0)}/100</p>
              </div>
            </div>
          )}

          {/* Legacy Scores */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium">Novelty (Legacy)</p>
              <p className="text-xl sm:text-2xl font-bold" data-testid={`score-novelty-${idea.id}`}>
                {idea.scores.novelty}/10
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium">Defensibility</p>
              <p className="text-xl sm:text-2xl font-bold" data-testid={`score-defensibility-${idea.id}`}>
                {idea.scores.defensibility}/10
              </p>
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <p className="text-xs text-muted-foreground font-medium">Market Value</p>
              <p className="text-base sm:text-lg font-bold break-all" data-testid={`score-marketvalue-${idea.id}`}>
                {idea.scores.marketValue}
              </p>
            </div>
          </div>

          {/* Additional CPPS Info */}
          {cppsScores && idea.cppsInputData && (
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="outline" className="gap-1">
                <span className="text-muted-foreground">TRL:</span> {idea.cppsInputData.trlLevel}/9
              </Badge>
              <Badge variant="outline" className="gap-1">
                <span className="text-muted-foreground">Regulatory:</span> {idea.cppsInputData.regulatoryPathway.toUpperCase()}
              </Badge>
              <Badge variant="outline" className="gap-1">
                <span className="text-muted-foreground">Market:</span> {idea.cppsInputData.competitiveDensity}
              </Badge>
            </div>
          )}
        </div>

        {(idea.mvpCost || idea.provisionalPatentCost) && (
          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-muted-foreground" />
              <h4 className="text-sm font-semibold uppercase tracking-wide">Cost Estimates</h4>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {idea.mvpCost && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">MVP Development</p>
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-500" data-testid={`cost-mvp-${idea.id}`}>
                    {idea.mvpCost}
                  </p>
                </div>
              )}
              {idea.provisionalPatentCost && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Provisional Patent</p>
                  <p className="text-lg font-bold text-purple-600 dark:text-purple-500" data-testid={`cost-provisional-${idea.id}`}>
                    {idea.provisionalPatentCost}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {isExpanded && (
          <>
            {/* Prior Art Search Results (if available) */}
            {idea.priorArt && (
              <div className="border-t pt-4 space-y-4 bg-muted/50 -mx-6 px-6 py-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-accent" />
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-accent">Prior Art Search Results</h4>
                  <Badge variant="outline" className="text-xs">
                    {new Date(idea.priorArt.searchedAt).toLocaleDateString()}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Summary</p>
                    <p className="text-sm leading-relaxed break-words">{idea.priorArt.summary}</p>
                  </div>

                  {idea.priorArt.similarPatents && idea.priorArt.similarPatents.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Similar Patents Found</p>
                      <div className="space-y-3">
                        {idea.priorArt.similarPatents.map((patent, idx) => (
                          <div key={idx} className="bg-background rounded-lg p-3 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="text-sm font-semibold">{patent.title}</h5>
                              {patent.number && (
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  {patent.number}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground italic">{patent.similarity}</p>
                            {patent.differentiators && patent.differentiators.length > 0 && (
                              <div>
                                <p className="text-xs font-semibold text-secondary mb-1">Key Differences:</p>
                                <ul className="space-y-1 pl-3">
                                  {patent.differentiators.map((diff, i) => (
                                    <li key={i} className="text-xs flex items-start gap-1">
                                      <span className="text-secondary mt-0.5">•</span>
                                      <span>{diff}</span>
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

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Patentability Assessment</p>
                    <p className="text-sm leading-relaxed font-medium break-words">{idea.priorArt.patentabilityAssessment}</p>
                  </div>

                  {idea.priorArt.recommendations && idea.priorArt.recommendations.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Recommendations</p>
                      <ol className="space-y-1 pl-4 list-decimal list-inside">
                        {idea.priorArt.recommendations.map((rec, idx) => (
                          <li key={idx} className="text-sm leading-relaxed">{rec}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              <h4 className="text-sm font-semibold uppercase tracking-wide">Prior Art Gaps</h4>
              <ul className="space-y-2 pl-4">
                {idea.priorArtGaps.map((gap, idx) => (
                  <li key={idx} className="text-sm leading-relaxed flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            </div>

            {idea.roi && (
              <div className="border-t pt-4 space-y-2">
                <h4 className="text-sm font-semibold uppercase tracking-wide">ROI Estimate</h4>
                <p className="text-sm font-medium text-secondary">{idea.roi}</p>
              </div>
            )}

            <div className="border-t pt-4 space-y-3">
              <h4 className="text-sm font-semibold uppercase tracking-wide">Risks</h4>
              <ul className="space-y-2 pl-4">
                {idea.risks.map((risk, idx) => (
                  <li key={idx} className="text-sm leading-relaxed flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t pt-4 space-y-3">
              <h4 className="text-sm font-semibold uppercase tracking-wide">Next Steps</h4>
              <ol className="space-y-2 pl-4 list-decimal list-inside">
                {idea.nextSteps.map((step, idx) => (
                  <li key={idx} className="text-sm leading-relaxed">{step}</li>
                ))}
              </ol>
            </div>
          </>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-3 pt-4 border-t">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setIsExpanded(!isExpanded)}
          data-testid={`button-expand-${idea.id}`}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="mr-2 h-4 w-4" />
              Show Less
            </>
          ) : (
            <>
              <ChevronDown className="mr-2 h-4 w-4" />
              Show Full Analysis
            </>
          )}
        </Button>
        
        {patentId && onGenerateUSPTO ? (
          <>
            <div className="grid grid-cols-4 gap-2 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDownloadPDF?.(idea)}
                data-testid={`button-download-${idea.id}`}
                title="View Full"
              >
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">View Full</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPriorArtSearch?.(idea)}
                data-testid={`button-prior-art-${idea.id}`}
                title="Prior Art"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">Prior Art</span>
              </Button>
              
              <Button
                variant="default"
                size="sm"
                className="bg-gradient-to-r from-purple-400 to-blue-400 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all duration-300 text-white hover:text-purple-400 border-2 border-transparent"
                onClick={() => onGenerateUSPTO(patentId, idea.id)}
                data-testid={`button-uspto-${idea.id}`}
                title="USPTO Docs"
              >
                <Gavel className="h-4 w-4" />
                <span className="hidden sm:inline ml-1">USPTO</span>
              </Button>
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="default"
                      size="sm"
                      className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
                      onClick={() => onDeepResearch?.(idea)}
                      data-testid={`button-deep-research-${idea.id}`}
                      title="AI Deep Research"
                    >
                      <Wand2 className="h-4 w-4" />
                      <span className="hidden sm:inline ml-1">AI Research</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>AI-powered deep research using Gemini</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => onDownloadPDF?.(idea)}
              data-testid={`button-report-${idea.id}`}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Report
            </Button>
          </>
        ) : (
          <Button
            variant="default"
            size="sm"
            className="w-full"
            onClick={() => onDownloadPDF?.(idea)}
            data-testid={`button-download-${idea.id}`}
          >
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
