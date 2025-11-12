import { type PatentIdea } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  Clock
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface PatentCardProps {
  idea: PatentIdea;
  index: number;
  patentId?: string;
  onDownloadPDF?: (idea: PatentIdea) => void;
  onGenerateUSPTO?: (patentId: string, ideaId: string) => void;
  assignedToExpert?: string | null;
  assignedExpertName?: string | null;
  assignedAt?: string | null;
  estimatedCompletionDate?: string | null;
  isAdmin?: boolean;
}

export function PatentCard({ idea, index, patentId, onDownloadPDF, onGenerateUSPTO, assignedToExpert, assignedExpertName, assignedAt, estimatedCompletionDate, isAdmin }: PatentCardProps) {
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
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs font-semibold px-2 py-1">
              IDEA #{index + 1}
            </Badge>
            <Badge className={cn("text-xs font-semibold px-2 py-1 flex items-center gap-1", getNoveltyColor(idea.scores.novelty))}>
              {getNoveltyIcon(idea.scores.novelty)}
              {idea.scores.novelty >= 7 ? "Novel" : idea.scores.novelty >= 5 ? "Review" : "Pivot"}
            </Badge>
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
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium">Novelty</p>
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
          <div className="grid grid-cols-2 gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDownloadPDF?.(idea)}
              data-testid={`button-download-${idea.id}`}
            >
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
            
            <Button
              variant="default"
              size="sm"
              className="bg-gradient-to-r from-purple-400 to-blue-400 hover:from-transparent hover:to-transparent hover:bg-transparent hover:border-2 hover:border-purple-400 hover:shadow-[0_0_15px_rgba(168,85,247,0.5)] transition-all duration-300 text-white hover:text-purple-400 border-2 border-transparent"
              onClick={() => onGenerateUSPTO(patentId, idea.id)}
              data-testid={`button-uspto-${idea.id}`}
            >
              <Gavel className="mr-2 h-4 w-4" />
              USPTO Docs
            </Button>
          </div>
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
