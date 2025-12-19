import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Lightbulb,
  Sparkles,
  Shield,
  Award,
  FileText,
  Upload,
  Users,
  Briefcase,
  TrendingUp,
  Plus,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";

interface EmptyStateProps {
  type?: "patents" | "batch" | "feedback" | "experts" | "jobs" | "generic";
  title?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  icon?: LucideIcon;
}

const EMPTY_STATE_CONFIGS: Record<string, {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
  features: { icon: LucideIcon; label: string }[];
}> = {
  patents: {
    icon: Lightbulb,
    title: "No Patent Ideas Yet",
    description: "Generate your first AI-powered patent idea and start building your IP portfolio.",
    actionLabel: "Generate Patent Idea",
    actionHref: "/generate",
    secondaryActionLabel: "Bulk Import CSV",
    secondaryActionHref: "/generate",
    features: [
      { icon: Shield, label: "USPTO Compliance" },
      { icon: Award, label: "Expert Validation" },
      { icon: Sparkles, label: "AI-Powered Analysis" },
    ],
  },
  batch: {
    icon: Upload,
    title: "No Batch Jobs",
    description: "Import a CSV file to generate multiple patent ideas at once.",
    actionLabel: "Import CSV",
    actionHref: "/generate",
    features: [
      { icon: FileText, label: "Bulk Processing" },
      { icon: TrendingUp, label: "Progress Tracking" },
      { icon: Sparkles, label: "Auto-Generation" },
    ],
  },
  feedback: {
    icon: Users,
    title: "No Feedback Yet",
    description: "Share your patents with experts to get professional feedback.",
    actionLabel: "View Patents",
    actionHref: "/dashboard",
    features: [
      { icon: Award, label: "Expert Reviews" },
      { icon: Shield, label: "Viability Scores" },
      { icon: TrendingUp, label: "Improvement Tips" },
    ],
  },
  experts: {
    icon: Briefcase,
    title: "No Experts Found",
    description: "Experts help validate and improve your patent ideas.",
    actionLabel: "Browse Opportunities",
    actionHref: "/experts/opportunities",
    features: [
      { icon: Users, label: "Industry Experts" },
      { icon: Award, label: "Verified Profiles" },
      { icon: FileText, label: "Detailed Reviews" },
    ],
  },
  jobs: {
    icon: Briefcase,
    title: "No Open Jobs",
    description: "Check back later for new expert review opportunities.",
    actionLabel: "Refresh",
    actionHref: "/experts/opportunities",
    features: [
      { icon: TrendingUp, label: "Competitive Pay" },
      { icon: Lightbulb, label: "Diverse Projects" },
      { icon: Award, label: "Grow Portfolio" },
    ],
  },
  generic: {
    icon: FileText,
    title: "Nothing Here Yet",
    description: "This section is empty. Get started by taking an action.",
    actionLabel: "Get Started",
    actionHref: "/",
    features: [],
  },
};

export function EmptyState({
  type = "patents",
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
  icon,
}: EmptyStateProps) {
  const config = EMPTY_STATE_CONFIGS[type];
  const IconComponent = icon || config.icon;
  const displayTitle = title || config.title;
  const displayDescription = description || config.description;
  const displayActionLabel = actionLabel || config.actionLabel;
  const displayActionHref = actionHref || config.actionHref;
  const displaySecondaryLabel = secondaryActionLabel || config.secondaryActionLabel;
  const displaySecondaryHref = secondaryActionHref || config.secondaryActionHref;

  return (
    <div
      className="text-center space-y-6 py-12 relative"
      id={`empty-state-${type}`}
    >
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden opacity-50 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-secondary/5 rounded-full blur-3xl"></div>
      </div>

      {/* Main icon with glow effect */}
      <div className="flex justify-center relative z-10">
        <div className="relative group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/30 to-secondary/30 blur-2xl rounded-xl animate-pulse group-hover:from-primary/50 group-hover:to-secondary/50 transition-all duration-300"></div>
          <div className="relative p-8 bg-gradient-to-br from-primary to-primary/80 rounded-xl shadow-2xl backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:shadow-[0_0_40px_rgba(var(--primary),0.4)]">
            <IconComponent className="h-16 w-16 text-primary-foreground transition-transform duration-300 group-hover:scale-110" />
          </div>
        </div>
      </div>

      {/* Text content */}
      <div className="space-y-3 max-w-2xl mx-auto relative z-10">
        <h3 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
          {displayTitle}
        </h3>
        <p className="text-muted-foreground leading-relaxed text-lg">
          {displayDescription}
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 relative z-10">
        {onAction ? (
          <Button
            size="lg"
            onClick={onAction}
            className="gap-2 min-w-[200px]"
            id={`empty-state-${type}-action`}
          >
            <Plus className="h-5 w-5" />
            {displayActionLabel}
          </Button>
        ) : (
          <Link href={displayActionHref}>
            <Button
              size="lg"
              className="gap-2 min-w-[200px]"
              id={`empty-state-${type}-action`}
            >
              <Plus className="h-5 w-5" />
              {displayActionLabel}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        )}

        {displaySecondaryLabel && displaySecondaryHref && (
          <Link href={displaySecondaryHref}>
            <Button
              size="lg"
              variant="outline"
              className="gap-2 min-w-[200px]"
              id={`empty-state-${type}-secondary-action`}
            >
              <Upload className="h-5 w-5" />
              {displaySecondaryLabel}
            </Button>
          </Link>
        )}
      </div>

      {/* Feature highlights */}
      {config.features.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-8 relative z-10">
          {config.features.map((feature, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 bg-card/50 backdrop-blur-sm border border-border rounded-lg p-4 hover:bg-card/80 transition-colors"
              id={`empty-state-${type}-feature-${idx}`}
            >
              <feature.icon className="h-5 w-5 text-primary flex-shrink-0" />
              <span className="text-sm text-foreground font-medium">
                {feature.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Compact empty state for inline use
 */
export function EmptyStateCompact({
  icon: Icon = FileText,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="border-dashed" id="empty-state-compact">
      <CardContent className="flex flex-col items-center justify-center py-8 text-center">
        <div className="p-3 bg-muted rounded-full mb-4">
          <Icon className="h-6 w-6 text-muted-foreground" />
        </div>
        <h4 className="font-medium mb-1">{title}</h4>
        {description && (
          <p className="text-sm text-muted-foreground mb-4 max-w-xs">
            {description}
          </p>
        )}
        {actionLabel && (onAction || actionHref) && (
          onAction ? (
            <Button size="sm" onClick={onAction} id="empty-state-compact-action">
              {actionLabel}
            </Button>
          ) : (
            <Link href={actionHref!}>
              <Button size="sm" id="empty-state-compact-action">
                {actionLabel}
              </Button>
            </Link>
          )
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Error state component
 */
export function ErrorState({
  title = "Something went wrong",
  description = "We encountered an error. Please try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="text-center py-12 space-y-4" id="error-state">
      <div className="p-4 bg-destructive/10 rounded-full w-fit mx-auto">
        <Shield className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="text-muted-foreground max-w-md mx-auto">{description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" id="error-state-retry">
          Try Again
        </Button>
      )}
    </div>
  );
}
