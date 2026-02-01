import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Wand2, Loader2, Sparkles, BookOpen, Lightbulb, TrendingUp, AlertTriangle, CheckCircle2, ExternalLink, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { PatentIdea } from "@shared/schema";

interface DeepResearchResult {
  summary: string;
  keyInsights: string[];
  technicalAnalysis: string;
  marketOpportunities: string[];
  competitorLandscape: string;
  patentabilityStrength: string;
  recommendations: string[];
  relatedResearch: Array<{
    title: string;
    relevance: string;
  }>;
  riskFactors: string[];
}

interface DeepResearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: PatentIdea | null;
}

export function DeepResearchModal({ open, onOpenChange, idea }: DeepResearchModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<DeepResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && idea && !result && !isLoading) {
      performDeepResearch();
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [open, idea]);

  const performDeepResearch = async () => {
    if (!idea) return;
    
    setIsLoading(true);
    setError(null);
    setStreamingText("");
    setResult(null);
    
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/deep-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: idea.title,
          problem: idea.problem,
          solution: idea.solution,
          marketOpportunity: idea.marketOpportunity,
          claims: idea.claims,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to perform deep research");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;
          
          // Process complete lines from buffer
          const lines = buffer.split("\n");
          // Keep the last incomplete line in the buffer
          buffer = lines.pop() || "";
          
          for (const line of lines) {
            const trimmedLine = line.trim();
            if (trimmedLine.startsWith("data: ")) {
              try {
                const jsonStr = trimmedLine.slice(6);
                if (jsonStr) {
                  const data = JSON.parse(jsonStr);
                  if (data.content) {
                    fullText += data.content;
                    setStreamingText(fullText);
                  }
                  if (data.done && data.result) {
                    setResult(data.result);
                  }
                  if (data.error) {
                    throw new Error(data.error);
                  }
                }
              } catch (e) {
                // Skip parsing errors from incomplete JSON
              }
            }
          }
        }
        
        // Process any remaining data in buffer after stream ends
        if (buffer.trim().startsWith("data: ")) {
          try {
            const jsonStr = buffer.trim().slice(6);
            if (jsonStr) {
              const data = JSON.parse(jsonStr);
              if (data.done && data.result) {
                setResult(data.result);
              }
            }
          } catch (e) {
            // Ignore final parse errors
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      const errorMessage = err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      toast({
        title: "Research Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!result) return;
    
    const text = `
# Deep Research Report: ${idea?.title}

## Summary
${result.summary}

## Key Insights
${result.keyInsights.map(i => `- ${i}`).join('\n')}

## Technical Analysis
${result.technicalAnalysis}

## Market Opportunities
${result.marketOpportunities.map(o => `- ${o}`).join('\n')}

## Competitor Landscape
${result.competitorLandscape}

## Patentability Strength
${result.patentabilityStrength}

## Recommendations
${result.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}

## Risk Factors
${result.riskFactors.map(r => `- ${r}`).join('\n')}
    `.trim();
    
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setResult(null);
    setStreamingText("");
    setError(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="p-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500">
              <Wand2 className="h-5 w-5 text-white" />
            </div>
            AI Deep Research
          </DialogTitle>
          <DialogDescription>
            {idea?.title || "Patent Idea Analysis"}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          {isLoading && !result && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full blur-xl opacity-30 animate-pulse" />
                <div className="relative p-4 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full">
                  <Loader2 className="h-8 w-8 text-white animate-spin" />
                </div>
              </div>
              <p className="text-lg font-medium">Conducting Deep Research...</p>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                Analyzing patent landscape, market opportunities, and technical feasibility using Gemini AI
              </p>
              {streamingText && (
                <Card className="w-full mt-4">
                  <CardContent className="p-4">
                    <p className="text-sm whitespace-pre-wrap">{streamingText.substring(0, 500)}...</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <AlertTriangle className="h-12 w-12 text-destructive" />
              <p className="text-lg font-medium text-destructive">Research Failed</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button onClick={performDeepResearch}>Try Again</Button>
            </div>
          )}

          {result && (
            <div className="space-y-6 pb-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Executive Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{result.summary}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Lightbulb className="h-4 w-4 text-yellow-500" />
                    Key Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.keyInsights.map((insight, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BookOpen className="h-4 w-4 text-blue-500" />
                    Technical Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{result.technicalAnalysis}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    Market Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.marketOpportunities.map((opp, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Badge variant="secondary" className="shrink-0">{i + 1}</Badge>
                        <span>{opp}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Competitor Landscape</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{result.competitorLandscape}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Patentability Assessment</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{result.patentabilityStrength}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2 list-decimal list-inside">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="text-sm">{rec}</li>
                    ))}
                  </ol>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    Risk Factors
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.riskFactors.map((risk, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <AlertTriangle className="h-4 w-4 text-orange-500 mt-0.5 shrink-0" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {result.relatedResearch && result.relatedResearch.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ExternalLink className="h-4 w-4 text-purple-500" />
                      Related Research Areas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {result.relatedResearch.map((research, i) => (
                        <li key={i} className="text-sm">
                          <p className="font-medium">{research.title}</p>
                          <p className="text-muted-foreground">{research.relevance}</p>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </ScrollArea>

        {result && (
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={copyToClipboard} data-testid="button-copy-research">
              {copied ? (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Report
                </>
              )}
            </Button>
            <Button onClick={handleClose} data-testid="button-close-research">
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
