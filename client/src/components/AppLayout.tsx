import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Lightbulb,
  Database,
  Users,
  LogOut,
  User,
  DollarSign,
  Briefcase,
  Shield,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, isAuthenticated, isAdmin, role } = useAuth();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const handleLogout = () => {
    logoutMutation.mutate();
    setMobileMenuOpen(false);
  };

  // Define navigation items based on user role
  const getNavItems = () => {
    if (!isAuthenticated) {
      // Visitor navigation - only public pages
      return [
        {
          label: "Browse Expert Opportunities",
          href: "/experts/opportunities",
          icon: Briefcase,
          variant: "ghost" as const,
        },
      ];
    }

    // Admin navigation
    if (role === "admin") {
      return [
        {
          label: "Admin Dashboard",
          href: "/admin",
          icon: Shield,
          variant: "ghost" as const,
        },
        {
          label: "My Patents",
          href: "/dashboard",
          icon: Database,
          variant: "ghost" as const,
        },
        {
          label: "Generate",
          href: "/generate",
          icon: Lightbulb,
          variant: "ghost" as const,
        },
        {
          label: "Expert Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
          variant: "ghost" as const,
        },
      ];
    }

    // Expert navigation
    if (role === "expert") {
      return [
        {
          label: "Expert Jobs",
          href: "/experts/opportunities",
          icon: Briefcase,
          variant: "ghost" as const,
        },
        {
          label: "My Profile",
          href: "/profile",
          icon: User,
          variant: "ghost" as const,
        },
        {
          label: "Earnings",
          href: "/earnings",
          icon: DollarSign,
          variant: "ghost" as const,
        },
      ];
    }

    // Investor navigation
    if (role === "investor") {
      return [
        {
          label: "Investment Opportunities",
          href: "/experts/opportunities",
          icon: Briefcase,
          variant: "ghost" as const,
        },
      ];
    }

    // Inventor navigation (default for authenticated users)
    return [
      {
        label: "My Patents",
        href: "/dashboard",
        icon: Database,
        variant: "ghost" as const,
      },
      {
        label: "Generate",
        href: "/generate",
        icon: Lightbulb,
        variant: "ghost" as const,
      },
    ];
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen flex flex-col">
      {/* NAVIGATION HEADER */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-3 md:px-8">
          <div className="flex h-14 md:h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/">
              <div
                className="group flex items-center gap-1.5 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-md cursor-pointer transition-all duration-300 hover:shadow-[0_0_20px_rgba(59,130,246,0.6)] hover:scale-105"
                data-testid="link-home"
              >
                <Lightbulb className="h-5 w-5 md:h-6 md:w-6 text-primary transition-transform duration-300 group-hover:rotate-12" />
                <span className="font-bold text-base md:text-lg">PatentHunt.AI</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant={item.variant}
                    size="sm"
                    data-testid={`button-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <item.icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </Button>
                </Link>
              ))}

              {/* Auth Buttons */}
              {!isAuthenticated ? (
                <>
                  <Link href="/login">
                    <Button
                      variant="ghost"
                      size="sm"
                      data-testid="button-nav-login"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button
                      variant="default"
                      size="sm"
                      data-testid="button-nav-register"
                    >
                      Register
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    disabled={logoutMutation.isPending}
                    data-testid="button-nav-logout"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </>
              )}
              
              {/* Theme Toggle */}
              <ThemeToggle />
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 hover-elevate active-elevate-2 rounded-md -mr-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Mobile Navigation Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden pb-4 pt-3 space-y-1 border-t animate-in slide-in-from-top-2 duration-200">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-sm"
                    onClick={() => setMobileMenuOpen(false)}
                    data-testid={`button-mobile-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <item.icon className="h-4 w-4 mr-3" />
                    {item.label}
                  </Button>
                </Link>
              ))}

              {/* Mobile Auth Buttons */}
              {!isAuthenticated ? (
                <div className="pt-2 space-y-1 border-t mt-2">
                  <Link href="/login">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                      data-testid="button-mobile-login"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full text-sm"
                      onClick={() => setMobileMenuOpen(false)}
                      data-testid="button-mobile-register"
                    >
                      Register
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="pt-2 border-t mt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start text-sm"
                    onClick={handleLogout}
                    disabled={logoutMutation.isPending}
                    data-testid="button-mobile-logout"
                  >
                    <LogOut className="h-4 w-4 mr-3" />
                    Logout
                  </Button>
                </div>
              )}
              
              {/* Theme Toggle for Mobile */}
              <div className="pt-2 border-t mt-2 flex justify-center">
                <ThemeToggle />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t bg-muted/20 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* About */}
            <div>
              <h3 className="font-semibold mb-3">About PatentHunt.AI</h3>
              <p className="text-sm text-muted-foreground">
                AI-powered patent generation platform connecting inventors with expert reviewers.
              </p>
            </div>

            {/* For Inventors */}
            <div>
              <h3 className="font-semibold mb-3">For Inventors</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href="/visitor/generate">
                    <span className="hover:text-primary cursor-pointer">
                      Generate Patents
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/register">
                    <span className="hover:text-primary cursor-pointer">
                      Create Account
                    </span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* For Experts */}
            <div>
              <h3 className="font-semibold mb-3">For Experts</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>
                  <Link href="/experts/opportunities">
                    <span className="hover:text-primary cursor-pointer">
                      Find Opportunities
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/register">
                    <span className="hover:text-primary cursor-pointer">
                      Apply as Expert
                    </span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h3 className="font-semibold mb-3">Legal</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>IP Protection</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} PatentHunt.AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
