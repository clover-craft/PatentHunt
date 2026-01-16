import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { type PatentGenerationRequest, type PatentIdea } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { PatentGeneratorForm } from "@/components/PatentGeneratorForm";
import { PatentResults } from "@/components/PatentResults";
import { LoadingState } from "@/components/LoadingState";
import { CSVImport } from "@/components/CSVImport";
import { InventorProfileModal } from "@/components/InventorProfileModal";
import { USPTOFormatModal } from "@/components/USPTOFormatModal";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Lightbulb, Upload } from "lucide-react";

export default function Home() {
  const [generatedIdeas, setGeneratedIdeas] = useState<PatentIdea[] | null>(null);
  const [generatedPatentId, setGeneratedPatentId] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const generateMutation = useMutation({
    mutationFn: async (data: PatentGenerationRequest) => {
      const result = await apiRequest("POST", "/api/generate", data);
      return await result.json() as { ideas: PatentIdea[], patentId: string };
    },
    onSuccess: (data) => {
      setGeneratedIdeas(data.ideas);
      setGeneratedPatentId(data.patentId);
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

  const handleBatchImport = async (queries: PatentGenerationRequest[], contextNotes?: string) => {
    if (queries.length === 0) {
      toast({
        title: "No Queries",
        description: "Please import at least one patent query",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await apiRequest("POST", "/api/batch-jobs", {
        name: `Batch Import - ${new Date().toLocaleDateString()}`,
        totalJobs: queries.length,
        queries,
        contextNotes,
      });

      if (!response.ok) {
        throw new Error("Failed to create batch job");
      }

      toast({
        title: "Batch Job Created!",
        description: `Processing ${queries.length} patent ${queries.length === 1 ? 'query' : 'queries'}. Redirecting to dashboard...`,
      });

      setTimeout(() => {
        setLocation("/dashboard");
      }, 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create batch job. Please try again.",
        variant: "destructive",
      });
    }
  };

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
    setGeneratedPatentId(null);
  };

  const handleGenerateUSPTO = async (patentId: string, ideaId: string) => {
    setPendingUSPTOGeneration({ patentId, ideaId });
    setShowInventorProfileModal(true);
  };

  const handleInventorProfileComplete = async (profileId: string) => {
    if (!pendingUSPTOGeneration) return;
    
    setSelectedProfileId(profileId);
    setShowInventorProfileModal(false);
    setShowFormatModal(true);
  };
  
  const handleFormatModalClose = () => {
    setShowFormatModal(false);
    setSelectedProfileId(null);
    setPendingUSPTOGeneration(null);
  };

  return (
    <div className="min-h-screen patent-blueprint-bg">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 patent-texture">
        {generateMutation.isPending ? (
          <LoadingState />
        ) : generatedIdeas ? (
          <PatentResults
            ideas={generatedIdeas}
            patentId={generatedPatentId}
            onDownloadPDF={handleDownloadPDF}
            onReset={handleReset}
            onGenerateUSPTO={handleGenerateUSPTO}
          />
        ) : (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header with animated logo */}
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="p-4 rounded-xl bg-primary/20 dark:bg-primary/30 animate-glow-pulse">
                  <Lightbulb className="h-10 w-10 text-primary drop-shadow-[0_0_10px_rgba(124,58,237,0.5)]" />
                </div>
              </div>
              <div>
                <h2 className="text-2xl font-bold">AI Patent Discovery</h2>
                <p className="text-muted-foreground mt-1">
                  Generate comprehensive patent concepts with USPTO-compliant AI analysis
                </p>
              </div>
            </div>

            {/* Consolidated input section */}
            <Tabs defaultValue="single" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="single" data-testid="tab-single-query" className="transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105 bg-[#7c3bed]">
                  <Lightbulb className="h-4 w-4 mr-2" />
                  Single Query
                </TabsTrigger>
                <TabsTrigger value="batch" data-testid="tab-batch-import" className="transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105">
                  <Upload className="h-4 w-4 mr-2" />
                  Batch CSV Import
                </TabsTrigger>
              </TabsList>

              <TabsContent value="single" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xl">Generate Patent Ideas</CardTitle>
                    <CardDescription>
                      Describe your industry, domain, and problem to generate AI-powered patent concepts
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PatentGeneratorForm
                      onSubmit={(data) => generateMutation.mutate(data)}
                      isLoading={generateMutation.isPending}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="batch" className="mt-6">
                <CSVImport onQueriesImported={handleBatchImport} />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      <footer className="border-t mt-16 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-muted-foreground">
            PatentHunt.AI • Transforming industry problems into defensible patents • Powered by AI
          </p>
        </div>
      </footer>

      <InventorProfileModal
        open={showInventorProfileModal}
        onOpenChange={setShowInventorProfileModal}
        onComplete={handleInventorProfileComplete}
      />
      
      {pendingUSPTOGeneration && selectedProfileId && (
        <USPTOFormatModal
          isOpen={showFormatModal}
          onClose={handleFormatModalClose}
          patentId={pendingUSPTOGeneration.patentId}
          ideaId={pendingUSPTOGeneration.ideaId}
          profileId={selectedProfileId}
        />
      )}
    </div>
  );
}
