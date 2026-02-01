import { Badge } from "@/components/ui/badge";
import { Trophy, Flame, ThermometerSun, Snowflake, XCircle, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type PatentStatus = "cold" | "warm" | "hot" | "won" | "rejected";

interface StatusBadgeProps {
  status: PatentStatus;
  className?: string;
  onStatusChange?: (newStatus: PatentStatus) => void;
  disabled?: boolean;
}

const STATUS_CONFIG: Record<PatentStatus, { label: string; shortLabel: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: typeof Snowflake; customClass: string }> = {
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

const STATUS_ORDER: PatentStatus[] = ["cold", "warm", "hot", "won", "rejected"];

export function StatusBadge({ status, className, onStatusChange, disabled }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.cold;
  const Icon = config.icon;

  if (!onStatusChange) {
    return (
      <Badge 
        variant={config.variant} 
        className={`flex items-center gap-1 ${config.customClass} ${className || ""}`}
        data-testid={`badge-status-${status}`}
      >
        <Icon className="h-3 w-3" />
        <span>{config.label}</span>
      </Badge>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <Badge 
          variant={config.variant} 
          className={`flex items-center gap-1 cursor-pointer ${config.customClass} ${className || ""}`}
          data-testid={`badge-status-${status}`}
        >
          <Icon className="h-3 w-3" />
          <span>{config.label}</span>
          <ChevronDown className="h-3 w-3 ml-1" />
        </Badge>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {STATUS_ORDER.map((s) => {
          const itemConfig = STATUS_CONFIG[s];
          const ItemIcon = itemConfig.icon;
          return (
            <DropdownMenuItem
              key={s}
              onClick={() => onStatusChange(s)}
              className={`flex items-center gap-2 ${s === status ? "bg-accent" : ""}`}
              data-testid={`dropdown-status-${s}`}
            >
              <ItemIcon className="h-4 w-4" />
              <span>{itemConfig.label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
