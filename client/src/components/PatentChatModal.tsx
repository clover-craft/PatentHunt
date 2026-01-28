import { useState, useRef, useEffect } from "react";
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
import { Send, Loader2, Bot, User, Sparkles, Search, Lightbulb, FileText } from "lucide-react";

interface PatentIdea {
  id: string;
  title: string;
  problem: string;
  solution: string;
  scores: {
    novelty: number | string;
    defensibility: number | string;
    marketValue: string;
  };
  claims?: {
    method?: string;
    device?: string;
    system?: string;
  };
  risks?: string[];
  nextSteps?: string[];
  roi?: string;
  mvpCost?: string;
  mvpTimeframe?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface PatentChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idea: PatentIdea | null;
  patentId?: string;
}

const quickPrompts = [
  { icon: Search, label: "Research competitors", prompt: "Research the main competitors and existing solutions in this space. What are the key players doing?" },
  { icon: Lightbulb, label: "Improve novelty", prompt: "How can I improve the novelty of this patent idea? What unique angles could strengthen it?" },
  { icon: FileText, label: "Prior art gaps", prompt: "What are the potential gaps in prior art that this invention could exploit?" },
  { icon: Sparkles, label: "Market opportunities", prompt: "What are the market opportunities and potential licensing targets for this patent?" },
];

export function PatentChatModal({ open, onOpenChange, idea, patentId }: PatentChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Reset chat when modal opens with a new idea
  useEffect(() => {
    if (open && idea) {
      setMessages([]);
      setStreamingMessage("");
      setInputValue("");
    }
  }, [open, idea?.id]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, streamingMessage]);

  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || inputValue.trim();
    if (!text || !idea || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);
    setStreamingMessage("");

    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/patent-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patentId,
          idea,
          message: text,
          conversationHistory: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error("Failed to get AI response");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";
      let buffer = "";
      let streamComplete = false;

      // Helper function to parse an SSE event and extract data
      const parseSSEEvent = (eventText: string): { content?: string; done?: boolean; error?: string } | null => {
        const lines = eventText.split("\n");
        let dataValue = "";
        
        // Per SSE spec, concatenate all data: lines (with newlines between them)
        for (const rawLine of lines) {
          // Trim trailing \r for CRLF compatibility
          const line = rawLine.replace(/\r$/, "");
          if (line.startsWith("data:")) {
            // Extract value after "data:" (with or without space)
            const value = line.startsWith("data: ") ? line.slice(6) : line.slice(5);
            if (dataValue) {
              dataValue += "\n" + value;
            } else {
              dataValue = value;
            }
          }
        }
        
        if (!dataValue.trim()) return null;
        
        try {
          return JSON.parse(dataValue);
        } catch (e) {
          console.warn("SSE JSON parse error:", e, "data:", dataValue.substring(0, 100));
          return null;
        }
      };

      // Helper to find event boundary (supports both LF and CRLF)
      const findEventEnd = (buf: string): { index: number; length: number } | null => {
        const lfIndex = buf.indexOf("\n\n");
        const crlfIndex = buf.indexOf("\r\n\r\n");
        
        if (lfIndex === -1 && crlfIndex === -1) return null;
        if (lfIndex === -1) return { index: crlfIndex, length: 4 };
        if (crlfIndex === -1) return { index: lfIndex, length: 2 };
        
        // Return whichever comes first
        return lfIndex < crlfIndex 
          ? { index: lfIndex, length: 2 }
          : { index: crlfIndex, length: 4 };
      };

      if (reader) {
        while (!streamComplete) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;

          // Process complete SSE events
          let eventBoundary;
          while ((eventBoundary = findEventEnd(buffer)) !== null) {
            const eventText = buffer.slice(0, eventBoundary.index);
            buffer = buffer.slice(eventBoundary.index + eventBoundary.length);
            
            const data = parseSSEEvent(eventText);
            if (data) {
              if (data.content) {
                fullResponse += data.content;
                setStreamingMessage(fullResponse);
              }
              if (data.done) {
                streamComplete = true;
                // Continue processing any remaining events in buffer before exiting
              }
              if (data.error) {
                throw new Error(data.error);
              }
            }
          }
        }

        // Process any remaining data in buffer after stream ends
        if (buffer.trim()) {
          const data = parseSSEEvent(buffer);
          if (data && data.content) {
            fullResponse += data.content;
          }
        }
      }

      // Add assistant message
      if (fullResponse) {
        const assistantMessage: ChatMessage = {
          id: `msg-${Date.now()}`,
          role: "assistant",
          content: fullResponse,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      console.error("Chat error:", err);
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        role: "assistant",
        content: "I apologize, but I encountered an error processing your request. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setStreamingMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!idea) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl h-[80vh] flex flex-col p-0" data-testid="modal-patent-chat">
        <DialogHeader className="px-6 py-4 border-b shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            AI Research Assistant
          </DialogTitle>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              {idea.title}
            </Badge>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea ref={scrollAreaRef} className="flex-1 px-6">
            <div className="py-4 space-y-4">
              {/* Welcome message */}
              {messages.length === 0 && !streamingMessage && (
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 space-y-2">
                      <p className="text-sm leading-relaxed">
                        Hi! I'm your AI research assistant for <strong>{idea.title}</strong>. 
                        I can help you research competitors, explore prior art, find market opportunities, 
                        and answer any questions about this patent idea.
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Try one of these quick prompts or ask me anything:
                      </p>
                    </div>
                  </div>

                  {/* Quick prompt buttons */}
                  <div className="grid grid-cols-2 gap-2 ml-11">
                    {quickPrompts.map((prompt, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        className="justify-start text-left h-auto py-2 px-3"
                        onClick={() => handleSendMessage(prompt.prompt)}
                        data-testid={`button-quick-prompt-${index}`}
                      >
                        <prompt.icon className="h-4 w-4 mr-2 shrink-0" />
                        <span className="text-xs">{prompt.label}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat messages */}
              {messages.map((message) => (
                <div key={message.id} className="flex gap-3">
                  <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    message.role === "user" 
                      ? "bg-secondary" 
                      : "bg-primary/10"
                  }`}>
                    {message.role === "user" ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}

              {/* Streaming message */}
              {streamingMessage && (
                <div className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {streamingMessage}
                      <span className="inline-block w-2 h-4 bg-primary/50 animate-pulse ml-1" />
                    </p>
                  </div>
                </div>
              )}

              {/* Loading indicator */}
              {isLoading && !streamingMessage && (
                <div className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Researching...</span>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Input area */}
          <div className="shrink-0 border-t p-4 bg-background">
            <div className="flex gap-2">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything about this patent idea..."
                className="min-h-[44px] max-h-32 resize-none"
                disabled={isLoading}
                data-testid="input-chat-message"
              />
              <Button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isLoading}
                size="icon"
                className="shrink-0"
                data-testid="button-send-message"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
