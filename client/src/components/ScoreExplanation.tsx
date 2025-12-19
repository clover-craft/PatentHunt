import { type CPPSScore, type CPPSInputData } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  Info,
  Lightbulb,
  Shield,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileCheck,
  Scale,
  Building,
  Zap,
  GraduationCap,
} from "lucide-react";

interface ScoreExplanationProps {
  cppsScores: CPPSScore;
  cppsInputData?: CPPSInputData;
  industry?: string;
  compact?: boolean;
}

// Get color based on score
function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-600 dark:text-green-400";
  if (score >= 65) return "text-blue-600 dark:text-blue-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  if (score >= 35) return "text-orange-600 dark:text-orange-400";
  return "text-red-600 dark:text-red-400";
}

function getScoreBgColor(score: number): string {
  if (score >= 80) return "bg-green-500";
  if (score >= 65) return "bg-blue-500";
  if (score >= 50) return "bg-amber-500";
  if (score >= 35) return "bg-orange-500";
  return "bg-red-500";
}

function getRecommendationInfo(recommendation: string): {
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
} {
  switch (recommendation) {
    case "FILE_IMMEDIATELY":
      return {
        label: "File Immediately",
        description: "Strong patent with high commercial potential. Prioritize filing to secure first-mover advantage.",
        icon: <Zap className="h-4 w-4" />,
        color: "bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/30",
      };
    case "RECOMMENDED":
      return {
        label: "Recommended",
        description: "Good patent opportunity with solid fundamentals. Proceed with standard filing process.",
        icon: <CheckCircle2 className="h-4 w-4" />,
        color: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",
      };
    case "REVISE_FIRST":
      return {
        label: "Revise First",
        description: "Potential exists but needs improvement. Consider strengthening claims or addressing prior art.",
        icon: <AlertTriangle className="h-4 w-4" />,
        color: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
      };
    case "NOT_RECOMMENDED":
      return {
        label: "Not Recommended",
        description: "Weak patent potential. May not justify filing costs or face rejection risk.",
        icon: <XCircle className="h-4 w-4" />,
        color: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30",
      };
    case "ABANDON":
      return {
        label: "Abandon",
        description: "Low viability. Redirect resources to higher potential opportunities.",
        icon: <XCircle className="h-4 w-4" />,
        color: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
      };
    default:
      return {
        label: recommendation,
        description: "Score assessment pending.",
        icon: <Info className="h-4 w-4" />,
        color: "bg-muted text-muted-foreground",
      };
  }
}

function formatRegulatoryPathway(pathway?: string): string {
  if (!pathway) return "None";
  const pathwayMap: Record<string, string> = {
    none: "No regulatory approval needed",
    fcc: "FCC Approval Required",
    epa: "EPA Compliance Required",
    "fda-510k": "FDA 510(k) Pathway",
    "fda-denovo": "FDA De Novo Pathway",
    "fda-pma": "FDA PMA (Premarket Approval)",
    itar: "ITAR Export Controls",
  };
  return pathwayMap[pathway] || pathway;
}

function formatCompetitiveDensity(density?: string): string {
  if (!density) return "Unknown";
  const densityMap: Record<string, string> = {
    low: "Low (Blue Ocean)",
    moderate: "Moderate Competition",
    high: "High (Crowded Market)",
    saturated: "Saturated (Red Ocean)",
  };
  return densityMap[density] || density;
}

export function ScoreExplanation({
  cppsScores,
  cppsInputData,
  industry,
  compact = false,
}: ScoreExplanationProps) {
  const recommendationInfo = getRecommendationInfo(cppsScores.recommendation);

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              id="score-explanation-tooltip-trigger"
            >
              <Info className="h-3.5 w-3.5" />
              <span>How is this calculated?</span>
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="w-80 p-0" id="score-explanation-tooltip">
            <div className="p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">CPPS Formula</span>
                <span className={cn("font-bold", getScoreColor(cppsScores.cppsScore))}>
                  {cppsScores.cppsScore.toFixed(0)}/100
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                CPPS = (Novelty + Legal + Market + Financial) x Industry Weights x TRL Multiplier x (1 - Regulatory Load)
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <Lightbulb className="h-3 w-3 text-purple-500" />
                  <span>Novelty: {cppsScores.noveltyScore.toFixed(0)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Shield className="h-3 w-3 text-blue-500" />
                  <span>Legal: {cppsScores.legalScore.toFixed(0)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="h-3 w-3 text-green-500" />
                  <span>Market: {cppsScores.marketScore.toFixed(0)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <DollarSign className="h-3 w-3 text-amber-500" />
                  <span>Financial: {cppsScores.financialScore.toFixed(0)}</span>
                </div>
              </div>
              <div className="pt-2 border-t text-xs space-y-1">
                <div className="flex justify-between">
                  <span>TRL Multiplier:</span>
                  <span>{cppsScores.trlMultiplier.toFixed(2)}x</span>
                </div>
                <div className="flex justify-between">
                  <span>Regulatory Load:</span>
                  <span>{(cppsScores.regulatoryLoad * 100).toFixed(0)}%</span>
                </div>
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          id="score-explanation-modal-trigger"
        >
          <Info className="h-3.5 w-3.5" />
          <span>View Score Details</span>
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" id="score-explanation-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className={cn("text-3xl font-bold", getScoreColor(cppsScores.cppsScore))}>
              {cppsScores.cppsScore.toFixed(0)}
            </div>
            <div>
              <span className="text-xl">CPPS Score</span>
              <p className="text-sm font-normal text-muted-foreground">
                Comprehensive Patent Potential Score
              </p>
            </div>
          </DialogTitle>
          <DialogDescription>
            Detailed breakdown of how this patent idea was scored across all dimensions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Recommendation Banner */}
          <div className={cn("flex items-start gap-3 p-4 rounded-lg border", recommendationInfo.color)}>
            {recommendationInfo.icon}
            <div>
              <h4 className="font-semibold">{recommendationInfo.label}</h4>
              <p className="text-sm opacity-90">{recommendationInfo.description}</p>
            </div>
          </div>

          {/* Sub-scores Grid */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lightbulb className="h-4 w-4 text-purple-500" />
                  Novelty Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={cn("text-2xl font-bold", getScoreColor(cppsScores.noveltyScore))}>
                      {cppsScores.noveltyScore.toFixed(0)}
                    </span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                  <Progress value={cppsScores.noveltyScore} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Measures uniqueness vs. prior art. U-curve penalty applies for scores that are too high (speculative) or too low (crowded).
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-4 w-4 text-blue-500" />
                  Legal Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={cn("text-2xl font-bold", getScoreColor(cppsScores.legalScore))}>
                      {cppsScores.legalScore.toFixed(0)}
                    </span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                  <Progress value={cppsScores.legalScore} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Defensibility and claim strength. Based on technical complexity, design-around difficulty, and patent prosecution success likelihood.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  Market Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={cn("text-2xl font-bold", getScoreColor(cppsScores.marketScore))}>
                      {cppsScores.marketScore.toFixed(0)}
                    </span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                  <Progress value={cppsScores.marketScore} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Commercial potential based on TAM size, competitive density, timing, and industry growth trajectory.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <DollarSign className="h-4 w-4 text-amber-500" />
                  Financial Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={cn("text-2xl font-bold", getScoreColor(cppsScores.financialScore))}>
                      {cppsScores.financialScore.toFixed(0)}
                    </span>
                    <span className="text-sm text-muted-foreground">/100</span>
                  </div>
                  <Progress value={cppsScores.financialScore} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    ROI potential considering filing costs, maintenance fees, enforcement costs, and expected licensing revenue.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Modifiers Section */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Scale className="h-4 w-4" />
                Score Modifiers
              </CardTitle>
              <CardDescription>
                Factors that adjust the raw score based on context
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">TRL Multiplier</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{cppsScores.trlMultiplier.toFixed(2)}x</span>
                    {cppsInputData?.trlLevel && (
                      <Badge variant="secondary">TRL {cppsInputData.trlLevel}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {cppsScores.trlMultiplier >= 0.9
                      ? "High readiness level boosts score"
                      : cppsScores.trlMultiplier >= 0.6
                        ? "Moderate readiness applies standard multiplier"
                        : "Early-stage technology reduces score"}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Regulatory Load</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold">{(cppsScores.regulatoryLoad * 100).toFixed(0)}%</span>
                    {cppsInputData?.regulatoryPathway && (
                      <Badge variant="secondary">{cppsInputData.regulatoryPathway.toUpperCase()}</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatRegulatoryPathway(cppsInputData?.regulatoryPathway)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Input Data Section */}
          {cppsInputData && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Assessment Inputs
                </CardTitle>
                <CardDescription>
                  Data used to calculate this score
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  {cppsInputData.priorArtSimilarity !== undefined && (
                    <div>
                      <span className="text-muted-foreground">Prior Art Similarity</span>
                      <p className="font-medium">{cppsInputData.priorArtSimilarity}%</p>
                    </div>
                  )}
                  {cppsInputData.competitiveDensity && (
                    <div>
                      <span className="text-muted-foreground">Competitive Density</span>
                      <p className="font-medium">{formatCompetitiveDensity(cppsInputData.competitiveDensity)}</p>
                    </div>
                  )}
                  {cppsInputData.tamTier && (
                    <div>
                      <span className="text-muted-foreground">TAM Tier</span>
                      <p className="font-medium">{cppsInputData.tamTier.replace(/-/g, " ").toUpperCase()}</p>
                    </div>
                  )}
                  {industry && (
                    <div>
                      <span className="text-muted-foreground">Industry</span>
                      <p className="font-medium">{industry}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Filing Cost Estimate */}
          {cppsScores.estimatedFilingCost && (
            <Card className="bg-muted/50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Estimated USPTO Filing Cost</span>
                  </div>
                  <span className="text-lg font-bold">
                    ${cppsScores.estimatedFilingCost.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Based on 2025 USPTO fee schedule. Includes application, search, examination, and issue fees.
                  Does not include attorney fees or international filing costs.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Formula Reference */}
          <div className="text-xs text-muted-foreground p-3 bg-muted/30 rounded-lg">
            <p className="font-medium mb-1">CPPS Master Formula:</p>
            <code className="text-[10px] block">
              CPPS = [(w_N × N) + (w_L × L) + (w_M × M) + (w_F × F)] × (1 - R_load) × TRL_multiplier
            </code>
            <p className="mt-2">
              Where w_N, w_L, w_M, w_F are industry-specific weights that sum to 1.0.
              Scoring version: {cppsScores.scoringVersion}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ScoreExplanation;
