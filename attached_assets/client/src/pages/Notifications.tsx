import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bell,
  Briefcase,
  Users,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";

interface Patent {
  id: string;
  industry: string;
  ideas: Array<{
    id: string;
    status?: string;
  }>;
}

export default function Notifications() {
  const { role } = useAuth();
  const { toast } = useToast();
  const isAdmin = role === "admin";

  const { data: patents, isLoading: patentsLoading } = useQuery<Patent[]>({
    queryKey: ["/api/patents"],
    enabled: isAdmin,
  });

  const { data: jobs, isLoading: jobsLoading } = useQuery<Array<{ id: number; industry: string }>>({
    queryKey: ["/api/job-postings"],
    enabled: isAdmin,
  });

  const bulkGenerateMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/generate-all-jobs");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-postings"] });
      toast({
        title: "Bulk Job Generation Complete",
        description: "Expert job postings have been generated for all patents.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate jobs",
        variant: "destructive",
      });
    },
  });

  const generateIndustryJobsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/job-postings/generate-industry-jobs");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/job-postings"] });
      toast({
        title: "Industry Jobs Generated",
        description: "Consolidated job postings created for each industry.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate industry jobs",
        variant: "destructive",
      });
    },
  });

  const totalPatents = patents?.length ?? 0;
  const totalIdeas = patents?.reduce((sum, p) => sum + (p.ideas?.length ?? 0), 0) ?? 0;
  const totalJobs = jobs?.length ?? 0;

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">Stay updated with your patent activity</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bell className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No new notifications</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-muted-foreground">Admin actions and system alerts</p>
      </div>

      {(patentsLoading || jobsLoading) ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Bulk Job Generation */}
          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Bulk Job Generation
                      <Badge variant="destructive" className="text-xs">Admin Only</Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Generate expert job postings for all {totalIdeas.toLocaleString()} patent ideas across {totalPatents} batches
                    </CardDescription>
                  </div>
                </div>
                <Button
                  onClick={() => bulkGenerateMutation.mutate()}
                  disabled={bulkGenerateMutation.isPending}
                  data-testid="button-bulk-generate"
                >
                  {bulkGenerateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Bulk Generate All Jobs
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Industry Job Generation */}
          <Card className="border-orange-500/20">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-orange-500/10">
                    <Briefcase className="h-5 w-5 text-orange-500" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Generate Expert Opportunities</CardTitle>
                    <CardDescription className="mt-1">
                      Creates ONE consolidated job per industry (consolidates all patents within each industry). Currently {totalJobs} jobs exist.
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => generateIndustryJobsMutation.mutate()}
                  disabled={generateIndustryJobsMutation.isPending}
                  data-testid="button-generate-industry-jobs"
                >
                  {generateIndustryJobsMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Generate Industry Jobs
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Success/Status Messages */}
          {(bulkGenerateMutation.isSuccess || generateIndustryJobsMutation.isSuccess) && (
            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="flex items-center gap-3 py-4">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-sm">
                  Job generation completed successfully. View jobs in the Expert Jobs section.
                </span>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
