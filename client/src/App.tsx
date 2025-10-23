import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Home from "@/pages/Home";
import Dashboard from "@/pages/Dashboard";
import PatentView from "@/pages/PatentView";
import FeedbackAdmin from "@/pages/FeedbackAdmin";
import Login from "@/pages/Login";
import NotFound from "@/pages/not-found";
import { AIChatAssistant } from "@/components/AIChatAssistant";

function Router() {
  // Authentication disabled - access controlled by PasswordGate only
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/patents/:id" component={PatentView} />
      <Route path="/patents/shared/:shareToken" component={PatentView} />
      <Route path="/admin/feedback" component={FeedbackAdmin} />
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
