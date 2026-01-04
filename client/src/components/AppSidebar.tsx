import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  ChevronLeft,
  PanelLeftClose,
  PanelLeft,
  Home,
  Sparkles,
  MessageSquare,
  Workflow,
} from "lucide-react";

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { user, isAuthenticated, isAdmin, role } = useAuth();
  const { toast } = useToast();
  const { state, toggleSidebar } = useSidebar();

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
          id: "sidebar-nav-admin-dashboard",
          label: "Admin Dashboard",
          href: "/admin",
          icon: Shield,
          badge: "Admin",
        },
        {
          id: "sidebar-nav-generate",
          label: "Generate Patent",
          href: "/generate",
          icon: Sparkles,
        },
        {
          id: "sidebar-nav-my-patents",
          label: "My Patent Ideas",
          href: "/dashboard",
          icon: FileText,
        },
        {
          id: "sidebar-nav-pipeline",
          label: "Pipeline View",
          href: "/dashboard?view=pipeline",
          icon: Workflow,
        },
        {
          id: "sidebar-nav-opportunities",
          label: "Expert Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
        },
        {
          id: "sidebar-nav-feedback",
          label: "Feedback Admin",
          href: "/admin/feedback",
          icon: MessageSquare,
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
        label: "My Patents",
        href: "/dashboard",
        icon: FileText,
      },
      {
        id: "sidebar-nav-pipeline",
        label: "Pipeline View",
        href: "/dashboard?view=pipeline",
        icon: Workflow,
      },
    ];
  };

  const mainMenuItems = getMainMenuItems();

  return (
    <Sidebar collapsible="icon" className="border-r">
      {/* Header with Logo */}
      <SidebarHeader className="border-b">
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
                      {isActive(item.href) && (
                        <ChevronRight className="ml-auto size-4 text-primary" />
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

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
      {/* Footer */}
      <SidebarFooter className="border-t">
        <SidebarMenu>
          {/* Collapse/Expand Button */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleSidebar}
              id="sidebar-toggle-collapse"
              tooltip={state === "expanded" ? "Collapse sidebar (⌘B)" : "Expand sidebar (⌘B)"}
              className="justify-center"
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

          <SidebarSeparator />

          {/* Theme and User */}
          <SidebarMenuItem>
            <div className="flex items-center justify-between px-2 py-1">
              <ThemeToggle />
              {state === "expanded" && user && (
                <span className="text-xs text-muted-foreground truncate max-w-[100px]">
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
