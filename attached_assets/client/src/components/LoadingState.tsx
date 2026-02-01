import { useEffect, useState } from "react";
import { Loader2, Lightbulb, FileText, Shield, TrendingUp, Clock } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function LoadingState() {
  const [progress, setProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(30);
  
  const loadingSteps = [
    { icon: Lightbulb, label: "Analyzing industry landscape", delay: "delay-0" },
    { icon: FileText, label: "Generating patent claims", delay: "delay-100" },
    { icon: Shield, label: "Evaluating patentability", delay: "delay-200" },
    { icon: TrendingUp, label: "Calculating market value", delay: "delay-300" },
  ];

  useEffect(() => {
    const totalTime = 30000;
    const interval = 100;
    const increment = (interval / totalTime) * 100;
    
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + increment;
        if (next >= 95) {
          return 95;
        }
        return next;
      });
      
      setTimeRemaining((prev) => {
        const next = prev - (interval / 1000);
        if (next <= 1) {
          return 1;
        }
        return next;
      });
    }, interval);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-8" data-testid="container-loading">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <Loader2 className="h-16 w-16 text-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Lightbulb className="h-8 w-8 text-primary" />
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-2xl font-bold">AI Analyzing Your Problem</h3>
          <p className="text-muted-foreground">
            Generating comprehensive patent concepts with claims, scores, and market analysis...
          </p>
        </div>
        
        <div className="max-w-md mx-auto space-y-3 pt-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Estimated time remaining</span>
            </div>
            <span className="font-semibold text-primary" data-testid="text-time-remaining">
              ~{Math.ceil(timeRemaining)}s
            </span>
          </div>
          <Progress value={progress} className="h-2" data-testid="progress-generation" />
          <p className="text-xs text-muted-foreground text-center">
            {progress < 25 && "Analyzing industry patterns and prior art..."}
            {progress >= 25 && progress < 50 && "Generating innovative patent concepts..."}
            {progress >= 50 && progress < 75 && "Evaluating patentability and defensibility..."}
            {progress >= 75 && "Finalizing market analysis and scores..."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loadingSteps.map((step, idx) => (
          <Card 
            key={idx} 
            className={cn(
              "animate-pulse",
              step.delay
            )}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-md">
                  <step.icon className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {step.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-4">
        <p className="text-center text-sm text-muted-foreground font-medium">
          Generating patent ideas...
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((idx) => (
            <Card key={idx} className="animate-pulse">
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="h-6 w-24 bg-muted rounded"></div>
                  <div className="h-6 w-20 bg-muted rounded"></div>
                </div>
                <div className="h-7 w-3/4 bg-muted rounded"></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="h-4 w-full bg-muted rounded"></div>
                  <div className="h-4 w-5/6 bg-muted rounded"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full bg-muted rounded"></div>
                  <div className="h-4 w-4/5 bg-muted rounded"></div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="h-16 bg-muted rounded"></div>
                  <div className="h-16 bg-muted rounded"></div>
                  <div className="h-16 bg-muted rounded"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
