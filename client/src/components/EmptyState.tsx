import { Lightbulb, Sparkles, Shield, Award } from "lucide-react";

export function EmptyState() {
  return (
    <div className="text-center space-y-6 py-12 relative" data-testid="container-empty">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden opacity-50 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-secondary/5 rounded-full blur-3xl"></div>
      </div>

      {/* Main icon with glow effect */}
      <div className="flex justify-center relative z-10">
        <div className="relative group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/30 to-purple-600/30 blur-2xl rounded-xl animate-pulse group-hover:from-indigo-600/50 group-hover:to-purple-600/50 transition-all duration-300"></div>
          <div className="relative p-8 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl shadow-2xl backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-[0_0_40px_rgba(99,102,241,0.8)]">
            <Lightbulb className="h-16 w-16 text-white transition-transform duration-300 group-hover:scale-110" />
          </div>
        </div>
      </div>

      {/* Text content */}
      <div className="space-y-3 max-w-2xl mx-auto relative z-10">
        <h3 className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          Transform problems into IP with Human Experts
        </h3>
        <p className="text-muted-foreground leading-relaxed text-lg">
          Describe your industry problem, and our AI will generate 5 comprehensive patent concepts with detailed claims, patentability scores, and market analysis in 30 seconds.
        </p>
      </div>

      {/* Feature highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-8 relative z-10">
        <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm border border-border rounded-lg p-4">
          <Shield className="h-5 w-5 text-primary flex-shrink-0" />
          <span className="text-sm text-foreground font-medium">USPTO Compliance</span>
        </div>
        <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm border border-border rounded-lg p-4">
          <Award className="h-5 w-5 text-primary flex-shrink-0" />
          <span className="text-sm text-foreground font-medium">Expert Validation</span>
        </div>
        <div className="flex items-center gap-3 bg-card/50 backdrop-blur-sm border border-border rounded-lg p-4">
          <Sparkles className="h-5 w-5 text-primary flex-shrink-0" />
          <span className="text-sm text-foreground font-medium">AI-Powered Analysis</span>
        </div>
      </div>
    </div>
  );
}
