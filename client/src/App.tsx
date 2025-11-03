import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import LandingPage from "@/pages/LandingPage";
import PatentGenerator from "@/pages/PatentGenerator";
import Dashboard from "@/pages/Dashboard";
import PatentView from "@/pages/PatentView";
import FeedbackAdmin from "@/pages/FeedbackAdmin";
import AdminJobs from "@/pages/AdminJobs";
import AdminLogin from "@/pages/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import Login from "@/pages/Login";
import ExpertOpportunities from "@/pages/ExpertOpportunities";
import JobDetail from "@/pages/JobDetail";
import ExpertProfile from "@/pages/ExpertProfile";
import ExpertHome from "@/pages/ExpertHome";
import ExpertEarnings from "@/pages/ExpertEarnings";
import ExpertReferrals from "@/pages/ExpertReferrals";
import NotFound from "@/pages/not-found";
import { AIChatAssistant } from "@/components/AIChatAssistant";

function Router() {
  // Authentication disabled - access controlled by PasswordGate only
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/generate" component={PatentGenerator} />
      <Route path="/login" component={Login} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/patents/:id" component={PatentView} />
      <Route path="/patents/shared/:shareToken" component={PatentView} />
      <Route path="/admin/feedback" component={FeedbackAdmin} />
      <Route path="/admin/jobs" component={AdminJobs} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/experts/opportunities" component={ExpertOpportunities} />
      <Route path="/experts/job/:id" component={JobDetail} />
      <Route path="/profile" component={ExpertProfile} />
      <Route path="/home" component={ExpertHome} />
      <Route path="/earnings" component={ExpertEarnings} />
      <Route path="/referrals" component={ExpertReferrals} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
        <AIChatAssistant />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
