import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Loader2, Linkedin, Sparkles, User, Briefcase, GraduationCap } from "lucide-react";
import { useLocation } from "wouter";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function LinkedInImport() {
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [numIdeas, setNumIdeas] = useState(5);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleAnalyze = async () => {
    if (!linkedinUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a LinkedIn profile URL",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await apiRequest("POST", "/api/linkedin/analyze", {
        linkedinUrl: linkedinUrl.trim(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to analyze profile");
      }

      const data = await response.json();
      setProfileData(data.profileData);
      setAnalysis(data.analysis);

      toast({
        title: "Profile Analyzed!",
        description: `Found ${data.profileData.experiences?.length || 0} work experiences`,
      });
    } catch (error: any) {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze LinkedIn profile",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGeneratePatents = async () => {
    if (!linkedinUrl.trim()) {
      toast({
        title: "URL Required",
        description: "Please enter a LinkedIn profile URL",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    try {
      const response = await apiRequest("POST", "/api/linkedin/generate-patents", {
        linkedinUrl: linkedinUrl.trim(),
        numIdeas,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to generate patents");
      }

      const data = await response.json();

      toast({
        title: "Patents Generated!",
        description: `Generated ${numIdeas} patent ideas from ${data.profileSummary.name}'s profile`,
      });

      setTimeout(() => {
        setLocation("/dashboard");
      }, 2000);
    } catch (error: any) {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate patents from LinkedIn profile",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Linkedin className="w-8 h-8 text-blue-600" />
          <div>
            <CardTitle className="text-2xl">LinkedIn Profile to Patents</CardTitle>
            <CardDescription className="text-base">
              Analyze a LinkedIn profile to automatically identify industry problems and generate patent ideas
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            Our AI will analyze the person's career history, expertise, and industry to identify valuable patent opportunities specific to their domain.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="linkedin-url">LinkedIn Profile URL</Label>
            <Input
              id="linkedin-url"
              data-testid="input-linkedin-url"
              placeholder="https://www.linkedin.com/in/username/"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              disabled={isAnalyzing || isGenerating}
            />
            <p className="text-sm text-muted-foreground">
              Example: https://www.linkedin.com/in/williamhgates/
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="num-ideas">Number of Patent Ideas (1-5)</Label>
            <Input
              id="num-ideas"
              data-testid="input-num-ideas"
              type="number"
              min="1"
              max="5"
              value={numIdeas}
              onChange={(e) => setNumIdeas(Math.min(5, Math.max(1, parseInt(e.target.value) || 1)))}
              disabled={isAnalyzing || isGenerating}
            />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handleAnalyze}
              disabled={isAnalyzing || isGenerating || !linkedinUrl.trim()}
              variant="outline"
              className="flex-1"
              data-testid="button-analyze-profile"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <User className="w-4 h-4 mr-2" />
                  Analyze Profile
                </>
              )}
            </Button>

            <Button
              onClick={handleGeneratePatents}
              disabled={isAnalyzing || isGenerating || !linkedinUrl.trim()}
              className="flex-1"
              data-testid="button-generate-from-linkedin"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Patents
                </>
              )}
            </Button>
          </div>
        </div>

        {profileData && analysis && (
          <div className="space-y-4 pt-4 border-t">
            <div className="space-y-3">
              <h3 className="font-semibold text-lg">Profile Summary</h3>
              
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 mt-1 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{profileData.fullName}</p>
                    <p className="text-sm text-muted-foreground">{profileData.headline}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm">
                    {profileData.experiences?.length || 0} work experience{(profileData.experiences?.length || 0) !== 1 ? 's' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm">
                    {profileData.educations?.length || 0} education{(profileData.educations?.length || 0) !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">AI Analysis</h3>
              <div className="bg-muted p-4 rounded-md space-y-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Industry</p>
                  <p className="font-medium">{analysis.industry}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Subdomain</p>
                  <p className="font-medium">{analysis.subdomain}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Identified Problem</p>
                  <p className="text-sm">{analysis.problem}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Why This Problem?</p>
                  <p className="text-sm text-muted-foreground">{analysis.analysis}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
