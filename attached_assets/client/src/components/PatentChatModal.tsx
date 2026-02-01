import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Send, Loader2, Bot, User, Sparkles, Search, Lightbulb, FileText, History, MessageSquare, Trash2, Expand, Building2, FileEdit } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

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

interface PersistedChatMessage {
  id: string;
  patentId: string;
  ideaId: string;
  role: "user" | "assistant";
  content: string;
  userId: string | null;
  userName: string | null;
  createdAt: string;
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
  { icon: Expand, label: "Expand patent scope", prompt: "Can this patent be expanded? What additional claims, variations, or applications could broaden its coverage?" },
  { icon: Building2, label: "Interested companies", prompt: "What companies would be interested in licensing or acquiring this patent? Who are the potential buyers or partners?" },
  { icon: FileEdit, label: "Draft patent claims", prompt: "Write the patent claims for this invention. Include independent claims and dependent claims following USPTO format." },
];

export function PatentChatModal({ open, onOpenChange, idea, patentId }: PatentChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "history">("chat");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();

  // Query for persisted chat history
  const { data: chatHistory = [], isLoading: isLoadingHistory, refetch: refetchHistory } = useQuery<PersistedChatMessage[]>({
    queryKey: ['/api/patents', patentId, 'ideas', idea?.id, 'chat-history'],
    enabled: open && !!patentId && !!idea?.id,
    staleTime: 30000,
  });

  // Mutation to save a chat message
  const saveChatMutation = useMutation({
    mutationFn: async (data: { role: "user" | "assistant"; content: string }) => {
      return apiRequest("POST", `/api/patents/${patentId}/ideas/${idea?.id}/chat-history`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patents', patentId, 'ideas', idea?.id, 'chat-history'] });
    },
  });

  // Mutation to clear chat history
  const clearHistoryMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/patents/${patentId}/ideas/${idea?.id}/chat-history`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/patents', patentId, 'ideas', idea?.id, 'chat-history'] });
      setMessages([]);
    },
  });

  // Track current idea to detect changes
  const currentIdeaIdRef = useRef<string | null>(null);

  // Reset chat when idea changes (including when modal opens with different idea)
  useEffect(() => {
    if (idea?.id !== currentIdeaIdRef.current) {
      // Clear messages immediately when switching to a different idea
      setMessages([]);
      setStreamingMessage("");
      setInputValue("");
      currentIdeaIdRef.current = idea?.id || null;
    }
  }, [idea?.id]);

  // Load chat history when modal opens or idea changes
  useEffect(() => {
    if (open && idea && chatHistory.length > 0) {
      // Convert persisted messages to ChatMessage format for display
      const loadedMessages: ChatMessage[] = chatHistory.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.createdAt),
      }));
      setMessages(loadedMessages);
    } else if (open && idea && chatHistory.length === 0) {
      // Explicitly clear messages if this idea has no history
      setMessages([]);
    }
  }, [open, idea?.id, chatHistory]);

  // Reset UI state when modal opens with a new idea
  useEffect(() => {
    if (open && idea) {
      setActiveTab("chat");
      // Refetch history when opening
      refetchHistory();
    }
  }, [open, idea?.id, refetchHistory]);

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

    // Save user message to database (fire and forget)
    if (patentId) {
      saveChatMutation.mutate({ role: "user", content: text });
    }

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
        
        // Save assistant message to database
        if (patentId) {
          saveChatMutation.mutate({ role: "assistant", content: fullResponse });
        }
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
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              AI Research Assistant
            </DialogTitle>
            <div className="flex items-center gap-2">
              {chatHistory.length > 0 && (
                <Badge variant="outline" className="text-xs">
                  <History className="h-3 w-3 mr-1" />
                  {chatHistory.length} messages saved
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 mt-2">
            <Badge variant="secondary" className="text-xs">
              {idea.title}
            </Badge>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "chat" | "history")} className="h-8">
              <TabsList className="h-8">
                <TabsTrigger value="chat" className="text-xs h-7 px-3" data-testid="tab-chat">
                  <MessageSquare className="h-3 w-3 mr-1" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="history" className="text-xs h-7 px-3" data-testid="tab-history">
                  <History className="h-3 w-3 mr-1" />
                  History
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {activeTab === "chat" && (
          <>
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

          {/* Input area - only show on chat tab */}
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
          </>
          )}

          {/* History Tab Content */}
          {activeTab === "history" && (
            <ScrollArea className="flex-1 px-6">
              <div className="py-4 space-y-4">
                {isLoadingHistory && (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                )}
                
                {!isLoadingHistory && chatHistory.length === 0 && (
                  <div className="text-center py-8">
                    <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">No conversation history yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Start a conversation and it will be saved automatically.
                    </p>
                  </div>
                )}

                {!isLoadingHistory && chatHistory.length > 0 && (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-sm text-muted-foreground">
                        {chatHistory.length} messages in research history
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => clearHistoryMutation.mutate()}
                        disabled={clearHistoryMutation.isPending}
                        className="text-destructive hover:text-destructive"
                        data-testid="button-clear-history"
                      >
                        {clearHistoryMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        ) : (
                          <Trash2 className="h-3 w-3 mr-1" />
                        )}
                        Clear History
                      </Button>
                    </div>

                    {chatHistory.map((msg) => (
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
                        <div className="flex-1">
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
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
                  </>
                )}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
