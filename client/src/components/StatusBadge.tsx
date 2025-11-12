import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, Eye, XCircle, FileText } from "lucide-react";

type PatentStatus = "open" | "assigned" | "in_review" | "validated" | "rejected";

interface StatusBadgeProps {
  status: PatentStatus;
  className?: string;
}

const STATUS_CONFIG: Record<PatentStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive"; icon: typeof Clock }> = {
  open: {
    label: "Open",
    variant: "outline",
    icon: FileText,
  },
  assigned: {
    label: "Assigned",
    variant: "secondary",
    icon: Clock,
  },
  in_review: {
    label: "Under Expert Review",
    variant: "default",
    icon: Eye,
  },
  validated: {
    label: "Validated",
    variant: "default",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    variant: "destructive",
    icon: XCircle,
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  const Icon = config.icon;

  const customStyles = status === "validated" 
    ? "bg-green-500 hover:bg-green-600 text-white border-green-600"
    : "";

  return (
    <Badge 
      variant={config.variant} 
      className={`flex items-center gap-1 ${customStyles} ${className || ""}`}
      data-testid={`badge-status-${status}`}
    >
      <Icon className="h-3 w-3" />
      <span>{config.label}</span>
    </Badge>
  );
}
