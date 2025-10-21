import { useQuery } from "@tanstack/react-query";
import { type SavedPatent } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Lightbulb, Calendar, TrendingUp, FileText, Loader2 } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: patents, isLoading, error } = useQuery<SavedPatent[]>({
    queryKey: ["/api/patents"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Patent Dashboard</h1>
                <p className="text-sm text-muted-foreground">Your Saved Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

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

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary rounded-lg">
                <Lightbulb className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Patent Dashboard</h1>
                <p className="text-sm text-muted-foreground">Your Saved Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-destructive" data-testid="container-error-dashboard">
            <CardHeader>
              <CardTitle className="text-destructive">Error Loading Patents</CardTitle>
              <CardDescription>Failed to load your saved patents. Please try again.</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/">
                <Button>
                  <Lightbulb className="mr-2 h-4 w-4" />
                  Generate New Patents
                </Button>
              </Link>
            </CardContent>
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
                <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Patent Dashboard</h1>
                <p className="text-sm text-muted-foreground">Your Saved Patent Ideas</p>
              </div>
            </div>
            <Link href="/">
              <Button data-testid="button-new-patent">
                <Lightbulb className="mr-2 h-4 w-4" />
                Generate New
              </Button>
            </Link>
          </div>
        </div>
      </header>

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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg border">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-medium">Total Patent Ideas</p>
                <p className="text-3xl font-bold" data-testid="text-total-ideas">
                  {totalIdeas}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-medium">Total Market Potential</p>
                <p className="text-3xl font-bold text-accent" data-testid="text-total-market-value">
                  ${totalMarketValue}M+
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground font-medium">Avg. Novelty Score</p>
                <p className="text-3xl font-bold text-secondary" data-testid="text-avg-novelty-score">
                  {avgNovelty}/10
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-bold">Saved Patent Portfolios</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {patents.map((patent) => (
                  <Card key={patent.id} className="hover-elevate transition-all" data-testid={`card-patent-${patent.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-1">
                          <CardTitle className="text-xl">{patent.request.industry}</CardTitle>
                          <CardDescription className="text-base">
                            {patent.request.subdomain}
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className="shrink-0">
                          {patent.ideas.length} {patent.ideas.length === 1 ? 'idea' : 'ideas'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-start gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                          <span className="text-muted-foreground">
                            {new Date(patent.generatedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className="flex items-start gap-2 text-sm">
                          <TrendingUp className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                          <span className="font-medium">
                            ${patent.ideas.reduce((sum, idea) => {
                              const value = parseInt(idea.scores.marketValue.replace(/[^0-9]/g, ''));
                              return sum + (isNaN(value) ? 0 : value);
                            }, 0)}M market potential
                          </span>
                        </div>
                      </div>

                      <div className="border-t pt-3 space-y-2">
                        <p className="text-sm font-semibold">Problem</p>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                          {patent.request.problem}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {patent.ideas.slice(0, 3).map((idea, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            Idea {idx + 1}: {idea.scores.novelty}/10
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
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
