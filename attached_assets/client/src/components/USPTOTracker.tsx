import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Plus,
  RefreshCw,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  DollarSign,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Bell,
  Trash2,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays } from "date-fns";

interface PendingAction {
  type: string;
  dueDate: string;
  daysRemaining: number;
  description: string;
  priority: "urgent" | "high" | "medium" | "low";
}

interface ProsecutionEvent {
  date: string;
  code: string;
  action: string;
  description: string;
  documentUrl?: string;
}

interface MaintenanceFee {
  window: string;
  dueDate: string;
  gracePeriodEnd?: string;
  amount: number;
  surchargeAmount?: number;
  status: "upcoming" | "due" | "paid" | "overdue" | "grace";
}

interface USPTOApplication {
  id: string;
  applicationNumber: string;
  patentNumber?: string;
  status: string;
  statusDescription: string;
  filingDate: string;
  statusDate: string;
  examinerName?: string;
  artUnit?: string;
  title?: string;
  inventors?: string[];
  pendingActions: PendingAction[];
  prosecutionHistory: ProsecutionEvent[];
  maintenanceFees: MaintenanceFee[];
  lastSyncedAt: string;
}

interface DeadlineAlert {
  application: USPTOApplication;
  action: PendingAction;
}

export function USPTOTracker() {
  const [newAppNumber, setNewAppNumber] = useState("");
  const [expandedApp, setExpandedApp] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch tracked applications
  const { data: applications, isLoading } = useQuery<USPTOApplication[]>({
    queryKey: ["/api/uspto/applications"],
    queryFn: async () => {
      const response = await apiRequest<{ applications: USPTOApplication[] }>("GET", "/api/uspto/applications");
      return response.applications;
    },
  });

  // Fetch deadline alerts
  const { data: alerts } = useQuery<DeadlineAlert[]>({
    queryKey: ["/api/uspto/alerts"],
    queryFn: async () => {
      const response = await apiRequest<{ alerts: DeadlineAlert[] }>("GET", "/api/uspto/alerts");
      return response.alerts;
    },
  });

  // Add application mutation
  const addMutation = useMutation({
    mutationFn: async (applicationNumber: string) => {
      const response = await apiRequest<USPTOApplication>("POST", "/api/uspto/applications", {
        applicationNumber,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/applications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/alerts"] });
      setNewAppNumber("");
      toast({
        title: "Application Added",
        description: "Successfully added application to tracking",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add application",
        variant: "destructive",
      });
    },
  });

  // Sync application mutation
  const syncMutation = useMutation({
    mutationFn: async (applicationId: string) => {
      const response = await apiRequest<USPTOApplication>("POST", `/api/uspto/applications/${applicationId}/sync`, {});
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/applications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/alerts"] });
      toast({
        title: "Synced",
        description: "Application status updated",
      });
    },
  });

  // Delete application mutation
  const deleteMutation = useMutation({
    mutationFn: async (applicationId: string) => {
      await apiRequest("DELETE", `/api/uspto/applications/${applicationId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/applications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/uspto/alerts"] });
      toast({
        title: "Removed",
        description: "Application removed from tracking",
      });
    },
  });

  const getPriorityColor = (priority: PendingAction["priority"]) => {
    switch (priority) {
      case "urgent":
        return "bg-red-500 text-white";
      case "high":
        return "bg-orange-500 text-white";
      case "medium":
        return "bg-yellow-500 text-black";
      default:
        return "bg-blue-500 text-white";
    }
  };

  const getStatusColor = (status: string) => {
    const activeStatuses = ["30", "41", "90", "71", "700", "500", "510", "520", "800"];
    if (status === "150") return "text-green-600 dark:text-green-400";
    if (status === "161") return "text-red-600 dark:text-red-400";
    if (activeStatuses.includes(status)) return "text-blue-600 dark:text-blue-400";
    return "text-gray-600 dark:text-gray-400";
  };

  const getFeeStatusColor = (status: MaintenanceFee["status"]) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "due":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
      case "grace":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
      case "overdue":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
    }
  };

  const handleAddApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (newAppNumber.trim()) {
      addMutation.mutate(newAppNumber.trim());
    }
  };

  const urgentAlerts = alerts?.filter((a) => a.action.priority === "urgent" || a.action.priority === "high") || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            USPTO Application Tracker
          </div>
          {urgentAlerts.length > 0 && (
            <Badge variant="destructive" className="animate-pulse">
              <Bell className="h-3 w-3 mr-1" />
              {urgentAlerts.length} Urgent
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Track your patent applications and never miss a deadline
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Add Application Form */}
        <form onSubmit={handleAddApplication} className="flex gap-2">
          <Input
            placeholder="Enter application number (e.g., 17/123,456)"
            value={newAppNumber}
            onChange={(e) => setNewAppNumber(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" disabled={addMutation.isPending}>
            {addMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
        </form>

        {/* Deadline Alerts */}
        {alerts && alerts.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold uppercase tracking-wide flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Upcoming Deadlines
            </h4>
            <div className="space-y-2">
              {alerts.slice(0, 5).map((alert, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
                >
                  <div>
                    <p className="font-medium text-sm">{alert.action.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {alert.application.applicationNumber} | {alert.application.title || "Untitled"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getPriorityColor(alert.action.priority)}>
                      {alert.action.daysRemaining} days
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Applications List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : applications && applications.length > 0 ? (
          <div className="space-y-3">
            {applications.map((app) => (
              <div key={app.id} className="border rounded-lg overflow-hidden">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50"
                  onClick={() => setExpandedApp(expandedApp === app.id ? null : app.id)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{app.applicationNumber}</p>
                      {app.patentNumber && (
                        <Badge variant="secondary" className="text-xs">
                          Patent: {app.patentNumber}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate max-w-md">
                      {app.title || "Untitled Application"}
                    </p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span className={cn("font-medium", getStatusColor(app.status))}>
                        {app.statusDescription}
                      </span>
                      {app.artUnit && <span>Art Unit: {app.artUnit}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {app.pendingActions.length > 0 && (
                      <Badge className={getPriorityColor(app.pendingActions[0].priority)}>
                        {app.pendingActions.length} actions
                      </Badge>
                    )}
                    {expandedApp === app.id ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </div>
                </div>

                {expandedApp === app.id && (
                  <div className="border-t p-4 bg-muted/30 space-y-4">
                    <Tabs defaultValue="overview">
                      <TabsList className="w-full">
                        <TabsTrigger value="overview" className="flex-1">Overview</TabsTrigger>
                        <TabsTrigger value="history" className="flex-1">History</TabsTrigger>
                        <TabsTrigger value="fees" className="flex-1">Fees</TabsTrigger>
                      </TabsList>

                      <TabsContent value="overview" className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground">Filing Date</p>
                            <p className="font-medium">{format(new Date(app.filingDate), "MMM d, yyyy")}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Status Date</p>
                            <p className="font-medium">{format(new Date(app.statusDate), "MMM d, yyyy")}</p>
                          </div>
                          {app.examinerName && (
                            <div>
                              <p className="text-xs text-muted-foreground">Examiner</p>
                              <p className="font-medium">{app.examinerName}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-xs text-muted-foreground">Last Synced</p>
                            <p className="font-medium">{format(new Date(app.lastSyncedAt), "MMM d, h:mm a")}</p>
                          </div>
                        </div>

                        {app.pendingActions.length > 0 && (
                          <div className="space-y-2">
                            <h5 className="text-sm font-semibold">Pending Actions</h5>
                            {app.pendingActions.map((action, idx) => (
                              <div key={idx} className="flex items-center justify-between p-2 bg-background rounded">
                                <div className="flex items-center gap-2">
                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                  <span className="text-sm">{action.description}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(action.dueDate), "MMM d, yyyy")}
                                  </span>
                                  <Badge className={cn("text-xs", getPriorityColor(action.priority))}>
                                    {action.daysRemaining}d
                                  </Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </TabsContent>

                      <TabsContent value="history" className="pt-4">
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {app.prosecutionHistory.map((event, idx) => (
                            <div key={idx} className="flex items-start gap-3 p-2 hover:bg-muted/50 rounded">
                              <div className="w-20 shrink-0">
                                <p className="text-xs text-muted-foreground">
                                  {format(new Date(event.date), "MMM d, yyyy")}
                                </p>
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium">{event.action}</p>
                                <p className="text-xs text-muted-foreground">{event.description}</p>
                              </div>
                              <Badge variant="outline" className="text-xs">{event.code}</Badge>
                            </div>
                          ))}
                        </div>
                      </TabsContent>

                      <TabsContent value="fees" className="pt-4">
                        {app.maintenanceFees.length > 0 ? (
                          <div className="space-y-2">
                            {app.maintenanceFees.map((fee, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 border rounded">
                                <div className="flex items-center gap-3">
                                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                                  <div>
                                    <p className="font-medium">{fee.window} Maintenance Fee</p>
                                    <p className="text-xs text-muted-foreground">
                                      Due: {format(new Date(fee.dueDate), "MMM d, yyyy")}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold">${fee.amount.toLocaleString()}</span>
                                  <Badge className={getFeeStatusColor(fee.status)}>
                                    {fee.status}
                                  </Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground text-center py-4">
                            No maintenance fees scheduled (application still pending)
                          </p>
                        )}
                      </TabsContent>
                    </Tabs>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            syncMutation.mutate(app.id);
                          }}
                          disabled={syncMutation.isPending}
                        >
                          {syncMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                          <span className="ml-2">Sync</span>
                        </Button>
                        <Button variant="outline" size="sm" asChild>
                          <a
                            href={`https://portal.uspto.gov/pair/PublicPair`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            USPTO PAIR
                          </a>
                        </Button>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.mutate(app.id);
                        }}
                        disabled={deleteMutation.isPending}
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
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No applications tracked yet</p>
            <p className="text-sm">Add an application number above to start tracking</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default USPTOTracker;
