import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trophy, Flame, ThermometerSun, Snowflake, XCircle } from "lucide-react";

type PatentStatus = "cold" | "warm" | "hot" | "won" | "rejected";

interface StatusSelectorProps {
  patentId: string;
  currentStatus: PatentStatus;
  onStatusChange: (patentId: string, newStatus: PatentStatus) => void;
  disabled?: boolean;
  className?: string;
}

const STATUS_CONFIG: Record<PatentStatus, { 
  label: string; 
  variant: "default" | "secondary" | "outline" | "destructive"; 
  icon: typeof Snowflake; 
  customClass: string;
  shortLabel: string;
}> = {
  cold: {
    label: "Cold - New Idea",
    shortLabel: "Cold",
    variant: "outline",
    icon: Snowflake,
    customClass: "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700",
  },
  warm: {
    label: "Warm - In Review",
    shortLabel: "Warm",
    variant: "secondary",
    icon: ThermometerSun,
    customClass: "text-orange-600 border-orange-300 bg-orange-50 dark:text-orange-400 dark:border-orange-700 dark:bg-orange-950/30",
  },
  hot: {
    label: "Hot - Validated",
    shortLabel: "Hot",
    variant: "default",
    icon: Flame,
    customClass: "bg-red-500 hover:bg-red-600 text-white border-red-600 dark:bg-red-600 dark:hover:bg-red-700",
  },
  won: {
    label: "Won - Filed",
    shortLabel: "Won",
    variant: "default",
    icon: Trophy,
    customClass: "bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-700",
  },
  rejected: {
    label: "Rejected",
    shortLabel: "Rejected",
    variant: "destructive",
    icon: XCircle,
    customClass: "",
  },
};

export function StatusSelector({ 
  patentId, 
  currentStatus, 
  onStatusChange, 
  disabled = false,
  className 
}: StatusSelectorProps) {
  const config = STATUS_CONFIG[currentStatus] || STATUS_CONFIG.cold;
  const Icon = config.icon;

  return (
    <Select
      value={currentStatus}
      onValueChange={(value) => onStatusChange(patentId, value as PatentStatus)}
      disabled={disabled}
    >
      <SelectTrigger 
        className={`h-auto w-auto border-0 bg-transparent p-0 hover:bg-transparent focus:ring-0 focus:ring-offset-0 ${className || ""}`}
        data-testid={`select-status-${patentId}`}
      >
        <Badge 
          variant={config.variant} 
          className={`flex items-center gap-1 cursor-pointer ${config.customClass}`}
          data-testid={`badge-status-${currentStatus}`}
        >
          <Icon className="h-3 w-3" />
          <span>{config.label}</span>
        </Badge>
      </SelectTrigger>
      <SelectContent>
        {Object.entries(STATUS_CONFIG).map(([status, statusConfig]) => {
          const StatusIcon = statusConfig.icon;
          return (
            <SelectItem 
              key={status} 
              value={status}
              data-testid={`option-status-${status}`}
            >
              <div className="flex items-center gap-2">
                <StatusIcon className="h-4 w-4" />
                <span>{statusConfig.label}</span>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
