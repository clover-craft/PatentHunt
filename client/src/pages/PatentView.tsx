import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { type SavedPatent } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lightbulb, Calendar, TrendingUp, FileText, Loader2, Home, Shield, DollarSign, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function PatentView() {
  const [matchShared, paramsShared] = useRoute("/patents/shared/:shareToken");
  const [matchDirect, paramsDirect] = useRoute("/patents/:id");
  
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold" data-testid="text-patent-view-title">Shared Patent Ideas</h1>
                <p className="text-sm text-muted-foreground">
                  Generated {format(new Date(patent.generatedAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline" data-testid="button-go-home">
                <Home className="mr-2 h-4 w-4" />
                Create Your Own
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
                        <Badge className={getScoreBadgeColor(idea.scores.novelty)}>
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Novelty: {idea.scores.novelty}/10
                        </Badge>
                        <Badge className={getScoreBadgeColor(idea.scores.defensibility)}>
                          <Shield className="mr-1 h-3 w-3" />
                          Defensibility: {idea.scores.defensibility}/10
                        </Badge>
                        <Badge className={getScoreBadgeColor(idea.scores.marketValue)}>
                          <DollarSign className="mr-1 h-3 w-3" />
                          Market: {idea.scores.marketValue}/10
                        </Badge>
                      </div>
                    </div>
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
                      <h3 className="text-sm font-semibold text-foreground mb-1">ROI Estimate</h3>
                      <p className="text-sm text-muted-foreground">{idea.roi}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
