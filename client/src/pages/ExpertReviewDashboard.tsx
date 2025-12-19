import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle2, XCircle, Eye, Clock, FileText, Lightbulb } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SavedPatent } from "@shared/schema";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";

export default function ExpertReviewDashboard() {
  const { toast } = useToast();
  const [expandedPatent, setExpandedPatent] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<Record<string, "in_review" | "validated" | "rejected">>({});
  const [validationNotes, setValidationNotes] = useState<Record<string, string>>({});

  const { data: patents, isLoading } = useQuery<SavedPatent[]>({
    queryKey: ["/api/patents/expert/assigned"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ patentId, status, notes }: { patentId: string; status: string; notes?: string }) => {
      await apiRequest("PATCH", `/api/patents/${patentId}/status`, {
        status,
        validationNotes: notes,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Patent status updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/patents/expert/assigned"] });
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: error.message || "Failed to update patent status",
      });
    },
  });

  const handleStatusUpdate = (patentId: string) => {
    const status = reviewStatus[patentId];
    const notes = validationNotes[patentId];

    if (!status) {
      toast({
        variant: "destructive",
        title: "Missing Status",
        description: "Please select a review status",
      });
      return;
    }

    updateStatusMutation.mutate({ patentId, status, notes });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const patentsByStatus = {
    assigned: patents?.filter((p) => p.status === "assigned") || [],
    in_review: patents?.filter((p) => p.status === "in_review") || [],
    validated: patents?.filter((p) => p.status === "validated") || [],
    rejected: patents?.filter((p) => p.status === "rejected") || [],
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold">Expert Review Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Review and validate assigned patent ideas
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Awaiting Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{patentsByStatus.assigned.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                In Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{patentsByStatus.in_review.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Validated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {patentsByStatus.validated.length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-destructive">
                {patentsByStatus.rejected.length}
              </div>
            </CardContent>
          </Card>
        </div>

        {!patents || patents.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Patent Ideas Assigned</h3>
              <p className="text-muted-foreground text-center">
                You don't have any patent ideas assigned for review yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {patents.map((patent) => (
              <Card key={patent.id} className="hover-elevate" data-testid={`card-patent-${patent.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <Lightbulb className="h-5 w-5 text-primary" />
                        {patent.request.industry} - {patent.request.subdomain}
                      </CardTitle>
                      <CardDescription className="line-clamp-2">
                        {patent.request.problem}
                      </CardDescription>
                    </div>
                    <StatusBadge status={patent.status || "open"} />
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>
                        Assigned {patent.assignedAt && format(new Date(patent.assignedAt), "MMM d, yyyy")}
                      </span>
                    </div>
                    <Badge variant="secondary">
                      {patent.ideas.length} {patent.ideas.length === 1 ? "Idea" : "Ideas"}
                    </Badge>
                  </div>

                  {expandedPatent === patent.id && (
                    <div className="space-y-3 pt-4 border-t">
                      <h4 className="font-semibold text-sm">Patent Ideas:</h4>
                      {patent.ideas.map((idea, idx) => (
                        <Card key={idea.id} className="bg-muted/50">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm">{idea.title}</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            <div>
                              <span className="font-medium">Solution:</span>
                              <p className="text-muted-foreground mt-1">{idea.solution}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="font-medium">Novelty:</span> {idea.scores.novelty}/10
                              </div>
                              <div>
                                <span className="font-medium">Defensibility:</span>{" "}
                                {idea.scores.defensibility}/10
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}

                  {patent.status !== "validated" && patent.status !== "rejected" && (
                    <div className="space-y-4 pt-4 border-t">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Review Status</label>
                        <Select
                          value={reviewStatus[patent.id]}
                          onValueChange={(value) =>
                            setReviewStatus({ ...reviewStatus, [patent.id]: value as any })
                          }
                          data-testid={`select-status-${patent.id}`}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select review outcome" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="in_review" data-testid="option-in-review">
                              <div className="flex items-center gap-2">
                                <Eye className="h-4 w-4" />
                                Mark as In Review
                              </div>
                            </SelectItem>
                            <SelectItem value="validated" data-testid="option-validated">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                                Validate
                              </div>
                            </SelectItem>
                            <SelectItem value="rejected" data-testid="option-rejected">
                              <div className="flex items-center gap-2">
                                <XCircle className="h-4 w-4 text-destructive" />
                                Reject
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Validation Notes (Optional)</label>
                        <Textarea
                          placeholder="Add technical validation notes, concerns, or recommendations..."
                          value={validationNotes[patent.id] || ""}
                          onChange={(e) =>
                            setValidationNotes({
                              ...validationNotes,
                              [patent.id]: e.target.value,
                            })
                          }
                          rows={3}
                          data-testid={`textarea-notes-${patent.id}`}
                        />
                      </div>
                    </div>
                  )}

                  {patent.validationNotes && (
                    <div className="pt-4 border-t">
                      <h4 className="font-semibold text-sm mb-2">Validation Notes:</h4>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                        {patent.validationNotes}
                      </p>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="flex justify-between gap-2">
                  <Button
                    variant="outline"
                    onClick={() =>
                      setExpandedPatent(expandedPatent === patent.id ? null : patent.id)
                    }
                    data-testid={`button-toggle-${patent.id}`}
                  >
                    {expandedPatent === patent.id ? "Hide Details" : "View All Ideas"}
                  </Button>

                  {patent.status !== "validated" && patent.status !== "rejected" && (
                    <Button
                      onClick={() => handleStatusUpdate(patent.id)}
                      disabled={
                        !reviewStatus[patent.id] || updateStatusMutation.isPending
                      }
                      data-testid={`button-submit-${patent.id}`}
                    >
                      {updateStatusMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Submit Review
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
