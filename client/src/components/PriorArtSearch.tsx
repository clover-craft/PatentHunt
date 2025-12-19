/**
 * PriorArtSearch Component
 *
 * Enhanced prior art search interface with multi-source searching,
 * semantic similarity analysis, and IDS generation capabilities.
 */

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
  Globe,
  Calendar,
  Users,
  Building2,
  FileStack,
  Scale,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface PriorArtResult {
  id: string;
  patentNumber?: string;
  title: string;
  abstract: string;
  publicationDate: string;
  inventors?: string[];
  assignee?: string;
  source: "google_patents" | "uspto" | "semantic" | "ai_generated";
  relevanceScore: number;
  similarityType: "identical" | "highly_similar" | "related" | "tangential";
  matchedClaims: string[];
  citationType?: "backward" | "forward" | "examiner_cited";
  ipcClasses: string[];
  cpcClasses: string[];
  url: string;
  thumbnailUrl?: string;
}

interface LandscapeAnalysis {
  totalPatentsInSpace: number;
  topAssignees: Array<{ name: string; count: number }>;
  yearDistribution: Array<{ year: number; count: number }>;
  geographicCoverage: Array<{ country: string; count: number }>;
  technologyClusters: Array<{ cluster: string; patents: number }>;
}

interface NoveltyAssessment {
  overallNoveltyScore: number;
  noveltyGaps: string[];
  riskFactors: string[];
  recommendation: "proceed" | "modify_claims" | "narrow_scope" | "abandon";
}

interface PriorArtSearchResponse {
  query: {
    title: string;
    abstract: string;
    claims: string[];
    ipcSuggestions: string[];
  };
  results: PriorArtResult[];
  landscapeAnalysis: LandscapeAnalysis;
  noveltyAssessment: NoveltyAssessment;
  searchMetadata: {
    sourcesSearched: string[];
    totalResultsFound: number;
    searchDurationMs: number;
    lastUpdated: string;
  };
}

interface PriorArtSearchProps {
  patentId: string;
  ideaId: string;
  ideaTitle: string;
  ideaSolution: string;
  onClose?: () => void;
}

type SearchDepth = "quick" | "standard" | "comprehensive";

const SEARCH_DEPTH_OPTIONS = [
  {
    value: "quick" as const,
    label: "Quick Search",
    description: "AI-powered analysis only (30 sec)",
    icon: Zap,
  },
  {
    value: "standard" as const,
    label: "Standard Search",
    description: "Google Patents + Semantic (2-3 min)",
    icon: Search,
  },
  {
    value: "comprehensive" as const,
    label: "Comprehensive Search",
    description: "Full multi-source search (5-10 min)",
    icon: Sparkles,
  },
];

const SIMILARITY_TYPE_COLORS: Record<string, string> = {
  identical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  highly_similar: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  related: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  tangential: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
};

const SOURCE_LABELS: Record<string, string> = {
  google_patents: "Google Patents",
  uspto: "USPTO",
  semantic: "Semantic Match",
  ai_generated: "AI Analysis",
};

const RECOMMENDATION_CONFIG: Record<string, { color: string; icon: typeof CheckCircle2; label: string }> = {
  proceed: { color: "text-green-600", icon: CheckCircle2, label: "Proceed with Filing" },
  modify_claims: { color: "text-yellow-600", icon: AlertCircle, label: "Modify Claims" },
  narrow_scope: { color: "text-orange-600", icon: Target, label: "Narrow Scope" },
  abandon: { color: "text-red-600", icon: AlertTriangle, label: "Consider Abandoning" },
};

export function PriorArtSearch({
  patentId,
  ideaId,
  ideaTitle,
  ideaSolution,
  onClose,
}: PriorArtSearchProps) {
  const { toast } = useToast();
  const [searchDepth, setSearchDepth] = useState<SearchDepth>("standard");
  const [selectedResults, setSelectedResults] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState("results");
  const [expandedResults, setExpandedResults] = useState<Set<string>>(new Set());

  // Fetch search history
  const { data: searchHistory, isLoading: historyLoading } = useQuery<any[]>({
    queryKey: [`/api/patents/${patentId}/ideas/${ideaId}/prior-art/history`],
    enabled: !!patentId && !!ideaId,
  });

  // Enhanced prior art search mutation
  const searchMutation = useMutation({
    mutationFn: async (params: { searchDepth: SearchDepth }) => {
      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/prior-art/enhanced`, {
        searchDepth: params.searchDepth,
        includeExpired: true,
        geographies: ["US", "EP", "WO", "CN", "JP"],
      });
      return response as PriorArtSearchResponse;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/patents/${patentId}/ideas/${ideaId}/prior-art/history`] });
      toast({
        title: "Search Complete",
        description: `Found ${data.results.length} relevant prior art references.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Search Failed",
        description: error.message || "Failed to search prior art",
        variant: "destructive",
      });
    },
  });

  // Generate IDS mutation
  const idsMutation = useMutation({
    mutationFn: async (selectedIds: string[]) => {
      const response = await apiRequest("POST", `/api/patents/${patentId}/ideas/${ideaId}/ids/generate`, {
        selectedPriorArtIds: selectedIds,
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "IDS Generated",
        description: "Information Disclosure Statement has been generated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "IDS Generation Failed",
        description: error.message || "Failed to generate IDS",
        variant: "destructive",
      });
    },
  });

  const handleSearch = () => {
    searchMutation.mutate({ searchDepth });
  };

  const handleGenerateIDS = () => {
    if (selectedResults.size === 0) {
      toast({
        title: "No Results Selected",
        description: "Please select at least one prior art result for the IDS.",
        variant: "destructive",
      });
      return;
    }
    idsMutation.mutate(Array.from(selectedResults));
  };

  const toggleResultSelection = (id: string) => {
    setSelectedResults((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleResultExpanded = (id: string) => {
    setExpandedResults((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const latestSearch = searchHistory?.[0];
  const searchResults = (latestSearch?.results as PriorArtSearchResponse) || searchMutation.data;

  return (
    <div className="space-y-6" id="prior-art-search-panel">
      {/* Search Configuration */}
      <Card id="prior-art-search-config">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Prior Art Search
          </CardTitle>
          <CardDescription>
            Search multiple patent databases for prior art related to "{ideaTitle}"
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Depth Selection */}
          <div className="space-y-2">
            <Label>Search Depth</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SEARCH_DEPTH_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSearchDepth(option.value)}
                  className={cn(
                    "p-4 rounded-lg border-2 text-left transition-all",
                    searchDepth === option.value
                      ? "border-primary bg-primary/5"
                      : "border-muted hover:border-muted-foreground/30"
                  )}
                  id={`search-depth-${option.value}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <option.icon className="h-4 w-4" />
                    <span className="font-medium">{option.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Search Button */}
          <Button
            onClick={handleSearch}
            disabled={searchMutation.isPending}
            className="w-full"
            size="lg"
            id="btn-start-prior-art-search"
          >
            {searchMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Search Prior Art
              </>
            )}
          </Button>

          {/* Search Progress */}
          {searchMutation.isPending && (
            <div className="space-y-2">
              <Progress value={33} className="h-2" />
              <p className="text-sm text-muted-foreground text-center">
                Searching patent databases...
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Section */}
      {searchResults && (
        <Card id="prior-art-results">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileStack className="h-5 w-5" />
                Search Results
              </CardTitle>
              <Badge variant="secondary">
                {searchResults.results.length} results
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="results" id="tab-prior-art-results">
                  Results
                </TabsTrigger>
                <TabsTrigger value="landscape" id="tab-patent-landscape">
                  Landscape
                </TabsTrigger>
                <TabsTrigger value="novelty" id="tab-novelty-assessment">
                  Novelty
                </TabsTrigger>
                <TabsTrigger value="ids" id="tab-ids-generator">
                  IDS
                </TabsTrigger>
              </TabsList>

              {/* Results Tab */}
              <TabsContent value="results" className="space-y-4 mt-4">
                {searchResults.searchMetadata && (
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                    <span>Sources: {searchResults.searchMetadata.sourcesSearched.join(", ")}</span>
                    <span>|</span>
                    <span>Duration: {(searchResults.searchMetadata.searchDurationMs / 1000).toFixed(1)}s</span>
                  </div>
                )}

                <ScrollArea className="h-[500px] pr-4">
                  <div className="space-y-3">
                    {searchResults.results.map((result) => (
                      <PriorArtResultCard
                        key={result.id}
                        result={result}
                        isSelected={selectedResults.has(result.id)}
                        isExpanded={expandedResults.has(result.id)}
                        onSelect={() => toggleResultSelection(result.id)}
                        onToggleExpand={() => toggleResultExpanded(result.id)}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Landscape Tab */}
              <TabsContent value="landscape" className="mt-4">
                <LandscapeView landscape={searchResults.landscapeAnalysis} />
              </TabsContent>

              {/* Novelty Tab */}
              <TabsContent value="novelty" className="mt-4">
                <NoveltyView assessment={searchResults.noveltyAssessment} />
              </TabsContent>

              {/* IDS Tab */}
              <TabsContent value="ids" className="space-y-4 mt-4">
                <IDSGeneratorView
                  selectedCount={selectedResults.size}
                  onGenerate={handleGenerateIDS}
                  isGenerating={idsMutation.isPending}
                  idsData={idsMutation.data}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Sub-components

function PriorArtResultCard({
  result,
  isSelected,
  isExpanded,
  onSelect,
  onToggleExpand,
}: {
  result: PriorArtResult;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: () => void;
  onToggleExpand: () => void;
}) {
  return (
    <div
      className={cn(
        "border rounded-lg p-4 transition-all",
        isSelected ? "border-primary bg-primary/5" : "border-muted"
      )}
      id={`prior-art-result-${result.id}`}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={isSelected}
          onCheckedChange={onSelect}
          id={`checkbox-${result.id}`}
        />
        <div className="flex-1 space-y-2">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {result.patentNumber && (
                  <Badge variant="outline" className="font-mono">
                    {result.patentNumber}
                  </Badge>
                )}
                <Badge className={SIMILARITY_TYPE_COLORS[result.similarityType]}>
                  {result.similarityType.replace("_", " ")}
                </Badge>
                <Badge variant="secondary">{SOURCE_LABELS[result.source]}</Badge>
              </div>
              <h4 className="font-medium">{result.title}</h4>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="text-2xl font-bold">{result.relevanceScore}%</div>
                <div className="text-xs text-muted-foreground">relevance</div>
              </div>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            {result.assignee && (
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                {result.assignee}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {format(new Date(result.publicationDate), "MMM yyyy")}
            </span>
            {result.ipcClasses.length > 0 && (
              <span className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {result.ipcClasses[0]}
              </span>
            )}
          </div>

          {/* Collapsible details */}
          <Collapsible open={isExpanded} onOpenChange={onToggleExpand}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="p-0 h-auto">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 mr-1" />
                ) : (
                  <ChevronRight className="h-4 w-4 mr-1" />
                )}
                {isExpanded ? "Hide details" : "Show details"}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 space-y-2">
              <p className="text-sm text-muted-foreground">{result.abstract}</p>
              {result.inventors && result.inventors.length > 0 && (
                <div className="flex items-center gap-1 text-sm">
                  <Users className="h-3 w-3" />
                  <span className="text-muted-foreground">
                    {result.inventors.join(", ")}
                  </span>
                </div>
              )}
              {result.matchedClaims.length > 0 && (
                <div className="text-sm">
                  <span className="font-medium">Matched claims: </span>
                  <span className="text-muted-foreground">
                    {result.matchedClaims.join(", ")}
                  </span>
                </div>
              )}
              {result.url && (
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  View full patent
                </a>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  );
}

function LandscapeView({ landscape }: { landscape: LandscapeAnalysis }) {
  return (
    <div className="space-y-6" id="patent-landscape-view">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold">{landscape.totalPatentsInSpace}</div>
            <div className="text-sm text-muted-foreground">Patents in Space</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold">{landscape.topAssignees.length}</div>
            <div className="text-sm text-muted-foreground">Major Players</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold">{landscape.geographicCoverage.length}</div>
            <div className="text-sm text-muted-foreground">Countries</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-3xl font-bold">{landscape.technologyClusters.length}</div>
            <div className="text-sm text-muted-foreground">Tech Clusters</div>
          </CardContent>
        </Card>
      </div>

      {/* Top Assignees */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Top Patent Holders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {landscape.topAssignees.slice(0, 10).map((assignee, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-sm">{assignee.name}</span>
                <Badge variant="secondary">{assignee.count} patents</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Geographic Coverage */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Geographic Coverage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {landscape.geographicCoverage.map((geo, i) => (
              <Badge key={i} variant="outline">
                {geo.country}: {geo.count}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function NoveltyView({ assessment }: { assessment: NoveltyAssessment }) {
  const config = RECOMMENDATION_CONFIG[assessment.recommendation];

  return (
    <div className="space-y-6" id="novelty-assessment-view">
      {/* Overall Score */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium">Novelty Score</h3>
              <p className="text-sm text-muted-foreground">
                Based on analysis of prior art similarity
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold">{assessment.overallNoveltyScore}</div>
              <div className="text-sm text-muted-foreground">/ 100</div>
            </div>
          </div>
          <Progress value={assessment.overallNoveltyScore} className="mt-4 h-3" />
        </CardContent>
      </Card>

      {/* Recommendation */}
      <Card className={cn("border-2", config.color.replace("text-", "border-"))}>
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <config.icon className={cn("h-8 w-8", config.color)} />
            <div>
              <h3 className={cn("text-lg font-bold", config.color)}>{config.label}</h3>
              <p className="text-sm text-muted-foreground">
                {assessment.recommendation === "proceed" &&
                  "Your idea shows strong novelty. Consider proceeding with patent filing."}
                {assessment.recommendation === "modify_claims" &&
                  "Some overlap detected. Modify claims to differentiate from prior art."}
                {assessment.recommendation === "narrow_scope" &&
                  "Significant overlap found. Narrow the scope to focus on unique aspects."}
                {assessment.recommendation === "abandon" &&
                  "High similarity to existing patents. Consider pivoting or abandoning."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Novelty Gaps */}
      {assessment.noveltyGaps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4" />
              Novelty Gaps (Opportunities)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {assessment.noveltyGaps.map((gap, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  {gap}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Risk Factors */}
      {assessment.riskFactors.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Risk Factors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {assessment.riskFactors.map((risk, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                  {risk}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function IDSGeneratorView({
  selectedCount,
  onGenerate,
  isGenerating,
  idsData,
}: {
  selectedCount: number;
  onGenerate: () => void;
  isGenerating: boolean;
  idsData?: any;
}) {
  const downloadIDS = (format: "txt" | "csv") => {
    if (!idsData) return;

    const content = format === "txt" ? idsData.formText : idsData.csvData;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IDS_Document.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" id="ids-generator-view">
      {/* Generator Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5" />
            IDS Generator
          </CardTitle>
          <CardDescription>
            Generate USPTO-compliant Information Disclosure Statement (Form SB/08)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div>
              <div className="font-medium">{selectedCount} citations selected</div>
              <div className="text-sm text-muted-foreground">
                Select prior art results from the Results tab to include in the IDS
              </div>
            </div>
            <Button
              onClick={onGenerate}
              disabled={selectedCount === 0 || isGenerating}
              id="btn-generate-ids"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4" />
                  Generate IDS
                </>
              )}
            </Button>
          </div>

          {/* Validation Status */}
          {idsData?.validation && (
            <div className="space-y-2">
              {idsData.validation.isValid ? (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>IDS document is valid and ready for filing</span>
                </div>
              ) : (
                <div className="space-y-1">
                  {idsData.validation.errors.map((error: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-red-600">
                      <AlertCircle className="h-4 w-4" />
                      <span>{error}</span>
                    </div>
                  ))}
                </div>
              )}
              {idsData.validation.warnings?.map((warning: string, i: number) => (
                <div key={i} className="flex items-center gap-2 text-yellow-600">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>

        {/* Download Options */}
        {idsData && (
          <CardFooter className="flex gap-2">
            <Button variant="outline" onClick={() => downloadIDS("txt")}>
              <Download className="mr-2 h-4 w-4" />
              Download TXT
            </Button>
            <Button variant="outline" onClick={() => downloadIDS("csv")}>
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </CardFooter>
        )}
      </Card>

      {/* IDS Preview */}
      {idsData?.idsDocument && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">IDS Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <pre className="text-xs font-mono whitespace-pre-wrap">
                {idsData.formText}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PriorArtSearch;
