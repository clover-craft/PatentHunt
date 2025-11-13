import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Snowflake, 
  Flame, 
  Trophy, 
  ThermometerSun,
  X,
  ArrowRight,
  Eye,
  CheckCircle2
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

export function WorkflowPipeline({ patents, onPatentClick, onStatusChange }: WorkflowPipelineProps) {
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

  const getNextStatus = (currentStatus: string) => {
    const stages = ["cold", "warm", "hot", "won"];
    const currentIndex = stages.indexOf(currentStatus);
    return currentIndex < stages.length - 1 ? stages[currentIndex + 1] : null;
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
            {index < WORKFLOW_STAGES.length - 1 && (
              <ArrowRight className="h-5 w-5 mx-2 text-muted-foreground flex-shrink-0" />
            )}
          </div>
        ))}
        
        {/* Rejected Section */}
        {patentsByStage.rejected && patentsByStage.rejected.length > 0 && (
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
        )}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {WORKFLOW_STAGES.map((stage) => (
          <div key={stage.id} className="space-y-3">
            <div className={cn("rounded-lg p-4", stage.bgColor)}>
              <div className="flex items-center gap-2 mb-1">
                <stage.icon className={cn("h-5 w-5", stage.color)} />
                <h3 className={cn("font-bold", stage.color)}>{stage.label}</h3>
              </div>
              <p className="text-xs text-muted-foreground">{stage.sublabel}</p>
              <p className="text-xs text-muted-foreground mt-1">{stage.description}</p>
            </div>

            <div className="space-y-3 min-h-[400px]">
              {patentsByStage[stage.id]?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No patents in this stage
                </div>
              ) : (
                patentsByStage[stage.id]?.map((patent) => (
                  <Card 
                    key={patent.id} 
                    className="hover-elevate cursor-pointer"
                    onClick={() => onPatentClick?.(patent)}
                    data-testid={`patent-card-${patent.id}`}
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold line-clamp-2">
                        {patent.request?.industry || "Unknown Industry"}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">{patent.request?.subdomain || "General"}</p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-muted-foreground line-clamp-2">{patent.request?.problem || "No problem statement"}</p>
                      
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs">
                          {getIdeasCount(patent)} ideas
                        </Badge>
                      </div>

                      {patent.assignedExpertName && stage.id === "warm" && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Eye className="h-3 w-3" />
                          <span>{patent.assignedExpertName}</span>
                        </div>
                      )}

                      {onStatusChange && getNextStatus(stage.id) && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextStatus = getNextStatus(stage.id);
                            if (nextStatus) {
                              onStatusChange(patent.id, nextStatus);
                            }
                          }}
                          data-testid={`button-advance-${patent.id}`}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Move to {WORKFLOW_STAGES.find(s => s.id === getNextStatus(stage.id))?.label}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
