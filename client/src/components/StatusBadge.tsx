import { Badge } from "@/components/ui/badge";
import { Trophy, Flame, ThermometerSun, Snowflake, XCircle } from "lucide-react";

type PatentStatus = "cold" | "warm" | "hot" | "won" | "rejected";

interface StatusBadgeProps {
  status: PatentStatus;
  className?: string;
}

const STATUS_CONFIG: Record<PatentStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: typeof Snowflake; customClass: string }> = {
  cold: {
    label: "Cold - New Idea",
    variant: "outline",
    icon: Snowflake,
    customClass: "text-blue-600 border-blue-300 dark:text-blue-400 dark:border-blue-700",
  },
  warm: {
    label: "Warm - In Review",
    variant: "secondary",
    icon: ThermometerSun,
    customClass: "text-orange-600 border-orange-300 bg-orange-50 dark:text-orange-400 dark:border-orange-700 dark:bg-orange-950/30",
  },
  hot: {
    label: "Hot - Validated",
    variant: "default",
    icon: Flame,
    customClass: "bg-red-500 hover:bg-red-600 text-white border-red-600 dark:bg-red-600 dark:hover:bg-red-700",
  },
  won: {
    label: "Won - Filed",
    variant: "default",
    icon: Trophy,
    customClass: "bg-yellow-500 hover:bg-yellow-600 text-black border-yellow-600 dark:bg-yellow-600 dark:hover:bg-yellow-700",
  },
  rejected: {
    label: "Rejected",
    variant: "destructive",
    icon: XCircle,
    customClass: "",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.cold;
  const Icon = config.icon;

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
