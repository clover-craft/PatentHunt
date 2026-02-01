import { useState } from "react";
import { useLocation } from "wouter";
import { PatentGeneratorForm } from "@/components/PatentGeneratorForm";
import { PatentResults } from "@/components/PatentResults";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PatentGenerationRequest, PatentIdea } from "@shared/schema";
import { Sparkles, UserPlus, ArrowRight } from "lucide-react";
import { TopNavbar } from "@/components/TopNavbar";

export default function VisitorPatentGenerator() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedIdeas, setGeneratedIdeas] = useState<PatentIdea[] | null>(null);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [patentRequest, setPatentRequest] = useState<PatentGenerationRequest | null>(null);

  const handleGenerate = async (data: PatentGenerationRequest) => {
    // Save the request for submission
    setPatentRequest(data);
    
    // Show modal to collect visitor contact info
    setShowRegistrationModal(true);
  };

  const handleSubmitWithContact = async () => {
    if (!visitorName || !visitorEmail || !patentRequest) {
      toast({
        title: "Missing Information",
        description: "Please provide your name and email",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setShowRegistrationModal(false);

    try {
      const response = await apiRequest("POST", "/api/patents/visitor", {
        patentRequest,
        visitorContact: {
          name: visitorName,
          email: visitorEmail,
        },
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate patent ideas");
      }

      setGeneratedIdeas(data.ideas);
      
      // Store in localStorage for persistence
      localStorage.setItem("lastGeneratedPatent", JSON.stringify({
        ideas: data.ideas,
        patentId: data.patentId,
        generatedAt: new Date().toISOString(),
        visitorContact: { name: visitorName, email: visitorEmail },
      }));

      toast({
        title: "Patent Ideas Generated!",
        description: "Your patent ideas have been generated successfully.",
      });

      // Show registration prompt after a short delay
      setTimeout(() => {
        setShowRegistrationPrompt(true);
      }, 2000);
    } catch (error) {
      console.error("Error generating patent:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate patent ideas",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const [showRegistrationPrompt, setShowRegistrationPrompt] = useState(false);

  const handleRegisterNow = () => {
    setLocation("/register");
  };

  const handleContinueAsGuest = () => {
    setShowRegistrationPrompt(false);
  };

  const handleDownloadPDF = () => {
    toast({
      title: "Sign up to download",
      description: "Please create an account to download PDF reports.",
      variant: "default",
    });
    setLocation("/register");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <TopNavbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 dark:from-purple-400 dark:to-blue-400 bg-clip-text text-transparent">
              Try Patent Generator
            </h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Generate AI-powered patent ideas without signing up
          </p>
        </div>

        {!generatedIdeas ? (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Generate Patent Ideas</CardTitle>
              <CardDescription>
                Describe your problem and we'll generate patentable solutions for you
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PatentGeneratorForm 
                onSubmit={handleGenerate} 
                isLoading={isGenerating}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Your Generated Patent Ideas</h2>
              <Button
                variant="outline"
                onClick={() => {
                  setGeneratedIdeas(null);
                  setPatentRequest(null);
                  setVisitorName("");
                  setVisitorEmail("");
                }}
                data-testid="button-generate-another"
              >
                Generate Another
              </Button>
            </div>
            <PatentResults ideas={generatedIdeas} onDownloadPDF={handleDownloadPDF} />
          </div>
        )}
      </main>

      {/* Visitor Contact Modal */}
      <Dialog open={showRegistrationModal} onOpenChange={setShowRegistrationModal}>
        <DialogContent className="sm:max-w-md" data-testid="modal-visitor-contact">
          <DialogHeader>
            <DialogTitle className="text-2xl">One More Step</DialogTitle>
            <DialogDescription className="text-base">
              Please provide your contact information to generate your patent ideas
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="visitor-name">Your Name</Label>
              <Input
                id="visitor-name"
                placeholder="John Doe"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                data-testid="input-visitor-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visitor-email">Email Address</Label>
              <Input
                id="visitor-email"
                type="email"
                placeholder="john@example.com"
                value={visitorEmail}
                onChange={(e) => setVisitorEmail(e.target.value)}
                data-testid="input-visitor-email"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowRegistrationModal(false)}
              className="flex-1"
              data-testid="button-cancel-contact"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitWithContact}
              className="flex-1"
              data-testid="button-submit-contact"
            >
              Generate Ideas
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Registration Prompt Modal */}
      <Dialog open={showRegistrationPrompt} onOpenChange={setShowRegistrationPrompt}>
        <DialogContent className="sm:max-w-lg" data-testid="modal-visitor-prompt">
          <DialogHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
            </div>
            <DialogTitle className="text-2xl text-center">Patent Idea Generated!</DialogTitle>
            <DialogDescription className="text-base text-center pt-2">
              Register to save your patent ideas and access more features like USPTO document generation, prior art search, and batch processing.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <Button
              onClick={handleRegisterNow}
              className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              data-testid="button-register-now"
            >
              <UserPlus className="mr-2 h-5 w-5" />
              Register Now
            </Button>
            <Button
              variant="outline"
              onClick={handleContinueAsGuest}
              className="w-full h-12 text-base"
              data-testid="button-continue-guest"
            >
              Continue as Guest
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <footer className="border-t mt-16 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-muted-foreground">
            PatentHunt.AI • Transforming industry problems into defensible patents • Powered by AI
          </p>
        </div>
      </footer>
    </div>
  );
}
