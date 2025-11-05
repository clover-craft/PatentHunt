import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { type PatentGenerationRequest, type PatentIdea, type SavedPatent } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { PatentGeneratorForm } from "@/components/PatentGeneratorForm";
import { PatentResults } from "@/components/PatentResults";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { AppHeader } from "@/components/AppHeader";
import { CSVImport } from "@/components/CSVImport";
import { InventorProfileModal } from "@/components/InventorProfileModal";
import { USPTOFormatModal } from "@/components/USPTOFormatModal";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { Home as HomeIcon, FileText, Lightbulb, Eye, Award, Shield } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

export default function Home() {
  const [generatedIdeas, setGeneratedIdeas] = useState<PatentIdea[] | null>(null);
  const [generatedPatentId, setGeneratedPatentId] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("generate");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  
  // Fetch all patents (admin sees all, users see their own)
  const { data: allPatents, isLoading: patentsLoading } = useQuery<SavedPatent[]>({
    queryKey: ["/api/patents"],
    enabled: activeTab === "ideas", // Only fetch when viewing the ideas tab
  });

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

  const handleBatchImport = async (queries: PatentGenerationRequest[]) => {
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
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      {/* Breadcrumbs */}
      <div className="border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <Breadcrumb data-testid="text-breadcrumb">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">
                    <HomeIcon className="h-4 w-4" />
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium">Generate Patent</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="generate" data-testid="tab-generate-patent" className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              Generate Patent
            </TabsTrigger>
            <TabsTrigger value="ideas" data-testid="tab-all-patent-ideas" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              {isAdmin ? "All Patent Ideas" : "My Patent Ideas"}
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Generate Patent */}
          <TabsContent value="generate">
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
              <div className="max-w-4xl mx-auto space-y-8">
                <EmptyState />
                <Tabs defaultValue="single" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 transition-shadow duration-300 hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] dark:hover:shadow-[0_0_20px_rgba(139,92,246,0.4)]">
                    <TabsTrigger value="single" data-testid="tab-single-query">
                      Single Query
                    </TabsTrigger>
                    <TabsTrigger value="batch" data-testid="tab-batch-import">
                      Batch CSV Import
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="single" className="mt-6">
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
                  </TabsContent>

                  <TabsContent value="batch" className="mt-6">
                    <CSVImport onQueriesImported={handleBatchImport} />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </TabsContent>

          {/* Tab 2: All Patent Ideas */}
          <TabsContent value="ideas">
            {patentsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center space-y-3">
                  <Lightbulb className="h-12 w-12 text-primary mx-auto animate-pulse" />
                  <p className="text-muted-foreground">Loading patent ideas...</p>
                </div>
              </div>
            ) : !allPatents || allPatents.length === 0 ? (
              <Card className="max-w-2xl mx-auto">
                <CardContent className="pt-12 pb-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Patent Ideas Yet</h3>
                  <p className="text-muted-foreground mb-6">
                    {isAdmin 
                      ? "No users have generated any patent ideas yet." 
                      : "Start generating patent ideas using the Generate Patent tab."}
                  </p>
                  <Button onClick={() => setActiveTab("generate")} data-testid="button-go-to-generate">
                    <Lightbulb className="h-4 w-4 mr-2" />
                    Generate Patent Ideas
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-bold">
                      {isAdmin ? "All Patent Ideas" : "My Patent Ideas"}
                    </h2>
                    {isAdmin && (
                      <Badge variant="secondary" className="flex items-center gap-1">
                        <Shield className="h-3 w-3" />
                        Admin View
                      </Badge>
                    )}
                  </div>
                  <Badge variant="outline" className="text-base px-3 py-1">
                    {allPatents.length} {allPatents.length === 1 ? "Patent" : "Patents"}
                  </Badge>
                </div>

                {/* Patents List */}
                <div className="grid gap-4">
                  {allPatents.map((patent) => (
                    <Card key={patent.id} className="hover-elevate active-elevate-2 transition-all">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <CardTitle className="text-xl">{patent.request.industry}</CardTitle>
                              {patent.request.subdomain && (
                                <Badge variant="secondary">{patent.request.subdomain}</Badge>
                              )}
                            </div>
                            <CardDescription className="text-base line-clamp-2">
                              {patent.request.problem}
                            </CardDescription>
                          </div>
                          <div className="text-right flex flex-col items-end gap-2">
                            <Badge variant="outline" className="flex items-center gap-1">
                              <Award className="h-3 w-3" />
                              {patent.ideas.length} {patent.ideas.length === 1 ? "Idea" : "Ideas"}
                            </Badge>
                            {isAdmin && patent.userId && (
                              <Badge variant="secondary" className="text-xs">
                                User: {patent.userId.substring(0, 8)}...
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <Button
                            asChild
                            variant="default"
                            size="sm"
                            data-testid={`button-view-patent-${patent.id}`}
                          >
                            <Link href={`/patents/${patent.id}`}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t mt-16">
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
