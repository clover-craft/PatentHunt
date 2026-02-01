import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { type SavedPatent } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Lightbulb, Calendar, TrendingUp, FileText, Loader2, Home, Shield, DollarSign, AlertTriangle, CheckCircle2, ChevronRight, Download, Search, Clock, Coins, HelpCircle, MessageSquare, FileDown, MessageCircle, Pencil, StickyNote, Save, Bot, User, Telescope, CheckSquare, Square, Wand2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link } from "wouter";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { format } from "date-fns";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { InventorProfileModal } from "@/components/InventorProfileModal";
import { FeedbackModal } from "@/components/FeedbackModal";
import { PatentChatModal } from "@/components/PatentChatModal";
import { PatentDraftModal } from "@/components/PatentDraftModal";

export default function PatentView() {
  const { isAdmin } = useAuth();
  const [matchShared, paramsShared] = useRoute("/patents/shared/:shareToken");
  const [matchDirect, paramsDirect] = useRoute("/patents/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [generatingUSPTO, setGeneratingUSPTO] = useState<string | null>(null);
  const [showInventorProfileModal, setShowInventorProfileModal] = useState(false);
  const [pendingUSPTOGeneration, setPendingUSPTOGeneration] = useState<{ patentId: string; ideaId: string } | null>(null);
  const [searchingPriorArt, setSearchingPriorArt] = useState<Set<string>>(new Set());
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<{ patentId: string; ideaId: string; ideaTitle: string } | null>(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatTarget, setChatTarget] = useState<{ patentId: string; idea: any } | null>(null);
  const [generatingPatentArt, setGeneratingPatentArt] = useState<string | null>(null);
  const [patentArtImage, setPatentArtImage] = useState<{ patentId: string; ideaId: string; dataUrl: string } | null>(null);
  const [editingNotes, setEditingNotes] = useState<{ [ideaId: string]: string }>({});
  const [savingNotes, setSavingNotes] = useState<string | null>(null);
  const [activeNotesTab, setActiveNotesTab] = useState<{ [ideaId: string]: string }>({});
  const [chatHistories, setChatHistories] = useState<{ [ideaId: string]: any[] }>({});
  const [loadingChatHistory, setLoadingChatHistory] = useState<{ [ideaId: string]: boolean }>({});
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [draftTarget, setDraftTarget] = useState<{ patentId: string; idea: any } | null>(null);
  const [researchingDeepDive, setResearchingDeepDive] = useState<Set<string>>(new Set());
  const [deepResearchData, setDeepResearchData] = useState<{ [ideaId: string]: any }>({});
  const [loadingResearch, setLoadingResearch] = useState<{ [ideaId: string]: boolean }>({});
  const [researchError, setResearchError] = useState<{ [ideaId: string]: string }>({});
  const [elaboratingSolution, setElaboratingSolution] = useState<Set<string>>(new Set());
  const [solutionElaborations, setSolutionElaborations] = useState<{ [ideaId: string]: any }>({});
  const [downloadingIdeaPDF, setDownloadingIdeaPDF] = useState<string | null>(null);
  
  const shareToken = paramsShared?.shareToken;
  const patentId = paramsDirect?.id;
  
  // Get referrer from query parameter (safe default for shared links)
  // SECURITY: Validate 'from' to prevent open redirects - only allow internal paths
  const urlParams = new URLSearchParams(window.location.search);
  const fromParam = urlParams.get('from') || '/';
  const from = (fromParam.startsWith('/') && !fromParam.startsWith('//')) ? fromParam : '/';
  
  // Determine which endpoint to use based on the route
  const isSharedRoute = matchShared;
  const queryKey = isSharedRoute 
    ? ["/api/patents/shared", shareToken]
    : ["/api/patents", patentId];

  const { data: patent, isLoading, error } = useQuery<SavedPatent>({
    queryKey,
    enabled: !!(shareToken || patentId),
  });

  // Track which ideas we've already started auto-elaborating to prevent duplicates
  const autoElaboratedRef = useRef<Set<string>>(new Set());

  // Auto-elaborate solutions for ideas that don't have elaboration yet
  useEffect(() => {
    if (!patent || isSharedRoute || !patent.ideas) return;
    
    const elaborateIdeasWithoutData = async () => {
      for (let i = 0; i < patent.ideas.length; i++) {
        const idea = patent.ideas[i];
        const hasElaboration = idea.solutionElaboration || solutionElaborations[idea.id];
        const isAlreadyElaborating = elaboratingSolution.has(idea.id);
        const wasAutoElaborated = autoElaboratedRef.current.has(idea.id);
        
        if (!hasElaboration && !isAlreadyElaborating && !wasAutoElaborated) {
          // Mark as auto-elaborated to prevent duplicate calls
          autoElaboratedRef.current.add(idea.id);
          
          // Trigger elaboration in background (non-blocking)
          (async () => {
            try {
              setElaboratingSolution(prev => new Set(prev).add(idea.id));
              
              const response = await fetch(`/api/patents/${patent.id}/ideas/${i}/elaborate-solution`, {
                method: 'POST',
                credentials: 'include',
              });
              
              if (response.ok) {
                const data = await response.json();
                setSolutionElaborations(prev => ({ ...prev, [idea.id]: data.elaboration }));
                // Refresh patent data to get persisted elaboration
                queryClient.invalidateQueries({ queryKey });
              }
            } catch (error) {
              console.error(`Auto-elaboration failed for idea ${idea.id}:`, error);
            } finally {
              setElaboratingSolution(prev => {
                const newSet = new Set(prev);
                newSet.delete(idea.id);
                return newSet;
              });
            }
          })();
        }
      }
    };
    
    elaborateIdeasWithoutData();
  }, [patent, isSharedRoute, solutionElaborations, elaboratingSolution, queryKey]);

  const handleGenerateUSPTO = async (patentId: string, ideaId: string) => {
    setPendingUSPTOGeneration({ patentId, ideaId });
    setShowInventorProfileModal(true);
  };

  const handlePriorArtSearch = async (patentId: string, ideaId: string) => {
    const key = `${patentId}-${ideaId}`;
    if (searchingPriorArt.has(key)) return;

    try {
      setSearchingPriorArt(prev => new Set(prev).add(key));
      
      toast({
        title: "Searching Prior Art",
        description: "AI is analyzing prior art for this invention...",
      });

      await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/prior-art`);
      
      // Refetch patent to get updated data with prior art results
      await queryClient.invalidateQueries({ queryKey });
      
      toast({
        title: "Prior Art Search Complete",
        description: "Results have been added to the patent idea",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to search prior art. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSearchingPriorArt(prev => {
        const newSet = new Set(prev);
        newSet.delete(key);
        return newSet;
      });
    }
  };

  const handleInventorProfileComplete = async (profileId: string) => {
    if (!pendingUSPTOGeneration) return;
    
    const { patentId, ideaId } = pendingUSPTOGeneration;
    setGeneratingUSPTO(ideaId);
    
    try {
      toast({
        title: "Generating USPTO Documents",
        description: "Creating your provisional patent application package...",
      });

      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/generate-uspto`, {
        profileId,
      });

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `patent-${ideaId}-uspto.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "USPTO Package Ready!",
        description: "Your provisional patent application has been downloaded.",
      });
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate USPTO documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingUSPTO(null);
      setPendingUSPTOGeneration(null);
    }
  };

  const handleOpenFeedback = (patentId: string, ideaId: string, ideaTitle: string) => {
    setFeedbackTarget({ patentId, ideaId, ideaTitle });
    setShowFeedbackModal(true);
  };

  const handleOpenChat = (patentId: string, idea: any) => {
    setChatTarget({ patentId, idea });
    setShowChatModal(true);
  };

  const handleOpenDraft = (patentId: string, idea: any) => {
    setDraftTarget({ patentId, idea });
    setShowDraftModal(true);
  };

  const handleDownloadPDF = async () => {
    if (!patent?.id) return;
    
    try {
      setDownloadingPDF(true);
      
      toast({
        title: "Generating PDF",
        description: "Creating patent analysis report for expert review...",
      });

      const response = await fetch(`/api/patents/${patent.id}/pdf`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Patent_${patent.request.industry.replace(/[^a-zA-Z0-9]/g, '_')}_${patent.id.substring(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Download Complete",
        description: "Patent report ready to share with experts",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate PDF report",
        variant: "destructive",
      });
    } finally {
      setDownloadingPDF(false);
    }
  };

  const handleGeneratePatentArt = async (patentId: string, ideaId: string) => {
    setGeneratingPatentArt(ideaId);
    
    try {
      toast({
        title: "Generating Patent Art",
        description: "Creating USPTO-compliant technical drawing...",
      });

      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/patent-art`);
      const data = await response.json();
      
      if (data.imageDataUrl) {
        setPatentArtImage({
          patentId,
          ideaId,
          dataUrl: data.imageDataUrl
        });
        
        toast({
          title: "Patent Art Generated",
          description: "Your USPTO-compliant drawing is ready!",
        });
      } else {
        toast({
          title: "No Image Generated",
          description: "The AI couldn't generate an image. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate patent art. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGeneratingPatentArt(null);
    }
  };

  const downloadPatentArt = () => {
    if (!patentArtImage) return;
    const a = document.createElement("a");
    a.href = patentArtImage.dataUrl;
    a.download = `patent-art-${patentArtImage.ideaId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSaveNotes = async (pId: string, ideaId: string) => {
    const notes = editingNotes[ideaId];
    if (notes === undefined) return;
    
    try {
      setSavingNotes(ideaId);
      await apiRequest("PUT", `/api/patents/${pId}/ideas/${ideaId}/notes`, { notes });
      await queryClient.invalidateQueries({ queryKey });
      
      // Clear from editing state
      setEditingNotes(prev => {
        const newState = { ...prev };
        delete newState[ideaId];
        return newState;
      });
      
      toast({
        title: "Notes Saved",
        description: "Your notes have been saved successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save notes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingNotes(null);
    }
  };

  const fetchChatHistory = async (pId: string, ideaId: string) => {
    if (chatHistories[ideaId] || loadingChatHistory[ideaId]) return;
    
    try {
      setLoadingChatHistory(prev => ({ ...prev, [ideaId]: true }));
      const response = await apiRequest("GET", `/api/patents/${pId}/ideas/${ideaId}/chat-history`);
      const data = await response.json();
      setChatHistories(prev => ({ ...prev, [ideaId]: data }));
    } catch (error) {
      console.error("Error fetching chat history:", error);
    } finally {
      setLoadingChatHistory(prev => ({ ...prev, [ideaId]: false }));
    }
  };

  const fetchDeepResearch = async (pId: string, ideaId: string) => {
    if (loadingResearch[ideaId] || deepResearchData[ideaId]) return;
    
    setLoadingResearch(prev => ({ ...prev, [ideaId]: true }));
    setResearchError(prev => ({ ...prev, [ideaId]: "" }));
    try {
      const response = await fetch(`/api/patents/${pId}/ideas/${ideaId}/deep-research`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        setDeepResearchData(prev => ({ ...prev, [ideaId]: data }));
      } else if (response.status === 404) {
        // No research yet - this is normal, not an error
      } else {
        const errorData = await response.json().catch(() => ({}));
        setResearchError(prev => ({ ...prev, [ideaId]: errorData.error || "Failed to load research" }));
      }
    } catch (error) {
      console.error("Error fetching deep research:", error);
      setResearchError(prev => ({ ...prev, [ideaId]: "Failed to connect to server" }));
    } finally {
      setLoadingResearch(prev => ({ ...prev, [ideaId]: false }));
    }
  };

  const handleDeepResearch = async (pId: string, ideaId: string) => {
    const key = `${pId}-${ideaId}`;
    try {
      setResearchingDeepDive(prev => new Set(Array.from(prev).concat(key)));
      
      toast({
        title: "Deep Research Started",
        description: "AI is conducting comprehensive market and IP analysis. This may take a minute...",
      });

      const response = await fetch(`/api/patents/${pId}/ideas/${ideaId}/deep-research`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start deep research");
      }

      // Refresh research data after generation
      const researchResponse = await fetch(`/api/patents/${pId}/ideas/${ideaId}/deep-research`, {
        credentials: 'include',
      });
      if (researchResponse.ok) {
        const data = await researchResponse.json();
        setDeepResearchData(prev => ({ ...prev, [ideaId]: data }));
      }

      toast({
        title: "Deep Research Complete",
        description: "Comprehensive analysis is ready.",
      });
    } catch (error) {
      console.error("Error triggering deep research:", error);
      toast({
        title: "Research Failed",
        description: error instanceof Error ? error.message : "Failed to complete deep research. Please try again.",
        variant: "destructive",
      });
    } finally {
      setResearchingDeepDive(prev => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  const handleToggleNextStep = async (researchId: string, stepId: string, completed: boolean, ideaId: string) => {
    try {
      const response = await fetch(`/api/deep-research/${researchId}/next-steps/${stepId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed }),
      });

      if (response.ok) {
        const data = await response.json();
        setDeepResearchData(prev => ({ ...prev, [ideaId]: data }));
      }
    } catch (error) {
      console.error("Error updating next step:", error);
    }
  };

  // Elaborate solution using Perplexity AI
  const handleElaborateSolution = async (pId: string, ideaId: string, ideaIndex: number) => {
    try {
      setElaboratingSolution(prev => new Set(Array.from(prev).concat(ideaId)));
      
      toast({
        title: "Elaborating Solution",
        description: "AI is analyzing clinical context and Phase 1 timeline...",
      });

      const response = await fetch(`/api/patents/${pId}/ideas/${ideaIndex}/elaborate-solution`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to elaborate solution");
      }

      const data = await response.json();
      setSolutionElaborations(prev => ({ ...prev, [ideaId]: data.elaboration }));

      // Refresh patent data to get persisted elaboration
      queryClient.invalidateQueries({ queryKey });

      toast({
        title: "Solution Elaborated",
        description: "Clinical context and Phase 1 timeline are ready.",
      });
    } catch (error) {
      console.error("Error elaborating solution:", error);
      toast({
        title: "Elaboration Failed",
        description: error instanceof Error ? error.message : "Failed to elaborate solution. Please try again.",
        variant: "destructive",
      });
    } finally {
      setElaboratingSolution(prev => {
        const next = new Set(prev);
        next.delete(ideaId);
        return next;
      });
    }
  };

  // Download single idea PDF
  const handleDownloadIdeaPDF = async (pId: string, ideaId: string, ideaTitle: string) => {
    try {
      setDownloadingIdeaPDF(ideaId);
      
      const response = await fetch(`/api/patents/${pId}/ideas/${ideaId}/pdf`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const sanitizedTitle = ideaTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      a.download = `Patent_Idea_${sanitizedTitle}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "PDF Downloaded",
        description: "Your patent idea PDF has been downloaded.",
      });
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast({
        title: "Download Failed",
        description: "Failed to download PDF. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDownloadingIdeaPDF(null);
    }
  };

  const handleTabChange = (ideaId: string, tab: string, pId: string) => {
    setActiveNotesTab(prev => ({ ...prev, [ideaId]: tab }));
    if (tab === "chat") {
      fetchChatHistory(pId, ideaId);
    }
    if (tab === "research") {
      fetchDeepResearch(pId, ideaId);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-primary rounded-lg">
                <Lightbulb className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg sm:text-2xl font-bold">Patent View</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">Shared Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex items-center justify-center min-h-[400px]" data-testid="container-loading-patent">
            <div className="text-center space-y-4">
              <Loader2 className="h-10 w-10 sm:h-12 sm:w-12 text-primary animate-spin mx-auto" />
              <p className="text-sm sm:text-base text-muted-foreground">Loading patent ideas...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !patent) {
    // Differentiate between 403 (access denied) and other errors using status code
    const errorStatus = (error as any)?.status || (error as any)?.response?.status || 0;
    const is403 = errorStatus === 403;
    
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-primary rounded-lg">
                <Lightbulb className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg sm:text-2xl font-bold">Patent View</h1>
                <p className="text-xs sm:text-sm text-muted-foreground">Shared Patent Ideas</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Card className="border-destructive" data-testid="container-error-patent">
            <CardHeader>
              <CardTitle className="text-destructive text-base sm:text-lg">
                {is403 ? 'Access Denied' : 'Patent Not Found'}
              </CardTitle>
              <CardDescription className="text-sm">
                {is403 
                  ? "You don't have permission to view this patent. It may belong to another user or have restricted access."
                  : "The patent you're looking for doesn't exist or has been removed."
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                onClick={() => {
                  // Try to use browser history if available
                  if (window.history.length > 1 && document.referrer.includes(window.location.host)) {
                    window.history.back();
                  } else {
                    // Fallback to the from parameter (safe default for shared links)
                    setLocation(from || '/');
                  }
                }} 
                variant="outline" 
                size="sm"
              >
                <Home className="mr-2 h-4 w-4" />
                Go Back
              </Button>
              {is403 && (
                <p className="text-xs text-muted-foreground">
                  If you believe you should have access to this patent, please contact your administrator.
                </p>
              )}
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
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
          {/* Breadcrumbs */}
          <div className="mb-3 sm:mb-4">
            <Breadcrumb data-testid="text-breadcrumb">
              <BreadcrumbList className="text-xs sm:text-sm">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/">
                      <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline" />
                <BreadcrumbItem className="hidden sm:inline">
                  <BreadcrumbLink asChild>
                    <Link href={from}>{from === '/generate' ? 'Patent Generator' : 'My Patents'}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-medium">Patent Details</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="p-1.5 sm:p-2 bg-primary rounded-lg flex-shrink-0">
                <Lightbulb className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-2xl font-bold truncate" data-testid="text-patent-view-title">Patent Ideas</h1>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">
                  Generated {format(new Date(patent.generatedAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              data-testid="button-go-back" 
              className="flex-shrink-0"
              aria-label="Go Back"
              onClick={() => {
                // Try to use browser history if available
                if (window.history.length > 1 && document.referrer.includes(window.location.host)) {
                  window.history.back();
                } else {
                  // Fallback to the from parameter
                  setLocation(from);
                }
              }}
            >
              <Home className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Back</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-10 py-10">
        <div className="space-y-8">
          {/* Convert to PDF Button */}
          {!isSharedRoute && (
            <div className="flex justify-end">
              <Button
                variant="default"
                size="default"
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
                data-testid="button-download-pdf"
                className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
              >
                {downloadingPDF ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <FileDown className="mr-2 h-4 w-4" />
                    Convert to PDF for Experts
                  </>
                )}
              </Button>
            </div>
          )}
          
          {/* Patent Context Card - Professional Design */}
          <Card data-testid="card-patent-context" className="shadow-sm hover-elevate transition-all duration-200">
            <CardHeader className="space-y-2">
              <CardTitle className="text-lg font-semibold">Patent Context</CardTitle>
              <CardDescription className="text-sm">Industry and problem statement</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs font-medium">
                  <FileText className="mr-1 h-3 w-3" />
                  {patent.request.industry}
                </Badge>
                <Badge variant="secondary" className="text-xs font-medium">
                  <TrendingUp className="mr-1 h-3 w-3" />
                  {patent.request.subdomain}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed break-words">{patent.request.problem}</p>
            </CardContent>
          </Card>

          {/* Patent Ideas - Professional Card Grid */}
          <div className="space-y-6">
            {patent.ideas.map((idea, index) => (
              <Card 
                key={index} 
                data-testid={`card-patent-idea-${index}`} 
                className="shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 border border-border rounded-lg"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                      {/* Patent Title - Professional Typography */}
                      <CardTitle className="text-3xl font-semibold leading-tight" data-testid={`text-idea-title-${index}`}>
                        {idea.title}
                      </CardTitle>
                      
                      {/* Score Badges - Professional Design */}
                      <div className="flex flex-wrap gap-2">
                        <Badge className={`${getScoreBadgeColor(Number(idea.scores.novelty))} text-xs font-medium rounded-full`}>
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          Novelty: {idea.scores.novelty}/10
                        </Badge>
                        <Badge className={`${getScoreBadgeColor(Number(idea.scores.defensibility))} text-xs font-medium rounded-full`}>
                          <Shield className="mr-1 h-3 w-3" />
                          Defensibility: {idea.scores.defensibility}/10
                        </Badge>
                        <Badge className={`${getScoreBadgeColor(Number(idea.scores.marketValue))} text-xs font-medium rounded-full`}>
                          <DollarSign className="mr-1 h-3 w-3" />
                          Market: {idea.scores.marketValue}
                        </Badge>
                        {idea.mvpCost && (
                          <Badge variant="secondary" className="bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-200 text-xs font-medium rounded-full">
                            <Coins className="mr-1 h-3 w-3" />
                            MVP: {idea.mvpCost}
                          </Badge>
                        )}
                        {idea.mvpTimeframe && (
                          <Badge variant="secondary" className="bg-purple-50 text-purple-700 dark:bg-purple-900 dark:text-purple-200 text-xs font-medium rounded-full">
                            <Clock className="mr-1 h-3 w-3" />
                            {idea.mvpTimeframe}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {/* Action Buttons - Professional Ghost Buttons */}
                    {patent.id && (
                      <div className="flex gap-2 flex-wrap">
                        {!isSharedRoute && !idea.priorArt && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePriorArtSearch(patent.id, idea.id)}
                            disabled={searchingPriorArt.has(`${patent.id}-${idea.id}`)}
                            data-testid={`button-prior-art-${index}`}
                            className="text-xs font-medium transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105"
                          >
                            {searchingPriorArt.has(`${patent.id}-${idea.id}`) ? (
                              <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Searching...
                              </>
                            ) : (
                              <>
                                <Search className="mr-1.5 h-3.5 w-3.5" />
                                Search Prior Art
                              </>
                            )}
                          </Button>
                        )}
                        {!isSharedRoute && isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleGenerateUSPTO(patent.id, idea.id)}
                            disabled={generatingUSPTO === idea.id}
                            data-testid={`button-generate-uspto-${index}`}
                            className="text-xs font-medium transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105"
                          >
                            {generatingUSPTO === idea.id ? (
                              <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <Download className="mr-1.5 h-3.5 w-3.5" />
                                USPTO
                              </>
                            )}
                          </Button>
                        )}
                        {!isSharedRoute && isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleGeneratePatentArt(patent.id, idea.id)}
                            disabled={generatingPatentArt === idea.id}
                            data-testid={`button-patent-art-${index}`}
                            className="text-xs font-medium text-orange-500 transition-all duration-300 hover:shadow-[0_0_15px_rgba(249,115,22,0.6)] hover:scale-105"
                          >
                            {generatingPatentArt === idea.id ? (
                              <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Drawing...
                              </>
                            ) : (
                              <>
                                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                Drawing
                              </>
                            )}
                          </Button>
                        )}
                        {!isSharedRoute && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadIdeaPDF(patent.id, idea.id, idea.title)}
                            disabled={downloadingIdeaPDF === idea.id}
                            data-testid={`button-download-pdf-${index}`}
                            className="text-xs font-medium text-blue-600 dark:text-blue-400 transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105"
                          >
                            {downloadingIdeaPDF === idea.id ? (
                              <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Generating...
                              </>
                            ) : (
                              <>
                                <FileDown className="mr-1.5 h-3.5 w-3.5" />
                                PDF
                              </>
                            )}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenFeedback(patent.id, idea.id, idea.title)}
                          data-testid={`button-feedback-${index}`}
                          className="text-xs font-medium transition-all duration-300 hover:shadow-[0_0_15px_rgba(59,130,246,0.6)] hover:scale-105"
                        >
                          <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                          Expert Feedback
                        </Button>
                        {!isSharedRoute && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenChat(patent.id, idea)}
                            data-testid={`button-ai-chat-${index}`}
                            className="text-xs font-medium transition-all duration-300 hover:shadow-[0_0_15px_rgba(168,85,247,0.6)] hover:scale-105"
                          >
                            <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                            AI Chat
                          </Button>
                        )}
                        {!isSharedRoute && isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenDraft(patent.id, idea)}
                            data-testid={`button-draft-${index}`}
                            className="text-xs font-medium text-emerald-600 transition-all duration-300 hover:shadow-[0_0_15px_rgba(16,185,129,0.6)] hover:scale-105"
                          >
                            <FileText className="mr-1.5 h-3.5 w-3.5" />
                            {idea.draft ? 'View Draft' : 'Draft'}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CardHeader>
                {/* Card Content - Professional Typography */}
                <CardContent className="space-y-6">
                  {/* Problem Section */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">Problem</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{idea.problem}</p>
                  </div>

                  {/* Solution Section */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">Solution</h3>
                      {!isSharedRoute && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleElaborateSolution(patent.id, idea.id, index)}
                                disabled={elaboratingSolution.has(idea.id)}
                                data-testid={`button-elaborate-${idea.id}`}
                              >
                                {elaboratingSolution.has(idea.id) ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
                                ) : (
                                  <Wand2 className="h-4 w-4 text-violet-500" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Elaborate with AI (clinical context, methodology, Phase 1 timeline)</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{idea.solution}</p>
                    
                    {/* Solution Elaboration Display - Always shown */}
                    <div className="mt-3 space-y-3 p-4 bg-violet-50 dark:bg-violet-900/20 rounded-lg border border-violet-200 dark:border-violet-800" data-testid={`elaboration-${idea.id}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Wand2 className="h-4 w-4 text-violet-500" />
                        <span className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">AI Elaboration</span>
                        {elaboratingSolution.has(idea.id) && (
                          <Loader2 className="h-3 w-3 animate-spin text-violet-500 ml-1" />
                        )}
                      </div>
                      
                      {/* Loading State */}
                      {elaboratingSolution.has(idea.id) && !solutionElaborations[idea.id] && !idea.solutionElaboration && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Generating detailed analysis with Perplexity AI...</span>
                        </div>
                      )}
                      
                      {/* Content when elaboration exists */}
                      {(solutionElaborations[idea.id] || idea.solutionElaboration) && (
                        <>
                        
                        {/* Methodology */}
                        {(solutionElaborations[idea.id]?.methodology || idea.solutionElaboration?.methodology) && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Methodology</p>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {solutionElaborations[idea.id]?.methodology || idea.solutionElaboration?.methodology}
                            </p>
                          </div>
                        )}
                        
                        {/* Clinical Context */}
                        {(solutionElaborations[idea.id]?.clinicalContext || idea.solutionElaboration?.clinicalContext) && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Clinical Context</p>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {solutionElaborations[idea.id]?.clinicalContext || idea.solutionElaboration?.clinicalContext}
                            </p>
                          </div>
                        )}
                        
                        {/* Phase 1 Timeline */}
                        {(solutionElaborations[idea.id]?.phase1Timeline || idea.solutionElaboration?.phase1Timeline) && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Phase 1 Timeline</p>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {solutionElaborations[idea.id]?.phase1Timeline || idea.solutionElaboration?.phase1Timeline}
                            </p>
                          </div>
                        )}
                        
                        {/* Elaborated Details */}
                        {(solutionElaborations[idea.id]?.elaboration || idea.solutionElaboration?.elaboration) && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Detailed Analysis</p>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {solutionElaborations[idea.id]?.elaboration || idea.solutionElaboration?.elaboration}
                            </p>
                          </div>
                        )}
                        
                        {/* Citations */}
                        {(((solutionElaborations[idea.id]?.citations?.length ?? 0) > 0) || ((idea.solutionElaboration?.citations?.length ?? 0) > 0)) && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Sources</p>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              {(solutionElaborations[idea.id]?.citations || idea.solutionElaboration?.citations || []).map((citation: string, i: number) => (
                                <li key={i} className="truncate hover:text-clip">
                                  <a href={citation} target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-600 dark:text-blue-400">
                                    {citation}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Claims Section */}
                  {idea.claims && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-foreground">Claims</h3>
                      <div className="space-y-3">
                        {idea.claims.method && (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Method Claim</p>
                            <p className="text-sm text-muted-foreground leading-relaxed pl-3 border-l-2 border-primary/30">{idea.claims.method}</p>
                          </div>
                        )}
                        {idea.claims.device && (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Device Claim</p>
                            <p className="text-sm text-muted-foreground leading-relaxed pl-3 border-l-2 border-primary/30">{idea.claims.device}</p>
                          </div>
                        )}
                        {idea.claims.system && (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">System Claim</p>
                            <p className="text-sm text-muted-foreground leading-relaxed pl-3 border-l-2 border-primary/30">{idea.claims.system}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Risks Section */}
                  {idea.risks && idea.risks.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        Key Risks
                      </h3>
                      <ul className="space-y-2 pl-4">
                        {idea.risks.map((risk, riskIndex) => (
                          <li key={riskIndex} className="text-sm text-muted-foreground leading-relaxed list-disc">
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Next Steps Section */}
                  {idea.nextSteps && idea.nextSteps.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-foreground">Next Steps</h3>
                      <ol className="space-y-2 pl-4">
                        {idea.nextSteps.map((step, stepIndex) => (
                          <li key={stepIndex} className="text-sm text-muted-foreground leading-relaxed list-decimal">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* ROI Estimate Section - Professional Card */}
                  {idea.roi && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-100 dark:border-blue-800">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-sm font-semibold text-foreground">ROI Estimate</h3>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-sm leading-relaxed">
                                Return on Investment (ROI) estimate shows the expected financial benefit of implementing this patent. 
                                This includes potential cost savings, revenue increases, or market advantages over a typical 2-3 year period.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{idea.roi}</p>
                    </div>
                  )}

                  {/* Prior Art Search Results */}
                  {idea.priorArt && (
                    <div className="border-t pt-4 space-y-4 bg-muted/50 -mx-6 px-6 py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-accent" />
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-accent">Prior Art Search Results</h4>
                          <Badge variant="outline" className="text-xs">
                            {new Date(idea.priorArt.searchedAt).toLocaleDateString()}
                          </Badge>
                        </div>
                        {idea.priorArt.patentabilityScore !== undefined && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground uppercase">Score:</span>
                            <div className={`
                              px-3 py-1.5 rounded-full font-bold text-lg
                              ${idea.priorArt.patentabilityScore >= 80 ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                                idea.priorArt.patentabilityScore >= 60 ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                idea.priorArt.patentabilityScore >= 40 ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                                idea.priorArt.patentabilityScore >= 20 ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                                'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}
                            `}>
                              {idea.priorArt.patentabilityScore}/100
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {idea.priorArt.patentabilityScore !== undefined && (
                        <div className="p-3 rounded-lg border bg-background/50">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-muted-foreground uppercase">Filing Recommendation</span>
                            <span className={`text-xs font-semibold ${
                              idea.priorArt.patentabilityScore >= 60 ? 'text-green-600 dark:text-green-400' :
                              idea.priorArt.patentabilityScore >= 40 ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-red-600 dark:text-red-400'
                            }`}>
                              {idea.priorArt.patentabilityScore >= 80 ? 'HIGHLY RECOMMENDED' :
                               idea.priorArt.patentabilityScore >= 60 ? 'RECOMMENDED' :
                               idea.priorArt.patentabilityScore >= 40 ? 'CONSIDER WITH MODIFICATIONS' :
                               idea.priorArt.patentabilityScore >= 20 ? 'NOT RECOMMENDED' :
                               'DO NOT FILE'}
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed">
                            {idea.priorArt.patentabilityScore >= 80 ? 
                              "✅ Excellent opportunity - Strong recommendation to file. Minimal prior art conflicts detected. This invention demonstrates high novelty and clear differentiators from existing patents." :
                             idea.priorArt.patentabilityScore >= 60 ?
                              "✅ Good opportunity - Recommended to file. Clear differentiators from existing prior art. The invention shows sufficient novelty to warrant patent protection." :
                             idea.priorArt.patentabilityScore >= 40 ?
                              "⚠️ Moderate opportunity - Consider filing with modifications. Some prior art overlap exists, but strategic claims could strengthen patentability." :
                             idea.priorArt.patentabilityScore >= 20 ?
                              "⚠️ Weak opportunity - Major revisions needed. Significant prior art challenges require substantial modifications to achieve patentability." :
                              "❌ Do not file - Too much prior art overlap. The invention lacks sufficient novelty for patent protection. Consider a completely different approach."}
                          </p>
                        </div>
                      )}
                      
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Summary</p>
                          <p className="text-sm leading-relaxed">{idea.priorArt.summary}</p>
                        </div>

                        {idea.priorArt.similarPatents && idea.priorArt.similarPatents.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Similar Patents Found</p>
                            <div className="space-y-3">
                              {idea.priorArt.similarPatents.map((patent, idx) => (
                                <div key={idx} className="bg-background rounded-lg p-3 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <h5 className="text-sm font-semibold">{patent.title}</h5>
                                    {patent.number && (
                                      <Badge variant="secondary" className="text-xs shrink-0">
                                        {patent.number}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground italic">{patent.similarity}</p>
                                  {patent.differentiators && patent.differentiators.length > 0 && (
                                    <div>
                                      <p className="text-xs font-semibold text-secondary mb-1">Key Differences:</p>
                                      <ul className="space-y-1 pl-3">
                                        {patent.differentiators.map((diff, i) => (
                                          <li key={i} className="text-xs flex items-start gap-1">
                                            <span className="text-secondary mt-0.5">•</span>
                                            <span>{diff}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {idea.priorArt.patentabilityAssessment && (
                          <div className="p-3 bg-secondary/20 rounded-lg space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">Patentability Assessment</p>
                            <p className="text-sm leading-relaxed">{idea.priorArt.patentabilityAssessment}</p>
                          </div>
                        )}

                        {idea.priorArt.recommendations && idea.priorArt.recommendations.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Recommendations</p>
                            <ol className="list-decimal list-inside space-y-2">
                              {idea.priorArt.recommendations.map((rec, idx) => (
                                <li key={idx} className="text-sm leading-relaxed">{rec}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Notes & AI Chat Section - underneath prior art */}
                  {!isSharedRoute && (
                    <div className="border-t pt-4 mt-4">
                      <Tabs 
                        value={activeNotesTab[idea.id] || "notes"} 
                        onValueChange={(tab) => handleTabChange(idea.id, tab, patent.id)}
                      >
                        <TabsList className="mb-3">
                          <TabsTrigger value="notes" className="gap-1.5" data-testid={`tab-notes-${idea.id}`}>
                            <StickyNote className="h-3.5 w-3.5" />
                            Notes
                          </TabsTrigger>
                          <TabsTrigger value="chat" className="gap-1.5" data-testid={`tab-chat-${idea.id}`}>
                            <MessageCircle className="h-3.5 w-3.5" />
                            AI Chat
                          </TabsTrigger>
                          <TabsTrigger value="research" className="gap-1.5" data-testid={`tab-research-${idea.id}`}>
                            <Telescope className="h-3.5 w-3.5" />
                            Research
                          </TabsTrigger>
                        </TabsList>

                        {/* Notes Tab */}
                        <TabsContent value="notes" className="mt-0">
                          {/* Display existing notes if not editing */}
                          {idea.notes && editingNotes[idea.id] === undefined && (
                            <div className="mb-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                              <p className="text-sm leading-relaxed whitespace-pre-wrap">{idea.notes}</p>
                            </div>
                          )}
                          
                          {/* Textarea for editing/adding notes */}
                          <div className="space-y-2">
                            <Textarea
                              data-testid={`textarea-notes-${idea.id}`}
                              placeholder="Add your notes about this patent idea..."
                              value={editingNotes[idea.id] !== undefined ? editingNotes[idea.id] : (idea.notes || "")}
                              onChange={(e) => setEditingNotes(prev => ({ ...prev, [idea.id]: e.target.value }))}
                              className="min-h-[80px] resize-none"
                            />
                            <div className="flex justify-end">
                              <Button
                                data-testid={`button-save-notes-${idea.id}`}
                                size="sm"
                                onClick={() => handleSaveNotes(patent.id, idea.id)}
                                disabled={savingNotes === idea.id || editingNotes[idea.id] === undefined}
                              >
                                {savingNotes === idea.id ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Notes
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </TabsContent>

                        {/* AI Chat Tab */}
                        <TabsContent value="chat" className="mt-0">
                          <div className="space-y-3">
                            {loadingChatHistory[idea.id] && (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                              </div>
                            )}

                            {!loadingChatHistory[idea.id] && (!chatHistories[idea.id] || chatHistories[idea.id].length === 0) && (
                              <div className="text-center py-8 bg-muted/30 rounded-lg">
                                <MessageCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                                <p className="text-sm text-muted-foreground">No AI chat history yet.</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Use the AI Research button to start a conversation about this patent.
                                </p>
                              </div>
                            )}

                            {!loadingChatHistory[idea.id] && chatHistories[idea.id] && chatHistories[idea.id].length > 0 && (
                              <ScrollArea className="max-h-[400px] pr-2">
                                <div className="space-y-4">
                                  <p className="text-xs text-muted-foreground">
                                    {chatHistories[idea.id].length} messages in research history
                                  </p>
                                  {chatHistories[idea.id].map((msg: any) => (
                                    <div key={msg.id} className="flex gap-3">
                                      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                                        msg.role === "user" 
                                          ? "bg-secondary" 
                                          : "bg-primary/10"
                                      }`}>
                                        {msg.role === "user" ? (
                                          <User className="h-4 w-4" />
                                        ) : (
                                          <Bot className="h-4 w-4 text-primary" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                          {msg.content}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                          {new Date(msg.createdAt).toLocaleString([], { 
                                            month: 'short', 
                                            day: 'numeric',
                                            hour: '2-digit', 
                                            minute: '2-digit' 
                                          })}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            )}
                          </div>
                        </TabsContent>

                        {/* Research Tab */}
                        <TabsContent value="research" className="mt-0">
                          <div className="space-y-4">
                            {loadingResearch[idea.id] && (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                              </div>
                            )}

                            {/* Error State */}
                            {researchError[idea.id] && !deepResearchData[idea.id] && (
                              <div className="text-center py-8 space-y-4">
                                <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
                                <div>
                                  <h4 className="font-medium text-destructive">Research Error</h4>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {researchError[idea.id]}
                                  </p>
                                </div>
                                <Button
                                  onClick={() => handleDeepResearch(patent.id, idea.id)}
                                  disabled={researchingDeepDive.has(`${patent.id}-${idea.id}`)}
                                  variant="outline"
                                  data-testid={`button-retry-research-${idea.id}`}
                                >
                                  {researchingDeepDive.has(`${patent.id}-${idea.id}`) ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Retrying...
                                    </>
                                  ) : (
                                    <>
                                      <Telescope className="mr-2 h-4 w-4" />
                                      Try Again
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}

                            {/* No Research Yet */}
                            {!loadingResearch[idea.id] && !deepResearchData[idea.id] && !researchError[idea.id] && (
                              <div className="text-center py-8 space-y-4">
                                <Telescope className="h-12 w-12 text-muted-foreground mx-auto" />
                                <div>
                                  <h4 className="font-medium text-foreground">No Research Yet</h4>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Run deep research to get comprehensive market analysis, IP strategy, and AI-generated next steps.
                                  </p>
                                </div>
                                <Button
                                  onClick={() => handleDeepResearch(patent.id, idea.id)}
                                  disabled={researchingDeepDive.has(`${patent.id}-${idea.id}`)}
                                  className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white"
                                  data-testid={`button-run-research-${idea.id}`}
                                >
                                  {researchingDeepDive.has(`${patent.id}-${idea.id}`) ? (
                                    <>
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                      Researching...
                                    </>
                                  ) : (
                                    <>
                                      <Telescope className="mr-2 h-4 w-4" />
                                      Run Deep Research
                                    </>
                                  )}
                                </Button>
                              </div>
                            )}

                            {deepResearchData[idea.id] && (
                              <div className="space-y-4">
                                {/* Research Status */}
                                <div className="flex items-center justify-between">
                                  <Badge 
                                    variant={deepResearchData[idea.id].status === "completed" ? "default" : "secondary"}
                                    className="capitalize"
                                  >
                                    {deepResearchData[idea.id].status}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    Generated {new Date(deepResearchData[idea.id].createdAt).toLocaleDateString()}
                                  </span>
                                </div>

                                {/* Executive Summary */}
                                {deepResearchData[idea.id].executiveSummary && (
                                  <div className="p-3 bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <FileText className="h-4 w-4" />
                                      Executive Summary
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].executiveSummary}
                                    </p>
                                  </div>
                                )}

                                {/* Market Analysis */}
                                {deepResearchData[idea.id].marketAnalysis && (
                                  <div className="p-3 bg-muted/30 rounded-lg">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <TrendingUp className="h-4 w-4" />
                                      Market Analysis
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].marketAnalysis}
                                    </p>
                                  </div>
                                )}

                                {/* Competitive Landscape */}
                                {deepResearchData[idea.id].competitiveLandscape && (
                                  <div className="p-3 bg-muted/30 rounded-lg">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <Shield className="h-4 w-4" />
                                      Competitive Landscape
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].competitiveLandscape}
                                    </p>
                                  </div>
                                )}

                                {/* Technical Feasibility */}
                                {deepResearchData[idea.id].technicalFeasibility && (
                                  <div className="p-3 bg-muted/30 rounded-lg">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <Lightbulb className="h-4 w-4" />
                                      Technical Feasibility
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].technicalFeasibility}
                                    </p>
                                  </div>
                                )}

                                {/* IP Strategy */}
                                {deepResearchData[idea.id].ipStrategy && (
                                  <div className="p-3 bg-muted/30 rounded-lg">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <Shield className="h-4 w-4" />
                                      IP Strategy
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].ipStrategy}
                                    </p>
                                  </div>
                                )}

                                {/* Implementation Roadmap */}
                                {deepResearchData[idea.id].implementationRoadmap && (
                                  <div className="p-3 bg-muted/30 rounded-lg">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <Calendar className="h-4 w-4" />
                                      Implementation Roadmap
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].implementationRoadmap}
                                    </p>
                                  </div>
                                )}

                                {/* Risk Assessment */}
                                {deepResearchData[idea.id].riskAssessment && (
                                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <AlertTriangle className="h-4 w-4" />
                                      Risk Assessment
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].riskAssessment}
                                    </p>
                                  </div>
                                )}

                                {/* AI Next Steps */}
                                {deepResearchData[idea.id].nextSteps && deepResearchData[idea.id].nextSteps.length > 0 && (
                                  <div className="p-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                                    <h5 className="font-medium text-sm mb-3 flex items-center gap-2">
                                      <CheckSquare className="h-4 w-4" />
                                      AI-Generated Next Steps
                                    </h5>
                                    <div className="space-y-2">
                                      {(deepResearchData[idea.id].nextSteps as any[]).map((step: any) => (
                                        <div 
                                          key={step.id}
                                          className={`flex items-start gap-3 p-2 rounded-md transition-colors ${step.completed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-white/50 dark:bg-gray-800/50'}`}
                                        >
                                          <button
                                            onClick={() => handleToggleNextStep(deepResearchData[idea.id].id, step.id, !step.completed, idea.id)}
                                            className="mt-0.5 flex-shrink-0"
                                            data-testid={`button-toggle-step-${step.id}`}
                                          >
                                            {step.completed ? (
                                              <CheckSquare className="h-4 w-4 text-green-600" />
                                            ) : (
                                              <Square className="h-4 w-4 text-muted-foreground hover:text-primary" />
                                            )}
                                          </button>
                                          <div className="flex-1 min-w-0">
                                            <div className={`text-sm font-medium ${step.completed ? 'line-through text-muted-foreground' : ''}`}>
                                              {step.title}
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                {step.priority}
                                              </Badge>
                                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                                {step.category}
                                              </Badge>
                                              {step.estimatedTime && (
                                                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                  <Clock className="h-3 w-3" />
                                                  {step.estimatedTime}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Recommendations */}
                                {deepResearchData[idea.id].recommendations && (
                                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                                    <h5 className="font-medium text-sm mb-2 flex items-center gap-2">
                                      <CheckCircle2 className="h-4 w-4" />
                                      Recommendations
                                    </h5>
                                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                                      {deepResearchData[idea.id].recommendations}
                                    </p>
                                  </div>
                                )}

                                {/* Refresh button */}
                                <div className="flex justify-center pt-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDeepResearch(patent.id, idea.id)}
                                    disabled={researchingDeepDive.has(`${patent.id}-${idea.id}`)}
                                    data-testid={`button-refresh-research-${idea.id}`}
                                  >
                                    {researchingDeepDive.has(`${patent.id}-${idea.id}`) ? (
                                      <>
                                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                                        Researching...
                                      </>
                                    ) : (
                                      <>
                                        <Telescope className="mr-2 h-3 w-3" />
                                        Refresh Research
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>

      <InventorProfileModal
        open={showInventorProfileModal}
        onOpenChange={setShowInventorProfileModal}
        onComplete={handleInventorProfileComplete}
      />

      {feedbackTarget && (
        <FeedbackModal
          open={showFeedbackModal}
          onOpenChange={setShowFeedbackModal}
          patentId={feedbackTarget.patentId}
          ideaId={feedbackTarget.ideaId}
          ideaTitle={feedbackTarget.ideaTitle}
        />
      )}

      {chatTarget && (
        <PatentChatModal
          open={showChatModal}
          onOpenChange={setShowChatModal}
          idea={chatTarget.idea}
          patentId={chatTarget.patentId}
        />
      )}

      {draftTarget && (
        <PatentDraftModal
          open={showDraftModal}
          onOpenChange={setShowDraftModal}
          idea={draftTarget.idea}
          patentId={draftTarget.patentId}
          onDraftUpdated={() => queryClient.invalidateQueries({ queryKey })}
        />
      )}

      {/* Patent Art Dialog */}
      <Dialog open={patentArtImage !== null} onOpenChange={(open) => !open && setPatentArtImage(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-orange-500" />
              USPTO Patent Art - FIG. 1
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {patentArtImage && (
              <div className="border rounded-lg overflow-hidden bg-white">
                <img 
                  src={patentArtImage.dataUrl} 
                  alt="Generated Patent Art" 
                  className="w-full h-auto"
                />
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setPatentArtImage(null)}>
                Close
              </Button>
              <Button onClick={downloadPatentArt}>
                <Download className="mr-2 h-4 w-4" />
                Download PNG
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
