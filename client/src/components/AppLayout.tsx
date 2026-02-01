import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { SidebarProvider, SidebarInset, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TopNavbar } from "@/components/TopNavbar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Home, ChevronRight, PanelLeftClose, PanelLeft, MessageCircle } from "lucide-react";
import { FloatingAIChat } from "@/components/FloatingAIChat";

interface AppLayoutProps {
  children: React.ReactNode;
}

// Map paths to readable names
const pathNameMap: Record<string, string> = {
  "": "Home",
  "dashboard": "My Patent Ideas",
  "generate": "Generate Patent",
  "visitor": "Visitor",
  "patents": "Patent Details",
  "admin": "Admin",
  "feedback": "Feedback",
  "jobs": "Jobs",
  "experts": "Experts",
  "opportunities": "Opportunities",
  "job": "Job Details",
  "profile": "Profile",
  "home": "Expert Home",
  "earnings": "Earnings",
  "referrals": "Referrals",
  "review": "Reviews",
  "login": "Login",
  "register": "Register",
  "notifications": "Notifications",
  "ai-assistant": "AI Assistant",
};

function getBreadcrumbs(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs: { label: string; href: string; isLast: boolean }[] = [];

  let currentPath = "";
  segments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLast = index === segments.length - 1;

    // Skip UUIDs and tokens in breadcrumbs (show parent instead)
    const isId = segment.length > 20 || /^[a-f0-9-]{36}$/.test(segment);

    if (!isId) {
      breadcrumbs.push({
        label: pathNameMap[segment] || segment.charAt(0).toUpperCase() + segment.slice(1),
        href: currentPath,
        isLast,
      });
    }
  });

  return breadcrumbs;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const { isAuthenticated } = useAuth();
  const [chatOpen, setChatOpen] = useState(false);

  const breadcrumbs = getBreadcrumbs(location);
  const showBreadcrumbs = location !== "/" && breadcrumbs.length > 0;

  // For unauthenticated users, show top navbar layout
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col min-h-svh w-full">
        <TopNavbar />
        
        {/* Main Content Area */}
        <main className="flex-1" id="app-main-content">
          <div className="max-w-7xl mx-auto px-3 py-6 md:px-4 lg:px-6">
            {children}
          </div>
        </main>

        {/* Full-width Footer */}
        <PublicFooter />
      </div>
    );
  }

  // For authenticated users, show sidebar layout
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex flex-col min-h-svh w-full" data-testid="authenticated-layout">
        {/* Sidebar + Content wrapper - takes available space above footer */}
        <div className="flex flex-1 overflow-hidden">
          <AppSidebar />
          <SidebarInset className="flex flex-col min-h-0 overflow-auto">
            {/* Top Header Bar */}
            <header
              className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4"
              id="app-header"
            >
              <SidebarTrigger className="-ml-1" id="app-header-sidebar-trigger" />
              <Separator orientation="vertical" className="mr-2 h-4" />

              {/* Breadcrumbs */}
              {showBreadcrumbs && (
                <Breadcrumb id="app-header-breadcrumbs">
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link href="/" id="breadcrumb-home">
                          <Home className="h-4 w-4" />
                        </Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    {breadcrumbs.flatMap((crumb) => [
                      <BreadcrumbSeparator key={`sep-${crumb.href}`}>
                        <ChevronRight className="h-4 w-4" />
                      </BreadcrumbSeparator>,
                      <BreadcrumbItem key={`item-${crumb.href}`}>
                        {crumb.isLast ? (
                          <BreadcrumbPage id={`breadcrumb-${crumb.label.toLowerCase().replace(/\s+/g, '-')}`}>
                            {crumb.label}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink asChild>
                            <Link
                              href={crumb.href}
                              id={`breadcrumb-${crumb.label.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              {crumb.label}
                            </Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    ])}
                  </BreadcrumbList>
                </Breadcrumb>
              )}

              {/* Right side spacer */}
              <div className="flex-1" />

              {/* AI Assistant Button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setChatOpen(true)}
                data-testid="button-open-ai-chat-auth"
              >
                <MessageCircle className="h-5 w-5" />
              </Button>

              {/* Mobile theme toggle (desktop is in sidebar) */}
              <div className="md:hidden">
                <ThemeToggle />
              </div>
            </header>
            
            {/* AI Chat for authenticated users */}
            <FloatingAIChat isOpen={chatOpen} onClose={() => setChatOpen(false)} />

            {/* Main Content Area */}
            <main className="flex-1" id="app-main-content">
              <div className="max-w-7xl px-3 py-6 md:px-4 lg:px-6">
                {children}
              </div>
            </main>
          </SidebarInset>
        </div>

        {/* Full-width Footer */}
        <FullWidthFooter />
      </div>
    </SidebarProvider>
  );
}

function FullWidthFooter() {
  const { user } = useAuth();
  const { state, toggleSidebar } = useSidebar();

  return (
    <footer className="border-t bg-muted/20 py-6" id="app-footer">
      <div className="container max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 text-sm">
          {/* About */}
          <div id="footer-about">
            <h3 className="font-semibold mb-2">About PatentHunt.AI</h3>
            <p className="text-muted-foreground text-xs">
              AI-powered patent generation platform connecting inventors with expert reviewers.
            </p>
          </div>

          {/* For Inventors */}
          <div id="footer-inventors">
            <h3 className="font-semibold mb-2">For Inventors</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>
                <Link href="/visitor/generate">
                  <span className="hover:text-primary cursor-pointer" id="footer-link-generate">
                    Generate Patents
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/register">
                  <span className="hover:text-primary cursor-pointer" id="footer-link-register">
                    Create Account
                  </span>
                </Link>
              </li>
            </ul>
          </div>

          {/* For Experts */}
          <div id="footer-experts">
            <h3 className="font-semibold mb-2">For Experts</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>
                <Link href="/experts/opportunities">
                  <span className="hover:text-primary cursor-pointer" id="footer-link-opportunities">
                    Find Opportunities
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/register">
                  <span className="hover:text-primary cursor-pointer" id="footer-link-apply">
                    Apply as Expert
                  </span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div id="footer-legal">
            <h3 className="font-semibold mb-2">Legal</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>IP Protection</li>
            </ul>
          </div>

          {/* Controls */}
          <div id="footer-controls">
            <h3 className="font-semibold mb-2">Controls</h3>
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSidebar}
                className="justify-start h-8 px-2"
                id="footer-sidebar-toggle"
                data-testid="button-footer-sidebar-toggle"
              >
                {state === "expanded" ? (
                  <>
                    <PanelLeftClose className="size-4 mr-2" />
                    <span className="text-xs">Collapse Menu</span>
                  </>
                ) : (
                  <>
                    <PanelLeft className="size-4 mr-2" />
                    <span className="text-xs">Expand Menu</span>
                  </>
                )}
              </Button>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                {user && (
                  <span className="text-xs text-muted-foreground">
                    {user.username}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} PatentHunt.AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

function PublicFooter() {
  return (
    <footer className="border-t bg-muted/20 py-6" id="public-footer">
      <div className="container max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-sm">
          {/* About */}
          <div>
            <h3 className="font-semibold mb-2">About PatentHunt.AI</h3>
            <p className="text-muted-foreground text-xs">
              AI-powered patent generation platform connecting inventors with expert reviewers.
            </p>
          </div>

          {/* For Inventors */}
          <div>
            <h3 className="font-semibold mb-2">For Inventors</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>
                <Link href="/visitor/generate">
                  <span className="hover:text-primary cursor-pointer">Generate Patents</span>
                </Link>
              </li>
              <li>
                <Link href="/register">
                  <span className="hover:text-primary cursor-pointer">Create Account</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* For Experts */}
          <div>
            <h3 className="font-semibold mb-2">For Experts</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>
                <Link href="/experts/opportunities">
                  <span className="hover:text-primary cursor-pointer">Find Opportunities</span>
                </Link>
              </li>
              <li>
                <Link href="/register">
                  <span className="hover:text-primary cursor-pointer">Apply as Expert</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold mb-2">Legal</h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>IP Protection</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} PatentHunt.AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
