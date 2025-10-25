import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Code2, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface USPTOFormatModalProps {
  isOpen: boolean;
  onClose: () => void;
  patentId: string;
  ideaId: string;
  profileId: string;
}

export function USPTOFormatModal({
  isOpen,
  onClose,
  patentId,
  ideaId,
  profileId
}: USPTOFormatModalProps) {
  const [generating, setGenerating] = useState<"pdf" | "script" | null>(null);

  const handleGeneratePDF = async () => {
    setGenerating("pdf");
    
    try {
      toast({
        title: "Generating USPTO Documents",
        description: "AI is creating your provisional patent application package...",
      });

      const response = await fetch(`/api/patents/${patentId}/ideas/${ideaId}/generate-uspto`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ profileId }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate USPTO documents");
      }

      // Download the ZIP file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = response.headers.get("Content-Disposition")?.split("filename=")[1] || "USPTO_PACKAGE.zip";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "USPTO Package Ready",
        description: "Your provisional patent application has been downloaded",
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate USPTO documents",
        variant: "destructive",
      });
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateScript = async () => {
    setGenerating("script");
    
    try {
      toast({
        title: "Generating Google Apps Script",
        description: "Creating your USPTO patent document generator script...",
      });

      const response = await fetch(`/api/patents/${patentId}/ideas/${ideaId}/generate-google-script`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ profileId }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate Google Apps Script");
      }

      // Download the script file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = response.headers.get("Content-Disposition")?.split("filename=")[1] || "patent_generator.gs";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Script Generated Successfully",
        description: "Your Google Apps Script has been downloaded. Open script.google.com to run it.",
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate script",
        variant: "destructive",
      });
    } finally {
      setGenerating(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose USPTO Document Format</DialogTitle>
          <DialogDescription>
            Select how you'd like to generate your provisional patent application documents
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 md:grid-cols-2 mt-4">
          <Card
            className="cursor-pointer hover-elevate transition-all"
            onClick={() => !generating && handleGeneratePDF()}
            data-testid="card-pdf-format"
          >
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-md">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-lg">PDF Package</CardTitle>
              </div>
              <CardDescription className="text-sm space-y-2">
                <p>Get a complete ZIP file containing:</p>
                <ul className="list-disc list-inside text-xs space-y-1 mt-2">
                  <li>Cover Sheet (PDF)</li>
                  <li>Application Data Sheet (PDF)</li>
                  <li>Specification (PDF)</li>
                  <li>Drawings (PDF)</li>
                  <li>Declaration (PDF)</li>
                  <li>Combined Package (PDF)</li>
                </ul>
                <p className="text-xs pt-2">Ready to file with USPTO EFS-Web</p>
              </CardDescription>
              <div className="pt-2">
                <Button
                  variant="default"
                  className="w-full"
                  disabled={generating !== null}
                  data-testid="button-generate-pdf"
                >
                  {generating === "pdf" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Generate PDF Package
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
          </Card>

          <Card
            className="cursor-pointer hover-elevate transition-all"
            onClick={() => !generating && handleGenerateScript()}
            data-testid="card-script-format"
          >
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent/10 rounded-md">
                  <Code2 className="h-6 w-6 text-accent-foreground" />
                </div>
                <CardTitle className="text-lg">Google Apps Script</CardTitle>
              </div>
              <CardDescription className="text-sm space-y-2">
                <p>Get a Google Apps Script that:</p>
                <ul className="list-disc list-inside text-xs space-y-1 mt-2">
                  <li>Creates formatted Google Doc</li>
                  <li>Times New Roman, double-spaced</li>
                  <li>Numbered paragraphs [0001], [0002]...</li>
                  <li>20 patent claims (3 independent)</li>
                  <li>7+ figure descriptions</li>
                  <li>3 example embodiments</li>
                </ul>
                <p className="text-xs pt-2">Run on script.google.com to generate doc</p>
              </CardDescription>
              <div className="pt-2">
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled={generating !== null}
                  data-testid="button-generate-script"
                >
                  {generating === "script" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Code2 className="mr-2 h-4 w-4" />
                      Generate Google Script
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
          </Card>
        </div>

        <div className="mt-4 text-center">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={generating !== null}
            data-testid="button-cancel-format"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}