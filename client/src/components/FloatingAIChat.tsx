import { useState, useRef, useEffect, createContext, useContext } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, User, Send, Loader2, X, MessageCircle, Minimize2, Maximize2 } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIChatContextType {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  isMinimized: boolean;
  setIsMinimized: (minimized: boolean) => void;
}

const AIChatContext = createContext<AIChatContextType | null>(null);

export function AIChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I'm your AI Patent Assistant. I can help you with patent strategy, USPTO guidelines, prior art research, and intellectual property questions. How can I assist you today?",
    },
  ]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  return (
    <AIChatContext.Provider value={{ messages, setMessages, isOpen, setIsOpen, isMinimized, setIsMinimized }}>
      {children}
    </AIChatContext.Provider>
  );
}

export function useAIChat() {
  const context = useContext(AIChatContext);
  if (!context) {
    throw new Error("useAIChat must be used within an AIChatProvider");
  }
  return context;
}

interface FloatingAIChatProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function FloatingAIChat({ isOpen: controlledOpen, onClose }: FloatingAIChatProps = {}) {
  const context = useContext(AIChatContext);
  
  // Use controlled props if provided, otherwise fall back to context
  const messages = context?.messages ?? [];
  const setMessages = context?.setMessages ?? (() => {});
  const contextOpen = context?.isOpen ?? false;
  const setContextOpen = context?.setIsOpen ?? (() => {});
  const isMinimized = context?.isMinimized ?? false;
  const setIsMinimized = context?.setIsMinimized ?? (() => {});
  
  // Use controlled open state if provided
  const isOpen = controlledOpen !== undefined ? controlledOpen : contextOpen;
  const setIsOpen = onClose ? (open: boolean) => { if (!open) onClose(); } : setContextOpen;
  
  const [input, setInput] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [localMessages, setLocalMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I'm your AI Patent Assistant. I can help you with patent strategy, USPTO guidelines, prior art research, and intellectual property questions. How can I assist you today?",
    },
  ]);
  
  // Use context messages if available, otherwise use local state
  const activeMessages = context ? messages : localMessages;
  const setActiveMessages = context ? setMessages : setLocalMessages;

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/ai/chat", {
        message,
        history: activeMessages,
      });
      return response.json();
    },
    onSuccess: (data: { response: string }) => {
      setActiveMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ]);
    },
    onError: () => {
      setActiveMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I encountered an error. Please try again." },
      ]);
    },
  });

  const handleSendMessage = () => {
    if (!input.trim() || chatMutation.isPending) return;

    const userMessage = input.trim();
    setActiveMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setInput("");
    chatMutation.mutate(userMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [activeMessages]);

  // When not open, return nothing (header button controls opening)
  if (!isOpen) {
    return null;
  }

  if (isMinimized) {
    return (
      <div className="fixed top-[200px] right-[200px] z-50">
        <Card className="w-72 shadow-2xl bg-background/80 backdrop-blur-xl border border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3 px-4 border-b border-border/50 cursor-pointer" onClick={() => setIsMinimized(false)} data-testid="header-chat-minimized">
            <div className="flex items-center gap-2">
              <div className="p-1 bg-primary rounded-full">
                <Bot className="h-3 w-3 text-primary-foreground" />
              </div>
              <CardTitle className="text-sm">AI Assistant</CardTitle>
              {activeMessages.length > 1 && (
                <span className="text-xs text-muted-foreground">({activeMessages.length - 1} messages)</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMinimized(false);
                }}
                data-testid="button-maximize-chat"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                }}
                data-testid="button-close-chat-minimized"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <Card className="fixed top-[200px] right-[200px] w-96 h-[500px] shadow-2xl z-50 flex flex-col bg-background/80 backdrop-blur-xl border border-border/50">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3 px-4 border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary rounded-full">
            <Bot className="h-4 w-4 text-primary-foreground" />
          </div>
          <CardTitle className="text-base">AI Assistant</CardTitle>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsMinimized(true)}
            data-testid="button-minimize-chat"
          >
            <Minimize2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setIsOpen(false)}
            data-testid="button-close-chat"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            {activeMessages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
                data-testid={`message-${message.role}-${index}`}
              >
                {message.role === "assistant" && (
                  <div className="p-1.5 bg-primary rounded-full h-7 w-7 flex items-center justify-center flex-shrink-0">
                    <Bot className="h-3.5 w-3.5 text-primary-foreground" />
                  </div>
                )}
                <div
                  className={`rounded-lg px-3 py-2 max-w-[80%] ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
                {message.role === "user" && (
                  <div className="p-1.5 bg-primary rounded-full h-7 w-7 flex items-center justify-center flex-shrink-0">
                    <User className="h-3.5 w-3.5 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex gap-3 justify-start">
                <div className="p-1.5 bg-primary rounded-full h-7 w-7 flex items-center justify-center flex-shrink-0">
                  <Bot className="h-3.5 w-3.5 text-primary-foreground" />
                </div>
                <div className="rounded-lg px-3 py-2 bg-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
        <div className="p-3 border-t">
          <div className="flex gap-2">
            <Input
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={chatMutation.isPending}
              className="text-sm"
              data-testid="input-chat-message"
            />
            <Button
              size="icon"
              onClick={handleSendMessage}
              disabled={!input.trim() || chatMutation.isPending}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
