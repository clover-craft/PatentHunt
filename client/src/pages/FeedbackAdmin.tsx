import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { type Feedback } from "@shared/schema";
import { Loader2, CheckCircle, MessageSquare, Calendar, User, Mail } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

export default function FeedbackAdmin() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "reviewed" | "resolved">("all");

  const { data: feedbackList, isLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/feedback"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, reviewed }: { id: string; reviewed: boolean }) => {
      await apiRequest("PATCH", `/api/feedback/${id}`, { reviewed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      toast({
        title: "Status Updated",
        description: "Feedback status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update feedback status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getViabilityBadgeColor = (viability: string) => {
    switch (viability) {
      case "viable":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "not-viable":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "needs-modification":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      default:
        return "";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "reviewed":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      case "resolved":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
      default:
        return "";
    }
  };

  const filteredFeedback = feedbackList?.filter((feedback) => {
    if (statusFilter === "all") return true;
    return feedback.status === statusFilter;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
              <p className="text-muted-foreground">Loading feedback...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold mb-2" data-testid="text-page-title">Expert Feedback Review</h1>
            <p className="text-muted-foreground break-words">
              Review and manage subject expert feedback on patent ideas
            </p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button
            variant={statusFilter === "all" ? "default" : "outline"}
            onClick={() => setStatusFilter("all")}
            data-testid="button-filter-all"
          >
            All ({feedbackList?.length || 0})
          </Button>
          <Button
            variant={statusFilter === "pending" ? "default" : "outline"}
            onClick={() => setStatusFilter("pending")}
            data-testid="button-filter-pending"
          >
            Pending ({feedbackList?.filter(f => f.status === "pending").length || 0})
          </Button>
          <Button
            variant={statusFilter === "reviewed" ? "default" : "outline"}
            onClick={() => setStatusFilter("reviewed")}
            data-testid="button-filter-reviewed"
          >
            Reviewed ({feedbackList?.filter(f => f.status === "reviewed").length || 0})
          </Button>
          <Button
            variant={statusFilter === "resolved" ? "default" : "outline"}
            onClick={() => setStatusFilter("resolved")}
            data-testid="button-filter-resolved"
          >
            Resolved ({feedbackList?.filter(f => f.status === "resolved").length || 0})
          </Button>
        </div>

        {!filteredFeedback || filteredFeedback.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-12">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Feedback Found</h3>
                <p className="text-muted-foreground">
                  {statusFilter === "all" 
                    ? "No expert feedback has been submitted yet."
                    : `No ${statusFilter} feedback found.`}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredFeedback.map((feedback) => (
              <Card key={feedback.id} data-testid={`card-feedback-${feedback.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">
                        Patent Idea: {feedback.ideaId}
                      </CardTitle>
                      <CardDescription>
                        Patent ID: {feedback.patentId}
                      </CardDescription>
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <Badge className={getViabilityBadgeColor(feedback.viability)}>
                          {feedback.viability === "viable" && "✓ Viable"}
                          {feedback.viability === "not-viable" && "✗ Not Viable"}
                          {feedback.viability === "needs-modification" && "⚠ Needs Modification"}
                        </Badge>
                        <Badge className={getStatusBadgeColor(feedback.status)}>
                          {feedback.status}
                        </Badge>
                      </div>
                    </div>
                    {feedback.status === "pending" && (
                      <Button
                        variant="outline"
                        onClick={() => updateStatusMutation.mutate({ id: feedback.id, reviewed: true })}
                        disabled={updateStatusMutation.isPending}
                        data-testid={`button-mark-reviewed-${feedback.id}`}
                      >
                        {updateStatusMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Mark as Reviewed
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(feedback.submitterName || feedback.submitterEmail) && (
                    <div className="bg-muted/50 rounded-lg p-3">
                      <h4 className="text-sm font-semibold mb-2">Expert Information</h4>
                      <div className="space-y-1">
                        {feedback.submitterName && (
                          <div className="flex items-center gap-2 text-sm">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span data-testid={`text-submitter-name-${feedback.id}`}>
                              {feedback.submitterName}
                            </span>
                          </div>
                        )}
                        {feedback.submitterEmail && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span data-testid={`text-submitter-email-${feedback.id}`}>
                              {feedback.submitterEmail}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-semibold mb-2">Expert Feedback</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid={`text-feedback-content-${feedback.id}`}>
                      {feedback.feedbackText}
                    </p>
                  </div>

                  {feedback.adminNotes && (
                    <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-3">
                      <h4 className="text-sm font-semibold mb-2">Admin Notes</h4>
                      <p className="text-sm text-muted-foreground">{feedback.adminNotes}</p>
                    </div>
                  )}

                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Submitted: {format(new Date(feedback.createdAt), "MMM d, yyyy 'at' h:mm a")}
                    </div>
                    {feedback.reviewedAt && (
                      <div className="flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Reviewed: {format(new Date(feedback.reviewedAt), "MMM d, yyyy 'at' h:mm a")}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
