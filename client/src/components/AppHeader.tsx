import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lightbulb, LayoutDashboard, LogOut, Search as SearchIcon, MessageSquare, Briefcase } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface AppHeaderProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export function AppHeader({ searchQuery = "", onSearchChange }: AppHeaderProps = {}) {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();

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
      // Redirect to login page after successful logout
      setLocation("/login");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to log out",
        variant: "destructive",
      });
    },
  });

  const isHomePage = location === "/";
  const isDashboardPage = location === "/dashboard";
  const isFeedbackAdminPage = location === "/admin/feedback";
  const isExpertJobsPage = location.startsWith("/experts/");
  const isAdminJobsPage = location === "/admin/jobs";

  return (
    <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-2 sm:p-3 rounded-xl animate-color-cycle flex-shrink-0">
              <Lightbulb className="h-6 sm:h-8 w-6 sm:w-8 text-white drop-shadow-lg" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold" data-testid="text-app-title">
                PatentHunt.AI
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">
                {isDashboardPage ? "Your Patents" : "Matching Human Experts to Patent Projects"}
              </p>
            </div>
          </div>
          
          {isDashboardPage && onSearchChange && (
            <div className="relative w-full sm:flex-1 sm:max-w-md order-3 sm:order-2">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search patents..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9 text-sm"
                data-testid="input-search"
              />
            </div>
          )}
          
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 justify-end ml-auto sm:ml-0 order-2 sm:order-3">
            {user && (
              <span className="hidden sm:block text-sm text-muted-foreground" data-testid="text-username">
                {user.username}
              </span>
            )}
            {isHomePage && (
              <>
                <Link href="/dashboard" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-view-dashboard">
                    <LayoutDashboard className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">View Dashboard</span>
                    <span className="sm:hidden">Dashboard</span>
                  </Button>
                </Link>
                <Link href="/experts/opportunities" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-expert-jobs">
                    <Briefcase className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Expert Jobs</span>
                    <span className="sm:hidden">Jobs</span>
                  </Button>
                </Link>
              </>
            )}
            {isDashboardPage && (
              <>
                <Link href="/experts/opportunities" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-expert-jobs">
                    <Briefcase className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Expert Jobs</span>
                    <span className="sm:hidden">Jobs</span>
                  </Button>
                </Link>
                <Link href="/admin/feedback" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-feedback-admin">
                    <MessageSquare className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Expert Feedback</span>
                    <span className="sm:hidden">Feedback</span>
                  </Button>
                </Link>
                <Link href="/" className="group hover:underline">
                  <Button size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-new-patent">
                    <Lightbulb className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Generate New</span>
                    <span className="sm:hidden">New</span>
                  </Button>
                </Link>
              </>
            )}
            {(isFeedbackAdminPage || isAdminJobsPage) && (
              <Link href="/dashboard" className="group hover:underline">
                <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-back-dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  <span className="hidden sm:inline">Back to Dashboard</span>
                  <span className="sm:hidden">Back</span>
                </Button>
              </Link>
            )}
            {isExpertJobsPage && (
              <>
                <Link href="/dashboard" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-back-dashboard">
                    <LayoutDashboard className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Dashboard</span>
                    <span className="sm:hidden">Dashboard</span>
                  </Button>
                </Link>
                <Link href="/admin/jobs" className="group hover:underline">
                  <Button variant="outline" size="sm" className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]" data-testid="button-admin-jobs">
                    <MessageSquare className="mr-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    <span className="hidden sm:inline">Admin Jobs</span>
                    <span className="sm:hidden">Admin</span>
                  </Button>
                </Link>
              </>
            )}
            <Button
              variant="outline"
              size="sm"
              className="transition-all duration-300 hover:bg-transparent hover:text-blue-400 hover:border-blue-400 hover:shadow-[0_0_20px_rgba(59,130,246,0.5)]"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
              <span className="sm:hidden">Exit</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
