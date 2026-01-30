import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Lock, Snowflake, ThermometerSun, Flame, Trophy, XCircle, MessageSquare, Search, FileText, HelpCircle, CheckCircle, Clock, Send } from "lucide-react";
import { useRoute } from "wouter";

const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
  expertName: z.string().min(1, "Your name is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

const requestSchema = z.object({
  requestType: z.enum(["prior_art_search", "full_review", "additional_info", "question"]),
  requestDetails: z.string().min(10, "Please provide more details"),
});

type RequestForm = z.infer<typeof requestSchema>;

interface PatentIdea {
  id: string;
  title: string;
  problem: string;
  solution: string;
  marketOpportunity?: string;
  scores?: {
    novelty?: number;
    defensibility?: number;
    speedToClaim?: number;
    marketValue?: string;
    detectability?: number;
  };
  roiScores?: {
    roiScore?: number;
  };
  mvpCost?: string;
  provisionalPatentCost?: string;
}

interface Patent {
  id: string;
  industry: string;
  subdomain: string;
  problem: string;
  status: "cold" | "warm" | "hot" | "won" | "rejected";
  ideas: PatentIdea[];
  generatedAt: string;
}

interface Comment {
  id: string;
  patentId: string;
  ideaId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

interface Request {
  id: string;
  patentId: string;
  ideaId?: string;
  requestType: string;
  requestDetails: string;
  status: string;
  aiResponse?: string;
  sharedWithExpert: boolean;
  createdAt: string;
}

interface SessionData {
  session: { id: string; name: string; createdAt: string };
  patents: Patent[];
  comments: Comment[];
  requests: Request[];
  expertName: string;
}

const StatusBadge = ({ status }: { status: string }) => {
  const config = {
    cold: { label: "New Idea", icon: Snowflake, className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
    warm: { label: "In Review", icon: ThermometerSun, className: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
    hot: { label: "Validated", icon: Flame, className: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
    won: { label: "Filed", icon: Trophy, className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
    rejected: { label: "Rejected", icon: XCircle, className: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200" },
  };

  const { label, icon: Icon, className } = config[status as keyof typeof config] || config.cold;

  return (
    <Badge className={className} data-testid={`badge-status-${status}`}>
      <Icon className="w-3 h-3 mr-1" />
      {label}
    </Badge>
  );
};

export default function ExpertReviewPortal() {
  const [, params] = useRoute("/expert-review/:accessToken");
  const accessToken = params?.accessToken || "";
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [expertName, setExpertName] = useState("");
  const { toast } = useToast();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { password: "", expertName: "" },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const response = await fetch(`/api/expert-review/${accessToken}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Authentication failed");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setIsAuthenticated(true);
      setExpertName(data.expertName);
      toast({ title: "Access Granted", description: `Welcome, ${data.expertName}` });
    },
    onError: (error: Error) => {
      toast({ title: "Access Denied", description: error.message, variant: "destructive" });
    },
  });

  const { data: sessionData, isLoading, refetch } = useQuery<SessionData>({
    queryKey: [`/api/expert-review/${accessToken}/data`],
    enabled: isAuthenticated,
  });

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-primary" />
            </div>
            <CardTitle>Expert Review Portal</CardTitle>
            <CardDescription>
              Enter your password to access the patent review session
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="expertName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your name" data-testid="input-expert-name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" data-testid="input-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loginMutation.isPending}
                  data-testid="button-login"
                >
                  {loginMutation.isPending ? "Verifying..." : "Access Review Portal"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading || !sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-session-name">{sessionData.session.name}</h1>
            <p className="text-sm text-muted-foreground">Expert Review Portal</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Reviewing as: <strong>{expertName}</strong>
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-2">Patent Ideas for Review ({sessionData.patents.length})</h2>
          <p className="text-muted-foreground text-sm">
            Review each patent, update status, add comments, and request additional information.
          </p>
        </div>

        <div className="space-y-6">
          {sessionData.patents.map((patent) => (
            <PatentReviewCard
              key={patent.id}
              patent={patent}
              accessToken={accessToken}
              expertName={expertName}
              comments={sessionData.comments.filter(c => c.patentId === patent.id)}
              requests={sessionData.requests.filter(r => r.patentId === patent.id)}
              onUpdate={() => refetch()}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

function PatentReviewCard({
  patent,
  accessToken,
  expertName,
  comments,
  requests,
  onUpdate,
}: {
  patent: Patent;
  accessToken: string;
  expertName: string;
  comments: Comment[];
  requests: Request[];
  onUpdate: () => void;
}) {
  const { toast } = useToast();
  const [selectedStatus, setSelectedStatus] = useState(patent.status);
  const [commentText, setCommentText] = useState("");
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);

  const requestForm = useForm<RequestForm>({
    resolver: zodResolver(requestSchema),
    defaultValues: { requestType: "question", requestDetails: "" },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: string; reason?: string }) => {
      const response = await fetch(`/api/expert-review/${accessToken}/patents/${patent.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reason }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update status");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Status Updated", description: `Patent status changed to ${selectedStatus}` });
      onUpdate();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const commentMutation = useMutation({
    mutationFn: async ({ ideaId, content }: { ideaId: string; content: string }) => {
      const response = await fetch(`/api/expert-review/${accessToken}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patentId: patent.id, ideaId, content }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add comment");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Comment Added" });
      setCommentText("");
      onUpdate();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const requestMutation = useMutation({
    mutationFn: async (data: RequestForm & { ideaId: string }) => {
      const response = await fetch(`/api/expert-review/${accessToken}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patentId: patent.id, ...data }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit request");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Request Submitted", description: "The admin will review your request" });
      setRequestDialogOpen(false);
      requestForm.reset();
      onUpdate();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleStatusChange = (newStatus: string) => {
    setSelectedStatus(newStatus as Patent["status"]);
    statusMutation.mutate({ status: newStatus });
  };

  const handleSubmitComment = (ideaId: string) => {
    if (!commentText.trim()) return;
    commentMutation.mutate({ ideaId, content: commentText });
  };

  const handleSubmitRequest = (data: RequestForm) => {
    if (!selectedIdeaId) return;
    requestMutation.mutate({ ...data, ideaId: selectedIdeaId });
  };

  return (
    <Card data-testid={`card-patent-${patent.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline">{patent.industry}</Badge>
              <Badge variant="secondary">{patent.subdomain}</Badge>
            </div>
            <CardTitle className="text-lg">{patent.problem}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={patent.status} />
            <Select value={selectedStatus} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-[140px]" data-testid={`select-status-${patent.id}`}>
                <SelectValue placeholder="Update Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cold">Cold - New Idea</SelectItem>
                <SelectItem value="warm">Warm - In Review</SelectItem>
                <SelectItem value="hot">Hot - Validated</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          {patent.ideas.map((idea, index) => (
            <AccordionItem key={idea.id} value={idea.id}>
              <AccordionTrigger className="hover:no-underline" data-testid={`accordion-idea-${idea.id}`}>
                <div className="flex items-center gap-3 text-left">
                  <span className="text-sm font-medium">#{index + 1}</span>
                  <span className="font-semibold">{idea.title}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-5 md:grid-cols-9 gap-2 p-3 bg-muted rounded-lg text-center text-sm">
                    <div>
                      <div className="text-muted-foreground text-xs">Composite</div>
                      <div className="font-bold text-primary">
                        {idea.scores ? Math.round(
                          ((idea.scores.novelty || 0) * 0.35 +
                          (idea.scores.defensibility || 0) * 0.35 +
                          (idea.scores.speedToClaim || 5) * 0.2 +
                          Math.min(10, parseFloat((idea.scores.marketValue || "$0").replace(/[^0-9.]/g, '')) / 10) * 0.1) * 10
                        ) : "N/A"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground text-xs">Novelty</div>
                      <div className="font-bold">{idea.scores?.novelty || "N/A"}/10</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground text-xs">Defensibility</div>
                      <div className="font-bold">{idea.scores?.defensibility || "N/A"}/10</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground text-xs">Speed</div>
                      <div className="font-bold">{idea.scores?.speedToClaim || "N/A"}/10</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground text-xs">Detectability</div>
                      <div className="font-bold">{idea.scores?.detectability || "N/A"}</div>
                    </div>
                    <div className="hidden md:block">
                      <div className="text-muted-foreground text-xs">Market Value</div>
                      <div className="font-bold text-blue-600">{idea.scores?.marketValue || "N/A"}</div>
                    </div>
                    <div className="hidden md:block">
                      <div className="text-muted-foreground text-xs">ROI Score</div>
                      <div className="font-bold">{idea.roiScores?.roiScore || "N/A"}</div>
                    </div>
                    <div className="hidden md:block">
                      <div className="text-muted-foreground text-xs">MVP Cost</div>
                      <div className="font-bold">{idea.mvpCost || "N/A"}</div>
                    </div>
                    <div className="hidden md:block">
                      <div className="text-muted-foreground text-xs">Patent Cost</div>
                      <div className="font-bold">{idea.provisionalPatentCost || "N/A"}</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium">Problem</h4>
                    <p className="text-sm text-muted-foreground">{idea.problem}</p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium">Solution</h4>
                    <p className="text-sm text-muted-foreground">{idea.solution}</p>
                  </div>

                  {idea.marketOpportunity && (
                    <div className="space-y-2">
                      <h4 className="font-medium">Market Opportunity</h4>
                      <p className="text-sm text-muted-foreground">{idea.marketOpportunity}</p>
                    </div>
                  )}

                  <div className="border-t pt-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Comments ({comments.filter(c => c.ideaId === idea.id).length})
                      </h4>
                      <Dialog open={requestDialogOpen && selectedIdeaId === idea.id} onOpenChange={(open) => {
                        setRequestDialogOpen(open);
                        if (open) setSelectedIdeaId(idea.id);
                      }}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" data-testid={`button-request-${idea.id}`}>
                            <HelpCircle className="w-4 h-4 mr-2" />
                            Request Info
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Request Additional Information</DialogTitle>
                            <DialogDescription>
                              Submit a request for prior art search, full review, or ask questions
                            </DialogDescription>
                          </DialogHeader>
                          <Form {...requestForm}>
                            <form onSubmit={requestForm.handleSubmit(handleSubmitRequest)} className="space-y-4">
                              <FormField
                                control={requestForm.control}
                                name="requestType"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Request Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                      <FormControl>
                                        <SelectTrigger data-testid="select-request-type">
                                          <SelectValue placeholder="Select request type" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="prior_art_search">
                                          <div className="flex items-center gap-2">
                                            <Search className="w-4 h-4" />
                                            Prior Art Search
                                          </div>
                                        </SelectItem>
                                        <SelectItem value="full_review">
                                          <div className="flex items-center gap-2">
                                            <FileText className="w-4 h-4" />
                                            Full Patent Review
                                          </div>
                                        </SelectItem>
                                        <SelectItem value="additional_info">
                                          <div className="flex items-center gap-2">
                                            <HelpCircle className="w-4 h-4" />
                                            Additional Information
                                          </div>
                                        </SelectItem>
                                        <SelectItem value="question">
                                          <div className="flex items-center gap-2">
                                            <MessageSquare className="w-4 h-4" />
                                            Question
                                          </div>
                                        </SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={requestForm.control}
                                name="requestDetails"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Details</FormLabel>
                                    <FormControl>
                                      <Textarea
                                        placeholder="Describe what you need..."
                                        className="min-h-[100px]"
                                        data-testid="textarea-request-details"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <DialogFooter>
                                <Button type="submit" disabled={requestMutation.isPending} data-testid="button-submit-request">
                                  {requestMutation.isPending ? "Submitting..." : "Submit Request"}
                                </Button>
                              </DialogFooter>
                            </form>
                          </Form>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {comments.filter(c => c.ideaId === idea.id).length > 0 && (
                      <div className="space-y-2">
                        {comments.filter(c => c.ideaId === idea.id).map((comment) => (
                          <div key={comment.id} className="bg-muted p-3 rounded-lg">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium text-sm">{comment.authorName}</span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(comment.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm">{comment.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {requests.filter(r => r.ideaId === idea.id).length > 0 && (
                      <div className="space-y-2">
                        <h5 className="text-sm font-medium">Your Requests</h5>
                        {requests.filter(r => r.ideaId === idea.id).map((request) => (
                          <div key={request.id} className="border rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={request.status === "approved" ? "default" : "secondary"}>
                                {request.status === "pending" && <Clock className="w-3 h-3 mr-1" />}
                                {request.status === "approved" && <CheckCircle className="w-3 h-3 mr-1" />}
                                {request.status}
                              </Badge>
                              <span className="text-sm capitalize">{request.requestType.replace(/_/g, ' ')}</span>
                            </div>
                            <p className="text-sm text-muted-foreground">{request.requestDetails}</p>
                            {request.sharedWithExpert && request.aiResponse && (
                              <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
                                <p className="text-sm font-medium text-green-800 dark:text-green-200 mb-1">Response:</p>
                                <p className="text-sm whitespace-pre-wrap">{request.aiResponse}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Add a comment..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        className="flex-1"
                        data-testid={`textarea-comment-${idea.id}`}
                      />
                      <Button
                        onClick={() => handleSubmitComment(idea.id)}
                        disabled={!commentText.trim() || commentMutation.isPending}
                        data-testid={`button-submit-comment-${idea.id}`}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}
