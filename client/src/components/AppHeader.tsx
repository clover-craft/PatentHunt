import { Button } from "@/components/ui/button";
import { Lightbulb, LayoutDashboard, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

export function AppHeader() {
  const [location] = useLocation();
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

  return (
    <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Lightbulb className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-app-title">
                {isDashboardPage ? "Patent Dashboard" : "Patent Idea Generator"}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isDashboardPage ? "Your Saved Patent Ideas" : "AI-Powered IP Discovery Tool"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <span className="text-sm text-muted-foreground mr-2" data-testid="text-username">
                {user.username}
              </span>
            )}
            {isHomePage && (
              <Link href="/dashboard">
                <Button variant="outline" data-testid="button-view-dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  View Dashboard
                </Button>
              </Link>
            )}
            {isDashboardPage && (
              <Link href="/">
                <Button data-testid="button-new-patent">
                  <Lightbulb className="mr-2 h-4 w-4" />
                  Generate New
                </Button>
              </Link>
            )}
            <Button
              variant="outline"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
