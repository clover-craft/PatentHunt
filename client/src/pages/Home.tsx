import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { type PatentGenerationRequest, type PatentIdea } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { PatentGeneratorForm } from "@/components/PatentGeneratorForm";
import { PatentResults } from "@/components/PatentResults";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Lightbulb, LayoutDashboard } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const [generatedIdeas, setGeneratedIdeas] = useState<PatentIdea[] | null>(null);
  const { toast } = useToast();

  const generateMutation = useMutation({
    mutationFn: async (data: PatentGenerationRequest) => {
      const result = await apiRequest<{ ideas: PatentIdea[] }>("POST", "/api/generate", data);
      return result;
    },
    onSuccess: (data) => {
      setGeneratedIdeas(data.ideas);
      toast({
        title: "Patents Generated!",
        description: `Successfully generated ${data.ideas.length} patent ideas.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate patent ideas. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDownloadPDF = async (idea: PatentIdea) => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      const margin = 20;
      let y = margin;
      const lineHeight = 7;
      const pageWidth = doc.internal.pageSize.getWidth();
      const maxWidth = pageWidth - (margin * 2);

      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(idea.title, margin, y);
      y += lineHeight * 2;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('PROBLEM:', margin, y);
      y += lineHeight;
      
      doc.setFont('helvetica', 'normal');
      const problemLines = doc.splitTextToSize(idea.problem, maxWidth);
      doc.text(problemLines, margin, y);
      y += (problemLines.length * lineHeight) + lineHeight;

      doc.setFont('helvetica', 'bold');
      doc.text('SOLUTION:', margin, y);
      y += lineHeight;
      
      doc.setFont('helvetica', 'normal');
      const solutionLines = doc.splitTextToSize(idea.solution, maxWidth);
      doc.text(solutionLines, margin, y);
      y += (solutionLines.length * lineHeight) + lineHeight;

      doc.setFont('helvetica', 'bold');
      doc.text('MARKET OPPORTUNITY:', margin, y);
      y += lineHeight;
      
      doc.setFont('helvetica', 'normal');
      const marketLines = doc.splitTextToSize(idea.marketOpportunity, maxWidth);
      doc.text(marketLines, margin, y);
      y += (marketLines.length * lineHeight) + lineHeight;

      if (y > 250) {
        doc.addPage();
        y = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('PATENT CLAIMS', margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(12);
      doc.text('Method Claim:', margin, y);
      y += lineHeight;
      
      doc.setFont('helvetica', 'normal');
      const methodLines = doc.splitTextToSize(idea.claims.method, maxWidth);
      doc.text(methodLines, margin, y);
      y += (methodLines.length * lineHeight) + lineHeight;

      doc.setFont('helvetica', 'bold');
      doc.text('Device Claim:', margin, y);
      y += lineHeight;
      
      doc.setFont('helvetica', 'normal');
      const deviceLines = doc.splitTextToSize(idea.claims.device, maxWidth);
      doc.text(deviceLines, margin, y);
      y += (deviceLines.length * lineHeight) + lineHeight;

      if (y > 250) {
        doc.addPage();
        y = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('SCORES', margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(12);
      doc.text(`Novelty: ${idea.scores.novelty}/10`, margin, y);
      y += lineHeight;
      doc.text(`Defensibility: ${idea.scores.defensibility}/10`, margin, y);
      y += lineHeight;
      doc.text(`Market Value: ${idea.scores.marketValue}`, margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(14);
      doc.text('PRIOR ART GAPS', margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      idea.priorArtGaps.forEach((gap, idx) => {
        if (y > 270) {
          doc.addPage();
          y = margin;
        }
        const gapLines = doc.splitTextToSize(`${idx + 1}. ${gap}`, maxWidth);
        doc.text(gapLines, margin, y);
        y += (gapLines.length * lineHeight) + 3;
      });

      y += lineHeight;

      if (y > 250) {
        doc.addPage();
        y = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('RISKS', margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      idea.risks.forEach((risk, idx) => {
        if (y > 270) {
          doc.addPage();
          y = margin;
        }
        const riskLines = doc.splitTextToSize(`${idx + 1}. ${risk}`, maxWidth);
        doc.text(riskLines, margin, y);
        y += (riskLines.length * lineHeight) + 3;
      });

      y += lineHeight;

      if (y > 250) {
        doc.addPage();
        y = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('NEXT STEPS', margin, y);
      y += lineHeight * 1.5;

      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      idea.nextSteps.forEach((step, idx) => {
        if (y > 270) {
          doc.addPage();
          y = margin;
        }
        const stepLines = doc.splitTextToSize(`${idx + 1}. ${step}`, maxWidth);
        doc.text(stepLines, margin, y);
        y += (stepLines.length * lineHeight) + 3;
      });

      const filename = `patent-${idea.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').substring(0, 50)}.pdf`;
      doc.save(filename);

      toast({
        title: "PDF Downloaded",
        description: "Patent idea has been exported to PDF successfully.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleReset = () => {
    setGeneratedIdeas(null);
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
                <h1 className="text-2xl font-bold" data-testid="text-app-title">Patent Idea Generator</h1>
                <p className="text-sm text-muted-foreground">AI-Powered IP Discovery Tool</p>
              </div>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-view-dashboard">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                View Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {generateMutation.isPending ? (
          <LoadingState />
        ) : generatedIdeas ? (
          <PatentResults
            ideas={generatedIdeas}
            onDownloadPDF={handleDownloadPDF}
            onReset={handleReset}
          />
        ) : (
          <div className="max-w-2xl mx-auto space-y-8">
            <EmptyState />
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">Generate Patent Ideas</CardTitle>
                <CardDescription className="text-base">
                  Fill in the details below to generate comprehensive patent concepts with AI
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PatentGeneratorForm
                  onSubmit={(data) => generateMutation.mutate(data)}
                  isLoading={generateMutation.isPending}
                />
              </CardContent>
            </Card>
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
