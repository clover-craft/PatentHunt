import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, Building2, TrendingUp, AlertTriangle, CheckCircle, Info, ChevronDown, ChevronUp } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ArtUnitPrediction {
  predictedArtUnit: string;
  confidence: number;
  technologyCenter: string;
  technologyCenterName: string;
  historicalStats: {
    allowanceRate: number;
    avgProsecutionRounds: number;
    avgTimeToFirstAction: number;
    common101Rejections: boolean;
    commonObviousnessRejections: boolean;
  };
  alternativeUnits: {
    artUnit: string;
    technologyCenter: string;
    allowanceRate: number;
    keywordSuggestions: string[];
  }[];
  recommendation: string;
  keyFactors: string[];
}

interface ArtUnitPredictorProps {
  title: string;
  abstract: string;
  claims: string[];
  ipcCodes?: string[];
  onPredictionComplete?: (prediction: ArtUnitPrediction) => void;
}

export function ArtUnitPredictor({
  title,
  abstract,
  claims,
  ipcCodes = [],
  onPredictionComplete,
}: ArtUnitPredictorProps) {
  const [prediction, setPrediction] = useState<ArtUnitPrediction | null>(null);
  const [showAlternatives, setShowAlternatives] = useState(false);

  const predictMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest<ArtUnitPrediction>("POST", "/api/analytics/predict-art-unit", {
        title,
        abstract,
        claims,
        ipcCodes,
      });
      return response;
    },
    onSuccess: (data) => {
      setPrediction(data);
      onPredictionComplete?.(data);
    },
  });

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return "text-green-600 dark:text-green-400";
    if (confidence >= 60) return "text-blue-600 dark:text-blue-400";
    if (confidence >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-orange-600 dark:text-orange-400";
  };

  const getAllowanceColor = (rate: number) => {
    if (rate >= 70) return "bg-green-500";
    if (rate >= 55) return "bg-blue-500";
    return "bg-yellow-500";
  };

  if (!prediction) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Art Unit Predictor
          </CardTitle>
          <CardDescription>
            Predict which USPTO art unit will examine your patent application based on technology classification.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 py-8">
          <p className="text-sm text-muted-foreground text-center max-w-md">
            Analyze your patent content to predict the examining art unit and get historical allowance rate data.
          </p>
          <Button
            onClick={() => predictMutation.mutate()}
            disabled={predictMutation.isPending || !title || !abstract}
          >
            {predictMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Building2 className="mr-2 h-4 w-4" />
                Predict Art Unit
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Art Unit Prediction
          </div>
          <Badge variant="outline" className={cn("text-lg font-bold", getConfidenceColor(prediction.confidence))}>
            {prediction.confidence}% Confidence
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Primary Prediction */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Predicted Art Unit</p>
              <p className="text-3xl font-bold">{prediction.predictedArtUnit}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Technology Center</p>
              <p className="text-lg font-semibold">{prediction.technologyCenter}</p>
              <p className="text-xs text-muted-foreground">{prediction.technologyCenterName}</p>
            </div>
          </div>
        </div>

        {/* Historical Stats */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold uppercase tracking-wide">Historical Statistics</h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 cursor-help">
                      Allowance Rate
                      <Info className="h-3 w-3" />
                    </p>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Percentage of applications that receive a patent in this art unit</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <div className="flex items-center gap-2">
                <Progress
                  value={prediction.historicalStats.allowanceRate}
                  className={cn("h-2", getAllowanceColor(prediction.historicalStats.allowanceRate))}
                />
                <span className="text-sm font-bold">{prediction.historicalStats.allowanceRate}%</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Avg Prosecution Rounds</p>
              <p className="text-xl font-bold">{prediction.historicalStats.avgProsecutionRounds.toFixed(1)}</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Avg First Action (days)</p>
              <p className="text-xl font-bold">{prediction.historicalStats.avgTimeToFirstAction}</p>
            </div>
          </div>

          {/* Rejection Warnings */}
          <div className="flex flex-wrap gap-2 mt-2">
            {prediction.historicalStats.common101Rejections && (
              <Badge variant="outline" className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-700">
                <AlertTriangle className="h-3 w-3 mr-1 text-yellow-600" />
                Common 101 Rejections
              </Badge>
            )}
            {prediction.historicalStats.commonObviousnessRejections && (
              <Badge variant="outline" className="bg-orange-50 dark:bg-orange-900/20 border-orange-300 dark:border-orange-700">
                <AlertTriangle className="h-3 w-3 mr-1 text-orange-600" />
                Common 103 Rejections
              </Badge>
            )}
          </div>
        </div>

        {/* Key Factors */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold uppercase tracking-wide">Key Factors</h4>
          <ul className="space-y-1">
            {prediction.keyFactors.map((factor, idx) => (
              <li key={idx} className="text-sm flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Recommendation */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            Prosecution Strategy
          </h4>
          <p className="text-sm">{prediction.recommendation}</p>
        </div>

        {/* Alternative Units */}
        {prediction.alternativeUnits.length > 0 && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAlternatives(!showAlternatives)}
              className="w-full"
            >
              {showAlternatives ? (
                <>
                  <ChevronUp className="mr-2 h-4 w-4" />
                  Hide Alternative Art Units
                </>
              ) : (
                <>
                  <ChevronDown className="mr-2 h-4 w-4" />
                  Show Alternative Art Units ({prediction.alternativeUnits.length})
                </>
              )}
            </Button>

            {showAlternatives && (
              <div className="space-y-3 pt-2">
                {prediction.alternativeUnits.map((alt, idx) => (
                  <div key={idx} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-semibold">{alt.artUnit}</span>
                        <span className="text-sm text-muted-foreground ml-2">({alt.technologyCenter})</span>
                      </div>
                      <Badge variant="secondary">{alt.allowanceRate}% allowance</Badge>
                    </div>
                    {alt.keywordSuggestions.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">To route here:</p>
                        <div className="flex flex-wrap gap-1">
                          {alt.keywordSuggestions.map((sug, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {sug}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setPrediction(null);
            predictMutation.reset();
          }}
        >
          Reset & Re-analyze
        </Button>
      </CardFooter>
    </Card>
  );
}

export default ArtUnitPredictor;
