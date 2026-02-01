import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, User, TrendingUp, TrendingDown, Minus, Phone, FileText, AlertTriangle, CheckCircle, Search, Users } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";

interface ExaminerStats {
  totalApplicationsExamined: number;
  allowanceRate: number;
  avgRoundsOfProsecution: number;
  avgDaysToFirstAction: number;
  avgDaysToDisposition: number;
  rejectionBreakdown: {
    section101: number;
    section102: number;
    section103: number;
    section112: number;
  };
  interviewSuccessRate: number;
}

interface ExaminerTrends {
  allowanceRateTrend: "increasing" | "stable" | "decreasing";
  recentAllowanceRate: number;
  yearOverYearChange: number;
}

interface ExaminerProfileData {
  examinerId: string;
  examinerName: string;
  artUnit: string;
  technologyCenter: string;
  stats: ExaminerStats;
  trends: ExaminerTrends;
  recommendations: string[];
}

interface ExaminerProfileProps {
  examinerId?: string;
  examinerName?: string;
  artUnit?: string;
}

export function ExaminerProfile({ examinerId, examinerName, artUnit }: ExaminerProfileProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExaminer, setSelectedExaminer] = useState<string | null>(examinerId || null);

  // Search examiners
  const searchMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest<{ examiners: ExaminerProfileData[] }>(
        "GET",
        `/api/analytics/examiners/search?q=${encodeURIComponent(query)}`
      );
      return response.examiners;
    },
  });

  // Get examiner profile
  const { data: profile, isLoading: profileLoading } = useQuery<ExaminerProfileData>({
    queryKey: ["/api/analytics/examiner", selectedExaminer],
    queryFn: async () => {
      if (!selectedExaminer) throw new Error("No examiner selected");
      const response = await apiRequest<ExaminerProfileData>(
        "GET",
        `/api/analytics/examiner/${selectedExaminer}`
      );
      return response;
    },
    enabled: !!selectedExaminer,
  });

  // Get examiners for art unit
  const { data: artUnitExaminers } = useQuery<ExaminerProfileData[]>({
    queryKey: ["/api/analytics/examiners/art-unit", artUnit],
    queryFn: async () => {
      if (!artUnit) throw new Error("No art unit");
      const response = await apiRequest<{ examiners: ExaminerProfileData[] }>(
        "GET",
        `/api/analytics/examiners/art-unit/${artUnit}`
      );
      return response.examiners;
    },
    enabled: !!artUnit && !selectedExaminer,
  });

  const getTrendIcon = (trend: ExaminerTrends["allowanceRateTrend"]) => {
    switch (trend) {
      case "increasing":
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case "decreasing":
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTrendColor = (trend: ExaminerTrends["allowanceRateTrend"]) => {
    switch (trend) {
      case "increasing":
        return "text-green-600 dark:text-green-400";
      case "decreasing":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  const getRejectionColor = (percentage: number) => {
    if (percentage >= 50) return "bg-red-500";
    if (percentage >= 30) return "bg-orange-500";
    if (percentage >= 15) return "bg-yellow-500";
    return "bg-green-500";
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      searchMutation.mutate(searchQuery);
    }
  };

  // Show examiner list if we have art unit but no selected examiner
  if (artUnit && !selectedExaminer && artUnitExaminers) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Examiners in Art Unit {artUnit}
          </CardTitle>
          <CardDescription>
            Select an examiner to view their profile and statistics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {artUnitExaminers.map((examiner) => (
            <div
              key={examiner.examinerId}
              className="border rounded-lg p-3 cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => setSelectedExaminer(examiner.examinerId)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{examiner.examinerName}</p>
                  <p className="text-sm text-muted-foreground">
                    {examiner.stats.totalApplicationsExamined} applications examined
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="secondary">{examiner.stats.allowanceRate}% allowance</Badge>
                  <div className={cn("text-xs flex items-center justify-end gap-1 mt-1", getTrendColor(examiner.trends.allowanceRateTrend))}>
                    {getTrendIcon(examiner.trends.allowanceRateTrend)}
                    {examiner.trends.yearOverYearChange > 0 ? "+" : ""}{examiner.trends.yearOverYearChange}%
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  // Show search if no examiner selected
  if (!selectedExaminer) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Examiner Analytics
          </CardTitle>
          <CardDescription>
            Search for USPTO examiners to view their prosecution history and statistics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              placeholder="Search by examiner name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={searchMutation.isPending}>
              {searchMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </form>

          {searchMutation.data && searchMutation.data.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Found {searchMutation.data.length} examiners
              </p>
              {searchMutation.data.map((examiner) => (
                <div
                  key={examiner.examinerId}
                  className="border rounded-lg p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedExaminer(examiner.examinerId)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{examiner.examinerName}</p>
                      <p className="text-sm text-muted-foreground">Art Unit {examiner.artUnit}</p>
                    </div>
                    <Badge variant="secondary">{examiner.stats.allowanceRate}% allowance</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {searchMutation.data && searchMutation.data.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No examiners found matching your search
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  // Show profile
  if (profileLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Unable to load examiner profile</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {profile.examinerName}
            </CardTitle>
            <CardDescription>
              Art Unit {profile.artUnit} | {profile.technologyCenter}
            </CardDescription>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold">{profile.stats.allowanceRate}%</p>
            <div className={cn("text-sm flex items-center justify-end gap-1", getTrendColor(profile.trends.allowanceRateTrend))}>
              {getTrendIcon(profile.trends.allowanceRateTrend)}
              Allowance Rate
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Key Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold">{profile.stats.totalApplicationsExamined}</p>
            <p className="text-xs text-muted-foreground">Total Examined</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold">{profile.stats.avgRoundsOfProsecution.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">Avg Rounds</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold">{profile.stats.avgDaysToFirstAction}</p>
            <p className="text-xs text-muted-foreground">Days to First Action</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold">{profile.stats.interviewSuccessRate}%</p>
            <p className="text-xs text-muted-foreground">Interview Success</p>
          </div>
        </div>

        {/* Rejection Breakdown */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold uppercase tracking-wide">Rejection Breakdown</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm">35 U.S.C. 101 (Subject Matter)</span>
              <span className="text-sm font-semibold">{profile.stats.rejectionBreakdown.section101}%</span>
            </div>
            <Progress value={profile.stats.rejectionBreakdown.section101} className={cn("h-2", getRejectionColor(profile.stats.rejectionBreakdown.section101))} />

            <div className="flex items-center justify-between">
              <span className="text-sm">35 U.S.C. 102 (Novelty)</span>
              <span className="text-sm font-semibold">{profile.stats.rejectionBreakdown.section102}%</span>
            </div>
            <Progress value={profile.stats.rejectionBreakdown.section102} className={cn("h-2", getRejectionColor(profile.stats.rejectionBreakdown.section102))} />

            <div className="flex items-center justify-between">
              <span className="text-sm">35 U.S.C. 103 (Obviousness)</span>
              <span className="text-sm font-semibold">{profile.stats.rejectionBreakdown.section103}%</span>
            </div>
            <Progress value={profile.stats.rejectionBreakdown.section103} className={cn("h-2", getRejectionColor(profile.stats.rejectionBreakdown.section103))} />

            <div className="flex items-center justify-between">
              <span className="text-sm">35 U.S.C. 112 (Written Description)</span>
              <span className="text-sm font-semibold">{profile.stats.rejectionBreakdown.section112}%</span>
            </div>
            <Progress value={profile.stats.rejectionBreakdown.section112} className={cn("h-2", getRejectionColor(profile.stats.rejectionBreakdown.section112))} />
          </div>
        </div>

        {/* Trend Analysis */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            {getTrendIcon(profile.trends.allowanceRateTrend)}
            Trend Analysis
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Recent Allowance Rate (6mo)</p>
              <p className="text-xl font-bold">{profile.trends.recentAllowanceRate}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Year-over-Year Change</p>
              <p className={cn("text-xl font-bold", profile.trends.yearOverYearChange > 0 ? "text-green-600" : profile.trends.yearOverYearChange < 0 ? "text-red-600" : "text-gray-600")}>
                {profile.trends.yearOverYearChange > 0 ? "+" : ""}{profile.trends.yearOverYearChange}%
              </p>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold uppercase tracking-wide">Strategy Recommendations</h4>
          <ul className="space-y-2">
            {profile.recommendations.map((rec, idx) => (
              <li key={idx} className="text-sm flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Interview Suggestion */}
        {profile.stats.interviewSuccessRate > 60 && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Phone className="h-4 w-4 text-green-600" />
              Interview Recommended
            </h4>
            <p className="text-sm">
              This examiner has a {profile.stats.interviewSuccessRate}% interview success rate.
              Consider scheduling an examiner interview before responding to any rejections.
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSelectedExaminer(null)}
        >
          Search Different Examiner
        </Button>
      </CardFooter>
    </Card>
  );
}

export default ExaminerProfile;
