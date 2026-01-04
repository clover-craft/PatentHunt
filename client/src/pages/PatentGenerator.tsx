import { useState, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { type PatentGenerationRequest, type PatentIdea, type SavedPatent } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { PatentGeneratorForm } from "@/components/PatentGeneratorForm";
import { PatentResults } from "@/components/PatentResults";
import { LoadingState } from "@/components/LoadingState";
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
import { Home as HomeIcon, FileText, Lightbulb, Eye, Award, Shield, DollarSign, TrendingUp, Layers, ArrowUpDown, Sparkles, Upload } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Home() {
  const [generatedIdeas, setGeneratedIdeas] = useState<PatentIdea[] | null>(null);
  const [generatedPatentId, setGeneratedPatentId] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("generate");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="generate" data-testid="tab-generate-patent" className="flex items-center gap-2 transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105">
              <Lightbulb className="h-4 w-4" />
              Generate Patent
            </TabsTrigger>
            <TabsTrigger value="ideas" data-testid="tab-all-patent-ideas" className="flex items-center gap-2 transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105">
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
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Header with animated logo */}
                <div className="text-center space-y-4">
                  <div className="flex justify-center">
                    <div className="p-4 rounded-xl animate-color-cycle animate-glow-pulse">
                      <Lightbulb className="h-10 w-10 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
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
                    <TabsTrigger value="single" data-testid="tab-single-query" className="transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105">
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
              <div className="space-y-8">
                {/* Header with CTA to Dashboard */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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
                    <Badge variant="outline" className="text-base px-3 py-1">
                      {allPatents.length} {allPatents.length === 1 ? "Patent" : "Patents"}
                    </Badge>
                  </div>
                  
                  <Button asChild variant="default" data-testid="button-go-to-dashboard">
                    <Link href="/dashboard">
                      <Layers className="h-4 w-4 mr-2" />
                      Full Portfolio View
                    </Link>
                  </Button>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="hover-elevate transition-all duration-300">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-primary/10 rounded-lg">
                          <FileText className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Total Ideas</p>
                          <p className="text-2xl font-bold">
                            {allPatents.reduce((sum, p) => sum + p.ideas.length, 0)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover-elevate transition-all duration-300">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-accent/10 rounded-lg">
                          <Layers className="h-5 w-5 text-accent" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Industries</p>
                          <p className="text-2xl font-bold">
                            {new Set(allPatents.map(p => p.request.industry)).size}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover-elevate transition-all duration-300">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-500/10 rounded-lg">
                          <TrendingUp className="h-5 w-5 text-green-500" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Avg Novelty</p>
                          <p className="text-2xl font-bold">
                            {(allPatents.reduce((sum, p) => 
                              sum + p.ideas.reduce((ideaSum, idea) => ideaSum + (idea.scores?.novelty || 0), 0), 0
                            ) / allPatents.reduce((sum, p) => sum + p.ideas.length, 0)).toFixed(1)}/10
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="hover-elevate transition-all duration-300">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 rounded-lg">
                          <Award className="h-5 w-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Avg Defense</p>
                          <p className="text-2xl font-bold">
                            {(allPatents.reduce((sum, p) => 
                              sum + p.ideas.reduce((ideaSum, idea) => ideaSum + (idea.scores?.defensibility || 0), 0), 0
                            ) / allPatents.reduce((sum, p) => sum + p.ideas.length, 0)).toFixed(1)}/10
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Sorting Controls */}
                <div className="flex items-center gap-3 pb-4 border-b">
                  <span className="text-sm font-medium">Sort by:</span>
                  <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as "newest" | "oldest")}>
                    <SelectTrigger className="w-[140px]" data-testid="select-sort-order-ideas">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* ALL Patent Ideas Grouped by Industry */}
                {(() => {
                  type FlattenedIdea = {
                    idea: PatentIdea;
                    patent: SavedPatent;
                    compositeScore: number;
                  };

                  const industryIdeasMap = new Map<string, FlattenedIdea[]>();
                  
                  allPatents.forEach(patent => {
                    const industry = patent.request.industry;
                    if (!industryIdeasMap.has(industry)) {
                      industryIdeasMap.set(industry, []);
                    }
                    patent.ideas.forEach(idea => {
                      const novelty = idea.scores?.novelty || 0;
                      const defensibility = idea.scores?.defensibility || 0;
                      const speedToClaim = idea.scores?.speedToClaim || 0;
                      const marketValueStr = idea.scores?.marketValue || "$0";
                      const marketValue = parseInt(marketValueStr.replace(/[^0-9]/g, '')) || 0;
                      const compositeScore = Math.round(
                        (novelty * 0.3 + defensibility * 0.25 + speedToClaim * 0.2) * 10 + 
                        Math.min(marketValue / 10, 25)
                      );
                      
                      industryIdeasMap.get(industry)!.push({
                        idea,
                        patent,
                        compositeScore
                      });
                    });
                  });

                  const industries = Array.from(industryIdeasMap.entries())
                    .map(([industry, ideas]) => {
                      const sortedIdeas = [...ideas].sort((a, b) => {
                        if (sortOrder === "newest") {
                          return new Date(b.patent.generatedAt).getTime() - new Date(a.patent.generatedAt).getTime();
                        }
                        return new Date(a.patent.generatedAt).getTime() - new Date(b.patent.generatedAt).getTime();
                      });
                      
                      const avgNovelty = ideas.reduce((sum, i) => sum + (i.idea.scores?.novelty || 0), 0) / ideas.length;
                      const avgDefense = ideas.reduce((sum, i) => sum + (i.idea.scores?.defensibility || 0), 0) / ideas.length;
                      
                      return {
                        industry,
                        ideas: sortedIdeas,
                        totalIdeas: ideas.length,
                        avgNovelty,
                        avgDefense
                      };
                    })
                    .sort((a, b) => b.totalIdeas - a.totalIdeas);

                  return (
                    <Accordion type="multiple" defaultValue={industries.slice(0, 3).map(i => i.industry)} className="space-y-4">
                      {industries.map(({ industry, ideas, totalIdeas, avgNovelty, avgDefense }) => (
                        <AccordionItem key={industry} value={industry} className="border rounded-lg">
                          <AccordionTrigger className="px-6 py-4 hover:no-underline hover-elevate" data-testid={`industry-accordion-${industry}`}>
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1">
                              <h3 className="text-lg sm:text-xl font-bold">{industry}</h3>
                              <Badge variant="default" className="bg-primary text-primary-foreground text-sm">
                                {totalIdeas} {totalIdeas === 1 ? 'idea' : 'ideas'}
                              </Badge>
                              <Badge variant="secondary" className="text-xs sm:text-sm">
                                Novelty: {avgNovelty.toFixed(1)}/10
                              </Badge>
                              <Badge variant="outline" className="text-xs sm:text-sm">
                                Defense: {avgDefense.toFixed(1)}/10
                              </Badge>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-4 sm:px-6 pb-6">
                            <div className="space-y-3 max-h-[600px] overflow-y-auto">
                              {ideas.map(({ idea, patent, compositeScore }, index) => {
                                const isNew = (new Date().getTime() - new Date(patent.generatedAt).getTime()) / (1000 * 60 * 60) <= 24;
                                
                                return (
                                  <Card key={`${patent.id}-${idea.id}`} className="hover-elevate border">
                                    <CardContent className="p-4">
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap mb-2">
                                            <span className="text-xs font-bold text-muted-foreground">#{index + 1}</span>
                                            <h4 className="font-semibold text-sm line-clamp-1">{idea.title}</h4>
                                            {isNew && (
                                              <Badge variant="default" className="bg-green-500 text-white text-xs">
                                                <Sparkles className="h-2.5 w-2.5 mr-0.5" />
                                                New
                                              </Badge>
                                            )}
                                          </div>
                                          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                                            {idea.problem}
                                          </p>
                                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                            <Badge variant="outline" className="text-xs">
                                              {patent.request.subdomain || 'General'}
                                            </Badge>
                                            <span>•</span>
                                            <span>{new Date(patent.generatedAt).toLocaleDateString()}</span>
                                          </div>
                                        </div>
                                        
                                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                                          <div className="flex gap-2">
                                            <div className="text-center px-2 py-1 bg-muted/50 rounded">
                                              <p className="text-[10px] text-muted-foreground">Nov</p>
                                              <p className="text-xs font-bold">{idea.scores?.novelty || 0}</p>
                                            </div>
                                            <div className="text-center px-2 py-1 bg-muted/50 rounded">
                                              <p className="text-[10px] text-muted-foreground">Def</p>
                                              <p className="text-xs font-bold">{idea.scores?.defensibility || 0}</p>
                                            </div>
                                            <div className="text-center px-2 py-1 bg-accent/20 rounded">
                                              <p className="text-[10px] text-muted-foreground">Mkt</p>
                                              <p className="text-xs font-bold text-accent">{idea.scores?.marketValue || "$0"}</p>
                                            </div>
                                          </div>
                                          <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="text-xs h-7"
                                            data-testid={`button-view-idea-${patent.id}-${idea.id}`}
                                          >
                                            <Link href={`/patents/${patent.id}?from=/generate`}>
                                              <Eye className="h-3 w-3 mr-1" />
                                              Details
                                            </Link>
                                          </Button>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  );
                })()}
              </div>
            )}
          </TabsContent>
        </Tabs>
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
