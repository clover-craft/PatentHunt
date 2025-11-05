import { Lightbulb, Sparkles } from "lucide-react";

export function EmptyState() {
  return (
    <div className="text-center space-y-4 py-12" data-testid="container-empty">
      <div className="flex justify-center">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse"></div>
          <div className="relative bg-primary/10 p-6 rounded-full animate-pulse">
            <Lightbulb className="h-12 w-12 text-primary animate-pulse" fill="currentColor" />
          </div>
        </div>
      </div>
      <div className="space-y-2 max-w-md mx-auto">
        <h3 className="text-2xl font-bold">Transform problems into IP with Human Experts</h3>
        <p className="text-muted-foreground leading-relaxed">
          Describe your industry problem, and our AI will generate 5 comprehensive patent concepts with detailed claims, patentability scores, and market analysis in 30 seconds.
        </p>
      </div>
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4" />
        <span>Powered by advanced AI technology</span>
      </div>
    </div>
  );
}
