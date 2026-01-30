import { useState, useRef, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileText, Sparkles, Save, RefreshCw, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PatentIdea {
  id: string;
  title: string;
  problem: string;
  solution: string;
  marketOpportunity?: string;
  claims?: {
    method?: string;
    device?: string;
    system?: string;
  };
  risks?: string[];
  nextSteps?: string[];
  draft?: string;
  draftGeneratedAt?: string;
}

interface PatentDraftModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: PatentIdea | null;
  patentId: string;
  onDraftUpdated?: () => void;
}

export function PatentDraftModal({ open, onOpenChange, idea, patentId, onDraftUpdated }: PatentDraftModalProps) {
  const [draft, setDraft] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Save draft mutation
  const saveDraftMutation = useMutation({
    mutationFn: async (draftContent: string) => {
      return apiRequest("PUT", `/api/patents/${patentId}/ideas/${idea?.id}/draft`, { draft: draftContent });
    },
    onSuccess: () => {
      setHasUnsavedChanges(false);
      toast({
        title: "Draft Saved",
        description: "Your patent draft has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/patents', patentId] });
      onDraftUpdated?.();
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save the draft. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Load existing draft when modal opens
  useEffect(() => {
    if (open && idea) {
      setDraft(idea.draft || "");
      setStreamingContent("");
      setHasUnsavedChanges(false);
    }
  }, [open, idea?.id, idea?.draft]);

  // Scroll to bottom when streaming
  useEffect(() => {
    if (scrollAreaRef.current && streamingContent) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [streamingContent]);

  const handleGenerateDraft = async () => {
    if (!idea || isGenerating) return;

    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsGenerating(true);
    setStreamingContent("");

    try {
      const response = await fetch(`/api/patents/${patentId}/ideas/${idea.id}/generate-draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to generate draft");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let buffer = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullContent += data.content;
                setStreamingContent(fullContent);
              }
              if (data.done) {
                setDraft(fullContent);
                setStreamingContent("");
                setHasUnsavedChanges(false);
                toast({
                  title: "Draft Generated",
                  description: "Your patent draft has been generated and saved.",
                });
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              if (line.slice(6).trim()) {
                console.error("Failed to parse SSE data:", line);
              }
            }
          }
        }
      }
    } catch (error: any) {
      if (error.name !== "AbortError") {
        toast({
          title: "Generation Failed",
          description: "Failed to generate the patent draft. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    setHasUnsavedChanges(true);
  };

  const handleSave = () => {
    if (draft) {
      saveDraftMutation.mutate(draft);
    }
  };

  const handleClose = (open: boolean) => {
    if (!open && hasUnsavedChanges) {
      if (window.confirm("You have unsaved changes. Are you sure you want to close?")) {
        onOpenChange(false);
      }
    } else {
      onOpenChange(open);
    }
  };

  if (!idea) return null;

  const displayContent = isGenerating ? streamingContent : draft;
  const hasDraft = !!draft || !!streamingContent;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-0">
        <DialogHeader className="shrink-0 px-6 py-4 border-b">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-xl font-semibold truncate">
                Patent Draft: {idea.title}
              </DialogTitle>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  <FileText className="mr-1 h-3 w-3" />
                  Full Application Draft
                </Badge>
                {idea.draftGeneratedAt && (
                  <Badge variant="secondary" className="text-xs">
                    Generated: {new Date(idea.draftGeneratedAt).toLocaleDateString()}
                  </Badge>
                )}
                {hasUnsavedChanges && (
                  <Badge variant="destructive" className="text-xs">
                    Unsaved Changes
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              {hasDraft && !isGenerating && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateDraft}
                  data-testid="button-regenerate-draft"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Regenerate
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleSave}
                disabled={!hasUnsavedChanges || saveDraftMutation.isPending}
                data-testid="button-save-draft"
              >
                {saveDraftMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    Save Draft
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex flex-col overflow-hidden">
          {!hasDraft && !isGenerating ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              <div className="text-center max-w-md">
                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Draft Yet</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Generate a complete patent application draft from this idea. 
                  The AI will create a USPTO-compliant document with all standard sections including 
                  background, detailed description, claims, and abstract.
                </p>
                <Button 
                  onClick={handleGenerateDraft} 
                  size="lg"
                  data-testid="button-generate-draft"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Full Patent Draft
                </Button>
              </div>
            </div>
          ) : (
            <>
              {isGenerating && (
                <div className="shrink-0 px-6 py-3 bg-primary/10 border-b flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-sm font-medium">Generating patent draft...</span>
                </div>
              )}
              
              <ScrollArea className="flex-1" ref={scrollAreaRef}>
                <div className="p-6">
                  {isGenerating ? (
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-transparent p-0 border-0">
                        {streamingContent}
                        <span className="inline-block w-2 h-4 bg-primary/50 animate-pulse ml-1" />
                      </pre>
                    </div>
                  ) : (
                    <Textarea
                      value={draft}
                      onChange={(e) => handleDraftChange(e.target.value)}
                      className="min-h-[60vh] font-mono text-sm resize-none border-0 focus-visible:ring-0 p-0"
                      placeholder="Your patent draft will appear here..."
                      data-testid="textarea-draft-content"
                    />
                  )}
                </div>
              </ScrollArea>

              {!isGenerating && hasDraft && (
                <div className="shrink-0 px-6 py-3 border-t bg-muted/50 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>Draft ready for review and editing</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Edit the draft above, then save your changes before generating USPTO documents.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
