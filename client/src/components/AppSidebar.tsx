import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Lightbulb,
  LayoutDashboard,
  Briefcase,
  User,
  DollarSign,
  Shield,
  LogOut,
  Plus,
  FileText,
  Users,
  Settings,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  PanelLeftClose,
  PanelLeft,
  Home,
  Sparkles,
  MessageSquare,
  Workflow,
  Bell,
  Snowflake,
  ThermometerSun,
  Flame,
  Trophy,
  XCircle,
  Building2,
  Bot,
} from "lucide-react";

// Pipeline stage configuration
const pipelineStages = [
  { id: "cold", label: "Cold", icon: Snowflake, color: "text-blue-400" },
  { id: "warm", label: "Warm", icon: ThermometerSun, color: "text-orange-400" },
  { id: "hot", label: "Hot", icon: Flame, color: "text-red-500" },
  { id: "won", label: "Won", icon: Trophy, color: "text-yellow-500" },
  { id: "rejected", label: "Rejected", icon: XCircle, color: "text-muted-foreground" },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { user, isAuthenticated, isAdmin, role } = useAuth();
  const { toast } = useToast();
  const { state, toggleSidebar } = useSidebar();
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");

  // Fetch patent stats for sidebar
  const { data: patentStats } = useQuery<{ total: number; byStatus: Record<string, number> }>({
    queryKey: ["/api/patents/stats"],
    enabled: isAuthenticated,
  });

  // Fetch industries for selector
  const { data: industries } = useQuery<Array<{ id: number; name: string }>>({
    queryKey: ["/api/industries"],
    enabled: isAuthenticated,
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Logged out",
        description: "You have been logged out successfully",
      });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to log out",
        variant: "destructive",
      });
    },
  });

  // Check if current path matches
  const isActive = (path: string) => {
    if (path === "/") return location === "/";
    // Handle query parameters for pipeline view
    if (path.includes("?view=pipeline")) {
      const urlParams = new URLSearchParams(window.location.search);
      return location === "/dashboard" && urlParams.get("view") === "pipeline";
    }
    // Don't highlight /dashboard if we're on pipeline view
    if (path === "/dashboard" && !path.includes("?")) {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("view") === "pipeline") return false;
    }
    return location.startsWith(path.split("?")[0]);
  };

  // Define menu items based on role
  const getMainMenuItems = () => {
    if (!isAuthenticated) {
      return [
        {
          id: "sidebar-nav-home",
          label: "Home",
          href: "/",
          icon: Home,
        },
        {
          id: "sidebar-nav-generate",
          label: "Generate Patent",
          href: "/visitor/generate",
          icon: Sparkles,
        },
        {
          id: "sidebar-nav-opportunities",
          label: "Expert Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
        },
      ];
    }

    // Admin navigation
    if (role === "admin") {
      return [
        {
          id: "sidebar-nav-generate",
          label: "Generate Patent",
          href: "/generate",
          icon: Sparkles,
        },
        {
          id: "sidebar-nav-my-patents",
          label: "Patent Ideas",
          href: "/dashboard",
          icon: FileText,
        },
        {
          id: "sidebar-nav-opportunities",
          label: "Expert Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
        },
      ];
    }

    // Expert navigation
    if (role === "expert") {
      return [
        {
          id: "sidebar-nav-home",
          label: "Expert Home",
          href: "/home",
          icon: Home,
        },
        {
          id: "sidebar-nav-opportunities",
          label: "Find Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
        },
        {
          id: "sidebar-nav-review",
          label: "My Reviews",
          href: "/experts/review",
          icon: FileText,
        },
        {
          id: "sidebar-nav-earnings",
          label: "Earnings",
          href: "/earnings",
          icon: DollarSign,
        },
        {
          id: "sidebar-nav-referrals",
          label: "Referrals",
          href: "/referrals",
          icon: Users,
        },
      ];
    }

    // Investor navigation
    if (role === "investor") {
      return [
        {
          id: "sidebar-nav-opportunities",
          label: "Investment Opportunities",
          href: "/experts/opportunities",
          icon: Briefcase,
        },
      ];
    }

    // Inventor navigation (default)
    return [
      {
        id: "sidebar-nav-generate",
        label: "Generate Patent",
        href: "/generate",
        icon: Sparkles,
      },
      {
        id: "sidebar-nav-my-patents",
        label: "Patent Ideas",
        href: "/dashboard",
        icon: FileText,
      },
    ];
  };

  const mainMenuItems = getMainMenuItems();

  // Check if we're on a pipeline stage
  const isPipelineView = location === "/dashboard" && new URLSearchParams(window.location.search).get("view") === "pipeline";
  const currentStage = new URLSearchParams(window.location.search).get("stage");

  return (
    <Sidebar collapsible="icon" className="border-r">
      {/* Header with Logo and Stats */}
      <SidebarHeader className="border-b pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              asChild
              id="sidebar-logo"
              tooltip="PatentHunt.AI"
            >
              <Link href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Lightbulb className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">PatentHunt.AI</span>
                  <span className="text-xs text-muted-foreground">
                    {role === "admin" ? "Admin" : role === "expert" ? "Expert" : "Inventor"}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Patent Count - Only show when expanded and authenticated */}
        {isAuthenticated && state === "expanded" && (
          <div className="mt-3 px-2">
            <Link href="/dashboard" className="flex items-center justify-between text-xs hover-elevate rounded-md p-1 -m-1 cursor-pointer" data-testid="link-patent-count">
              <span className="text-muted-foreground">Total Patents</span>
              <Badge variant="secondary" className="font-mono">
                {patentStats?.total?.toLocaleString() ?? "..."}
              </Badge>
            </Link>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        {/* Quick Actions */}
        {isAuthenticated && (role === "inventor" || role === "admin") && (
          <SidebarGroup>
            <SidebarGroupLabel>Quick Actions</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    id="sidebar-action-new-patent"
                    tooltip="Generate New Patent"
                  >
                    <Link href="/generate">
                      <Plus className="size-4" />
                      <span>New Patent Ideas</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarSeparator />

        {/* Industry Selector - Only show when expanded and authenticated */}
        {isAuthenticated && state === "expanded" && industries && industries.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="flex items-center gap-2">
              <Building2 className="size-3" />
              Industry Filter
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="px-2">
                <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                  <SelectTrigger className="h-8 text-xs" data-testid="sidebar-industry-select">
                    <SelectValue placeholder="All Industries" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Industries</SelectItem>
                    {industries.map((industry) => (
                      <SelectItem key={industry.id} value={String(industry.id)}>
                        {industry.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarSeparator />

        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.href)}
                    id={item.id}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.label}</span>
                      {item.badge && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          {item.badge}
                        </Badge>
                      )}
                      {isActive(item.href) && !item.badge && (
                        <ChevronRight className="ml-auto size-4 text-primary" />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}

              {/* Pipeline View with Sub-tabs */}
              {isAuthenticated && (role === "admin" || role === "inventor") && (
                <Collapsible
                  open={pipelineOpen || isPipelineView}
                  onOpenChange={setPipelineOpen}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip="Pipeline View"
                        id="sidebar-nav-pipeline"
                        isActive={isPipelineView}
                      >
                        <Workflow className="size-4" />
                        <span>Pipeline View</span>
                        <ChevronDown className="ml-auto size-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {/* All Stages */}
                        <SidebarMenuSubItem>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isPipelineView && !currentStage}
                          >
                            <Link href="/dashboard?view=pipeline">
                              <Workflow className="size-3" />
                              <span>All Stages</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                        {/* Individual Stages */}
                        {pipelineStages.map((stage) => (
                          <SidebarMenuSubItem key={stage.id}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={isPipelineView && currentStage === stage.id}
                            >
                              <Link href={`/dashboard?view=pipeline&stage=${stage.id}`}>
                                <stage.icon className={`size-3 ${stage.color}`} />
                                <span>{stage.label}</span>
                                {patentStats?.byStatus?.[stage.id] !== undefined && (
                                  <Badge variant="outline" className="ml-auto text-[10px] h-4 px-1">
                                    {patentStats.byStatus[stage.id]}
                                  </Badge>
                                )}
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Tools Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={isActive("/ai-assistant")}
                  id="sidebar-nav-ai-assistant"
                  tooltip="AI Patent Assistant"
                >
                  <Link href="/ai-assistant">
                    <Bot className="size-4" />
                    <span>AI Assistant</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Admin Section - Only visible to admins */}
        {role === "admin" && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Admin</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/admin") && !isActive("/admin/feedback")}
                      id="sidebar-nav-admin-dashboard"
                      tooltip="Admin Dashboard"
                    >
                      <Link href="/admin">
                        <Shield className="size-4" />
                        <span>Dashboard</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/admin/feedback")}
                      id="sidebar-nav-feedback"
                      tooltip="Feedback Admin"
                    >
                      <Link href="/admin/feedback">
                        <MessageSquare className="size-4" />
                        <span>Feedback</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/notifications")}
                      id="sidebar-nav-notifications"
                      tooltip="Notifications"
                    >
                      <Link href="/notifications">
                        <Bell className="size-4" />
                        <span>Notifications</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        <SidebarSeparator />

        {/* Account Section */}
        <SidebarGroup>
          <SidebarGroupLabel>Account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {isAuthenticated ? (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/profile")}
                      id="sidebar-nav-profile"
                      tooltip="Profile"
                    >
                      <Link href="/profile">
                        <User className="size-4" />
                        <span>Profile</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      id="sidebar-action-logout"
                      tooltip="Logout"
                      onClick={() => logoutMutation.mutate()}
                      disabled={logoutMutation.isPending}
                    >
                      <LogOut className="size-4" />
                      <span>Logout</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </>
              ) : (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/login")}
                      id="sidebar-nav-login"
                      tooltip="Login"
                    >
                      <Link href="/login">
                        <User className="size-4" />
                        <span>Login</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive("/register")}
                      id="sidebar-nav-register"
                      tooltip="Register"
                    >
                      <Link href="/register">
                        <Plus className="size-4" />
                        <span>Register</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {/* Footer - matches SidebarGroup padding for alignment with menu */}
      <SidebarFooter className="border-t p-2">
        <SidebarMenu>
          {/* Collapse/Expand Button */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleSidebar}
              id="sidebar-toggle-collapse"
              tooltip={state === "expanded" ? "Collapse sidebar (⌘B)" : "Expand sidebar (⌘B)"}
            >
              {state === "expanded" ? (
                <>
                  <PanelLeftClose className="size-4" />
                  <span>Collapse</span>
                </>
              ) : (
                <PanelLeft className="size-4" />
              )}
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Theme Toggle and User - matches SidebarMenuButton p-2 styling */}
          <SidebarMenuItem>
            <div className="flex w-full items-center gap-2 rounded-md p-2 text-sm">
              <ThemeToggle />
              {state === "expanded" && user && (
                <span className="text-xs text-muted-foreground truncate flex-1 text-right">
                  {user.username}
                </span>
              )}
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
