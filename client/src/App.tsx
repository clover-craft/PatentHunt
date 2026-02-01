import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { useAuth } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import LandingPage from "@/pages/LandingPage";
import PatentGenerator from "@/pages/PatentGenerator";
import Dashboard from "@/pages/Dashboard";
import PatentView from "@/pages/PatentView";
import FeedbackAdmin from "@/pages/FeedbackAdmin";
import AdminJobs from "@/pages/AdminJobs";
import AdminLogin from "@/pages/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ExpertOpportunities from "@/pages/ExpertOpportunities";
import JobDetail from "@/pages/JobDetail";
import ExpertProfile from "@/pages/ExpertProfile";
import ExpertHome from "@/pages/ExpertHome";
import ExpertEarnings from "@/pages/ExpertEarnings";
import ExpertReferrals from "@/pages/ExpertReferrals";
import ExpertReviewDashboard from "@/pages/ExpertReviewDashboard";
import ExpertReviewPortal from "@/pages/ExpertReviewPortal";
import VisitorPatentGenerator from "@/pages/VisitorPatentGenerator";
import PitchDeck from "@/pages/PitchDeck";
import Notifications from "@/pages/Notifications";
import AIAssistant from "@/pages/AIAssistant";
import NotFound from "@/pages/not-found";
import { AIChatProvider, FloatingAIChat } from "@/components/FloatingAIChat";
import { useEffect } from "react";

// Homepage that redirects authenticated users to their dashboard
function HomePage() {
  const { isAuthenticated, role, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      // Redirect authenticated users to their appropriate dashboard based on role
      switch (role) {
        case "admin":
          setLocation("/generate"); // Admin goes to patent workspace
          break;
        case "expert":
          setLocation("/home"); // Expert dashboard at /home
          break;
        case "investor":
          setLocation("/experts/opportunities"); // Investors see opportunities
          break;
        case "inventor":
        default:
          setLocation("/dashboard");
          break;
      }
    }
  }, [isLoading, isAuthenticated, role, setLocation]);

  // Show landing page for non-authenticated users
  if (!isAuthenticated) {
    return <LandingPage />;
  }

  // Show loading while redirecting
  return null;
}

// Wrapper to redirect unauthenticated users to visitor generator
function GenerateRedirect() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/visitor/generate");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  if (!isAuthenticated) {
    return null; // Redirecting
  }

  return (
    <ProtectedRoute>
      <PatentGenerator />
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <Switch>
      {/* Homepage - redirects authenticated users to their dashboard */}
      <Route path="/" component={HomePage} />
      
      {/* Visitor patent generation - public access */}
      <Route path="/visitor/generate" component={VisitorPatentGenerator} />
      
      {/* Generate - redirects to visitor generator if not authenticated */}
      <Route path="/generate" component={GenerateRedirect} />
      
      {/* Auth pages */}
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Protected inventor routes */}
      <Route path="/dashboard">
        {() => (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        )}
      </Route>
      
      {/* Patent viewing */}
      <Route path="/patents/:id" component={PatentView} />
      <Route path="/patents/shared/:shareToken" component={PatentView} />
      
      {/* Admin routes - these use their own layouts */}
      <Route path="/admin/feedback" component={FeedbackAdmin} />
      <Route path="/admin/jobs" component={AdminJobs} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={AdminDashboard} />
      
      {/* Public Job Board - accessible to everyone without authentication */}
      <Route path="/experts/opportunities" component={ExpertOpportunities} />
      <Route path="/experts/job/:id" component={JobDetail} />
      
      {/* Notifications */}
      <Route path="/notifications">
        {() => (
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        )}
      </Route>

      {/* Protected Expert routes */}
      <Route path="/profile" component={ExpertProfile} />
      <Route path="/home" component={ExpertHome} />
      <Route path="/earnings" component={ExpertEarnings} />
      <Route path="/referrals" component={ExpertReferrals} />
      <Route path="/experts/review" component={ExpertReviewDashboard} />
      
      {/* Expert Review Portal - password protected */}
      <Route path="/expert-review/:accessToken" component={ExpertReviewPortal} />
      
      {/* Pitch Deck - public access */}
      <Route path="/pitch" component={PitchDeck} />
      
      {/* AI Assistant */}
      <Route path="/ai-assistant" component={AIAssistant} />
      
      {/* 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [location] = useLocation();
  
  // Pages that should NOT use AppLayout (they have their own layouts)
  const noLayoutPages = ["/", "/admin/login", "/admin", "/admin/feedback", "/admin/jobs", "/pitch", "/expert-review"];
  const shouldUseLayout = location !== "/" && !noLayoutPages.some(page => location.startsWith(page));

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="patenthunt-ui-theme">
        <TooltipProvider>
          <AIChatProvider>
            <Toaster />
            {shouldUseLayout ? (
              <AppLayout>
                <Router />
              </AppLayout>
            ) : (
              <Router />
            )}
            <FloatingAIChat />
          </AIChatProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
