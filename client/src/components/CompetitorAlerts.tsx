import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Loader2,
  Plus,
  Bell,
  Building2,
  User,
  Cpu,
  Link,
  RefreshCw,
  Eye,
  Flag,
  X,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Trash2,
  Edit,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface CompetitorAlert {
  id: string;
  alertType: "assignee" | "inventor" | "technology" | "citation";
  target: string;
  frequency: "daily" | "weekly" | "monthly";
  keywords?: string[];
  ipcCodes?: string[];
  lastChecked?: string;
  isActive: boolean;
  createdAt: string;
}

interface CompetitorFiling {
  id: string;
  alertId: string;
  patentNumber?: string;
  applicationNumber: string;
  title: string;
  abstract: string;
  filingDate: string;
  publicationDate?: string;
  assignee: string;
  inventors: string[];
  ipcCodes: string[];
  relevanceScore: number;
  matchedKeywords: string[];
  matchedIpcCodes: string[];
  status: "new" | "viewed" | "dismissed" | "flagged";
  discoveredAt: string;
}

interface AlertCheckResult {
  alert: CompetitorAlert;
  newFilings: CompetitorFiling[];
  totalMatches: number;
}

export function CompetitorAlerts() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);
  const [newAlert, setNewAlert] = useState({
    alertType: "assignee" as CompetitorAlert["alertType"],
    target: "",
    frequency: "weekly" as CompetitorAlert["frequency"],
    keywords: "",
    ipcCodes: "",
  });
  const { toast } = useToast();

  // Fetch alerts
  const { data: alerts, isLoading } = useQuery<CompetitorAlert[]>({
    queryKey: ["/api/competitors/alerts"],
    queryFn: async () => {
      const response = await apiRequest<{ alerts: CompetitorAlert[] }>("GET", "/api/competitors/alerts");
      return response.alerts;
    },
  });

  // Fetch recent filings
  const { data: recentFilings } = useQuery<CompetitorFiling[]>({
    queryKey: ["/api/competitors/filings/recent"],
    queryFn: async () => {
      const response = await apiRequest<{ filings: CompetitorFiling[] }>("GET", "/api/competitors/filings/recent");
      return response.filings;
    },
  });

  // Create alert mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof newAlert) => {
      const response = await apiRequest<CompetitorAlert>("POST", "/api/competitors/alerts", {
        alertType: data.alertType,
        target: data.target,
        frequency: data.frequency,
        keywords: data.keywords ? data.keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
        ipcCodes: data.ipcCodes ? data.ipcCodes.split(",").map((c) => c.trim()).filter(Boolean) : undefined,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/competitors/alerts"] });
      setShowCreateDialog(false);
      setNewAlert({
        alertType: "assignee",
        target: "",
        frequency: "weekly",
        keywords: "",
        ipcCodes: "",
      });
      toast({
        title: "Alert Created",
        description: "You'll receive notifications when new filings match your criteria",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create alert",
        variant: "destructive",
      });
    },
  });

  // Check alert mutation
  const checkMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const response = await apiRequest<AlertCheckResult>("POST", `/api/competitors/alerts/${alertId}/check`, {});
      return response;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/competitors/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/competitors/filings/recent"] });
      toast({
        title: "Check Complete",
        description: `Found ${data.newFilings.length} new filings`,
      });
    },
  });

  // Delete alert mutation
  const deleteMutation = useMutation({
    mutationFn: async (alertId: string) => {
      await apiRequest("DELETE", `/api/competitors/alerts/${alertId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/competitors/alerts"] });
      toast({
        title: "Alert Deleted",
        description: "Alert has been removed",
      });
    },
  });

  // Update filing status mutation
  const updateFilingMutation = useMutation({
    mutationFn: async ({ filingId, status }: { filingId: string; status: CompetitorFiling["status"] }) => {
      await apiRequest("PATCH", `/api/competitors/filings/${filingId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/competitors/filings/recent"] });
    },
  });

  const getAlertTypeIcon = (type: CompetitorAlert["alertType"]) => {
    switch (type) {
      case "assignee":
        return <Building2 className="h-4 w-4" />;
      case "inventor":
        return <User className="h-4 w-4" />;
      case "technology":
        return <Cpu className="h-4 w-4" />;
      case "citation":
        return <Link className="h-4 w-4" />;
    }
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 60) return "bg-blue-500";
    if (score >= 40) return "bg-yellow-500";
    return "bg-gray-500";
  };

  const getStatusBadge = (status: CompetitorFiling["status"]) => {
    switch (status) {
      case "new":
        return <Badge variant="default">New</Badge>;
      case "viewed":
        return <Badge variant="secondary">Viewed</Badge>;
      case "flagged":
        return <Badge variant="destructive">Flagged</Badge>;
      case "dismissed":
        return <Badge variant="outline">Dismissed</Badge>;
    }
  };

  const newFilingsCount = recentFilings?.filter((f) => f.status === "new").length || 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Competitor Monitoring
          </div>
          <div className="flex items-center gap-2">
            {newFilingsCount > 0 && (
              <Badge variant="destructive" className="animate-pulse">
                {newFilingsCount} New
              </Badge>
            )}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  New Alert
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Competitor Alert</DialogTitle>
                  <DialogDescription>
                    Get notified when competitors file new patents in your technology space
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Alert Type</Label>
                    <Select
                      value={newAlert.alertType}
                      onValueChange={(v) => setNewAlert({ ...newAlert, alertType: v as typeof newAlert.alertType })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="assignee">
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4" />
                            Company/Assignee
                          </div>
                        </SelectItem>
                        <SelectItem value="inventor">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            Inventor
                          </div>
                        </SelectItem>
                        <SelectItem value="technology">
                          <div className="flex items-center gap-2">
                            <Cpu className="h-4 w-4" />
                            Technology Area
                          </div>
                        </SelectItem>
                        <SelectItem value="citation">
                          <div className="flex items-center gap-2">
                            <Link className="h-4 w-4" />
                            Citations (your patents)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>
                      {newAlert.alertType === "assignee"
                        ? "Company Name"
                        : newAlert.alertType === "inventor"
                        ? "Inventor Name"
                        : newAlert.alertType === "technology"
                        ? "Technology Keywords"
                        : "Patent Number"}
                    </Label>
                    <Input
                      placeholder={
                        newAlert.alertType === "assignee"
                          ? "e.g., Google LLC"
                          : newAlert.alertType === "inventor"
                          ? "e.g., John Smith"
                          : newAlert.alertType === "technology"
                          ? "e.g., machine learning"
                          : "e.g., US10,123,456"
                      }
                      value={newAlert.target}
                      onChange={(e) => setNewAlert({ ...newAlert, target: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Check Frequency</Label>
                    <Select
                      value={newAlert.frequency}
                      onValueChange={(v) => setNewAlert({ ...newAlert, frequency: v as typeof newAlert.frequency })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(newAlert.alertType === "assignee" || newAlert.alertType === "technology") && (
                    <div className="space-y-2">
                      <Label>Additional Keywords (optional)</Label>
                      <Input
                        placeholder="e.g., neural network, deep learning"
                        value={newAlert.keywords}
                        onChange={(e) => setNewAlert({ ...newAlert, keywords: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground">Comma-separated list</p>
                    </div>
                  )}

                  {newAlert.alertType === "technology" && (
                    <div className="space-y-2">
                      <Label>IPC Codes (optional)</Label>
                      <Input
                        placeholder="e.g., G06N, H04L"
                        value={newAlert.ipcCodes}
                        onChange={(e) => setNewAlert({ ...newAlert, ipcCodes: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground">Comma-separated IPC classification codes</p>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => createMutation.mutate(newAlert)}
                    disabled={createMutation.isPending || !newAlert.target}
                  >
                    {createMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    Create Alert
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardTitle>
        <CardDescription>
          Monitor competitor patent activity and technology trends
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="alerts">
          <TabsList className="w-full">
            <TabsTrigger value="alerts" className="flex-1">Alerts</TabsTrigger>
            <TabsTrigger value="filings" className="flex-1">
              Recent Filings
              {newFilingsCount > 0 && (
                <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs">
                  {newFilingsCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="alerts" className="pt-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : alerts && alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.id} className="border rounded-lg overflow-hidden">
                    <div
                      className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50"
                      onClick={() => setExpandedAlert(expandedAlert === alert.id ? null : alert.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-muted rounded-lg">
                          {getAlertTypeIcon(alert.alertType)}
                        </div>
                        <div>
                          <p className="font-semibold">{alert.target}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {alert.alertType} • {alert.frequency}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={alert.isActive ? "default" : "secondary"}>
                          {alert.isActive ? "Active" : "Paused"}
                        </Badge>
                        {expandedAlert === alert.id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>

                    {expandedAlert === alert.id && (
                      <div className="border-t p-4 bg-muted/30 space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-xs text-muted-foreground">Created</p>
                            <p>{format(new Date(alert.createdAt), "MMM d, yyyy")}</p>
                          </div>
                          {alert.lastChecked && (
                            <div>
                              <p className="text-xs text-muted-foreground">Last Checked</p>
                              <p>{format(new Date(alert.lastChecked), "MMM d, h:mm a")}</p>
                            </div>
                          )}
                        </div>

                        {alert.keywords && alert.keywords.length > 0 && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Keywords</p>
                            <div className="flex flex-wrap gap-1">
                              {alert.keywords.map((kw, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {kw}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {alert.ipcCodes && alert.ipcCodes.length > 0 && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">IPC Codes</p>
                            <div className="flex flex-wrap gap-1">
                              {alert.ipcCodes.map((code, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {code}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              checkMutation.mutate(alert.id);
                            }}
                            disabled={checkMutation.isPending}
                          >
                            {checkMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <RefreshCw className="h-4 w-4 mr-2" />
                            )}
                            Check Now
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteMutation.mutate(alert.id);
                            }}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No alerts configured</p>
                <p className="text-sm">Create an alert to monitor competitor activity</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="filings" className="pt-4">
            {recentFilings && recentFilings.length > 0 ? (
              <div className="space-y-3">
                {recentFilings.map((filing) => (
                  <div key={filing.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusBadge(filing.status)}
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(filing.discoveredAt), "MMM d, yyyy")}
                          </span>
                        </div>
                        <h4 className="font-semibold">{filing.title}</h4>
                        <p className="text-sm text-muted-foreground">{filing.assignee}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className={cn("w-12 h-2 rounded-full", getRelevanceColor(filing.relevanceScore))} />
                        <span className="text-xs text-muted-foreground">{filing.relevanceScore}% match</span>
                      </div>
                    </div>

                    <p className="text-sm line-clamp-2">{filing.abstract}</p>

                    <div className="flex flex-wrap gap-1">
                      {filing.matchedKeywords.map((kw, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs bg-green-50 dark:bg-green-900/20">
                          {kw}
                        </Badge>
                      ))}
                      {filing.matchedIpcCodes.map((code, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {code}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="text-xs text-muted-foreground">
                        {filing.applicationNumber}
                        {filing.patentNumber && ` • ${filing.patentNumber}`}
                      </div>
                      <div className="flex items-center gap-1">
                        {filing.status === "new" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateFilingMutation.mutate({ filingId: filing.id, status: "viewed" })}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            updateFilingMutation.mutate({
                              filingId: filing.id,
                              status: filing.status === "flagged" ? "viewed" : "flagged",
                            })
                          }
                          className={filing.status === "flagged" ? "text-destructive" : ""}
                        >
                          <Flag className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updateFilingMutation.mutate({ filingId: filing.id, status: "dismissed" })}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No recent filings</p>
                <p className="text-sm">Filings matching your alerts will appear here</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default CompetitorAlerts;
