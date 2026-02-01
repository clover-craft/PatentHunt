import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Snowflake, 
  Flame, 
  Trophy, 
  ThermometerSun,
  X,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  MoveRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SavedPatent } from "@shared/schema";

interface WorkflowPipelineProps {
  patents: SavedPatent[];
  onPatentClick?: (patent: SavedPatent) => void;
  onStatusChange?: (patentId: string, newStatus: string) => void;
}

const WORKFLOW_STAGES = [
  {
    id: "cold",
    label: "Cold",
    sublabel: "New Ideas",
    icon: Snowflake,
    color: "text-blue-600 dark:text-blue-400",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
    borderColor: "border-blue-200 dark:border-blue-800",
    description: "Fresh patent ideas awaiting assignment",
  },
  {
    id: "warm",
    label: "Warm", 
    sublabel: "In Review",
    icon: ThermometerSun,
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-200 dark:border-orange-800",
    description: "Assigned to expert for validation",
  },
  {
    id: "hot",
    label: "Hot",
    sublabel: "Validated",
    icon: Flame,
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-200 dark:border-red-800",
    description: "Expert-validated and ready to file",
  },
  {
    id: "won",
    label: "Won",
    sublabel: "Filed",
    icon: Trophy,
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
    borderColor: "border-yellow-200 dark:border-yellow-800",
    description: "Filed with USPTO",
  },
] as const;

const DEFAULT_ITEMS_TO_SHOW = 10;

export function WorkflowPipeline({ patents, onPatentClick, onStatusChange }: WorkflowPipelineProps) {
  // All stages start collapsed by default
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({
    cold: false,
    warm: false,
    hot: false,
    won: false,
    rejected: false,
  });

  // Map legacy statuses to new workflow statuses
  const normalizeStatus = (status: string | null | undefined): "cold" | "warm" | "hot" | "won" | "rejected" => {
    const statusMap: Record<string, "cold" | "warm" | "hot" | "won" | "rejected"> = {
      "open": "cold",
      "assigned": "warm",
      "in_review": "warm",
      "validated": "hot",
      "cold": "cold",
      "warm": "warm",
      "hot": "hot",
      "won": "won",
      "rejected": "rejected"
    };
    return statusMap[status || ""] || "cold";
  };

  const patentsByStage = useMemo(() => {
    const grouped: Record<string, SavedPatent[]> = {
      cold: [],
      warm: [],
      hot: [],
      won: [],
      rejected: [],
    };

    patents.forEach((patent) => {
      const normalizedStatus = normalizeStatus(patent.status);
      grouped[normalizedStatus].push(patent);
    });

    return grouped;
  }, [patents]);

  const getIdeasCount = (patent: SavedPatent) => {
    if (typeof patent.ideas === "string") {
      try {
        return JSON.parse(patent.ideas).length;
      } catch {
        return 0;
      }
    }
    return Array.isArray(patent.ideas) ? patent.ideas.length : 0;
  };

  const toggleStage = (stageId: string) => {
    setExpandedStages(prev => ({
      ...prev,
      [stageId]: !prev[stageId]
    }));
  };

  const getAvailableStatuses = (currentStatus: string) => {
    return WORKFLOW_STAGES.filter(stage => stage.id !== currentStatus).map(stage => ({
      id: stage.id,
      label: stage.label,
      icon: stage.icon,
      color: stage.color,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Pipeline Progress Bar */}
      <div className="flex items-center gap-2">
        {WORKFLOW_STAGES.map((stage, index) => (
          <div key={stage.id} className="flex items-center flex-1">
            <div className="flex-1">
              <div className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-3 border-2",
                stage.bgColor,
                stage.borderColor
              )}>
                <stage.icon className={cn("h-5 w-5", stage.color)} />
                <div className="flex-1">
                  <p className={cn("font-semibold text-sm", stage.color)}>{stage.label}</p>
                  <p className="text-xs text-muted-foreground">{patentsByStage[stage.id]?.length || 0} patents</p>
                </div>
              </div>
            </div>
            {index < WORKFLOW_STAGES.length - 1 ? (
              <ArrowRight className="h-5 w-5 mx-2 text-muted-foreground flex-shrink-0" />
            ) : null}
          </div>
        ))}
        
        {/* Rejected Section */}
        {patentsByStage.rejected && patentsByStage.rejected.length > 0 ? (
          <>
            <div className="w-px h-12 bg-border mx-2" />
            <div className="flex items-center gap-2 rounded-lg px-4 py-3 border-2 bg-gray-50 dark:bg-gray-950/30 border-gray-200 dark:border-gray-800 min-w-[140px]">
              <X className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              <div>
                <p className="font-semibold text-sm text-gray-600 dark:text-gray-400">Rejected</p>
                <p className="text-xs text-muted-foreground">{patentsByStage.rejected.length} patents</p>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Collapsible Stage Sections */}
      <div className="space-y-4">
        {WORKFLOW_STAGES.map((stage) => {
          const stagePatents = patentsByStage[stage.id] || [];
          const isExpanded = expandedStages[stage.id];
          const visiblePatents = isExpanded ? stagePatents : stagePatents.slice(0, DEFAULT_ITEMS_TO_SHOW);
          const hasMore = stagePatents.length > DEFAULT_ITEMS_TO_SHOW;

          return (
            <div key={stage.id} className="space-y-3">
              {/* Stage Header */}
              <div className={cn(
                "rounded-lg p-4 border-2",
                stage.bgColor,
                stage.borderColor
              )}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <stage.icon className={cn("h-6 w-6", stage.color)} />
                    <div>
                      <h3 className={cn("font-bold text-lg", stage.color)}>{stage.label}</h3>
                      <p className="text-sm text-muted-foreground">{stage.sublabel} • {stagePatents.length} patents</p>
                    </div>
                  </div>
                  
                  {stagePatents.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleStage(stage.id)}
                      data-testid={`button-toggle-${stage.id}`}
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-4 w-4 mr-1" />
                          Collapse
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4 mr-1" />
                          Expand ({stagePatents.length})
                        </>
                      )}
                    </Button>
                  ) : null}
                </div>
              </div>

              {/* Patent List - Only shown when expanded */}
              {stagePatents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
                  No patent ideas in this stage
                </div>
              ) : isExpanded ? (
                <ScrollArea className={stagePatents.length > DEFAULT_ITEMS_TO_SHOW ? "h-[600px]" : ""}>
                  <div className="space-y-2">
                    {stagePatents.map((patent) => (
                      <Card 
                        key={patent.id} 
                        className="hover-elevate"
                        data-testid={`patent-card-${patent.id}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            {/* Patent Info - Clickable */}
                            <div 
                              className="flex-1 cursor-pointer"
                              onClick={() => onPatentClick?.(patent)}
                            >
                              <div className="flex items-start gap-3">
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-semibold text-sm line-clamp-1">
                                    {patent.request?.industry || "Unknown Industry"}
                                  </h4>
                                  <p className="text-xs text-muted-foreground line-clamp-1">
                                    {patent.request?.subdomain || "General"}
                                  </p>
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                    {patent.request?.problem || "No problem statement"}
                                  </p>
                                </div>
                                
                                <Badge variant="secondary" className="text-xs flex-shrink-0">
                                  {getIdeasCount(patent)} ideas
                                </Badge>
                              </div>
                            </div>

                            {/* Status Change Dropdown */}
                            {onStatusChange ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    className="flex-shrink-0"
                                    data-testid={`button-status-menu-${patent.id}`}
                                  >
                                    <MoveRight className="h-4 w-4 mr-1" />
                                    Move
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {getAvailableStatuses(stage.id).map((targetStatus) => (
                                    <DropdownMenuItem
                                      key={targetStatus.id}
                                      onClick={() => onStatusChange(patent.id, targetStatus.id)}
                                      data-testid={`menu-item-${targetStatus.id}-${patent.id}`}
                                    >
                                      <targetStatus.icon className={cn("h-4 w-4 mr-2", targetStatus.color)} />
                                      Move to {targetStatus.label}
                                    </DropdownMenuItem>
                                  ))}
                                  <DropdownMenuItem
                                    onClick={() => onStatusChange(patent.id, "rejected")}
                                    className="text-destructive"
                                    data-testid={`menu-item-rejected-${patent.id}`}
                                  >
                                    <X className="h-4 w-4 mr-2" />
                                    Reject
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : null}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
