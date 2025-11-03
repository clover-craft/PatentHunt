import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, CheckCircle2, FileText, Briefcase, MessageSquare, Calendar, Loader2 } from "lucide-react";
import { Link } from "wouter";

export default function ExpertHome() {
  // For MVP, use hardcoded email
  const userEmail = "expert@example.com";

  // Fetch expert profile
  const { data: profile, isLoading } = useQuery({
    queryKey: ["/api/expert/profile", userEmail],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/expert/profile?email=${encodeURIComponent(userEmail)}`);
        if (res.status === 404) return null;
        if (!res.ok) throw new Error("Failed to fetch profile");
        return res.json();
      } catch (err) {
        return null;
      }
    },
  });

  // Calculate profile completion
  const calculateCompletion = () => {
    if (!profile) return 0;
    const fields = [
      profile.fullName,
      profile.phone,
      profile.city,
      profile.country,
      profile.linkedinUrl,
      profile.resumeUrl,
      profile.summary,
      profile.availabilityToStart,
      profile.timezone,
      profile.domainInterests?.length > 0,
      profile.payoutPreferencesSetup,
    ];
    const completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
  };

  const completionPercentage = calculateCompletion();
  const needsPaymentSetup = !profile?.payoutPreferencesSetup;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" data-testid="loading-home" />
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-foreground" data-testid="text-welcome-message">
          Welcome back, {profile?.fullName || "Expert"}!
        </h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your account</p>
      </div>

      {/* Important Tasks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {needsPaymentSetup && (
          <Card className="border-accent" data-testid="card-setup-payments">
            <CardHeader>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-accent shrink-0 mt-1" />
                <div>
                  <CardTitle className="text-lg">Setup Your Payments</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Configure your payout method to start receiving payments
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link href="/profile">
                <Button className="w-full" data-testid="button-setup-payments">
                  Setup Payment Method
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        <Card data-testid="card-complete-profile">
          <CardHeader>
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-primary shrink-0 mt-1" />
              <div>
                <CardTitle className="text-lg">Complete Your Profile</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {completionPercentage}% complete
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress value={completionPercentage} className="h-2" data-testid="progress-profile-completion" />
            <Link href="/profile">
              <Button variant="outline" className="w-full" data-testid="button-complete-profile">
                Update Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="applications" className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-6" data-testid="tabs-home-navigation">
          <TabsTrigger value="contracts" data-testid="tab-contracts">
            <Briefcase className="w-4 h-4 mr-2" />
            Contracts
          </TabsTrigger>
          <TabsTrigger value="offers" data-testid="tab-offers">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Offers
          </TabsTrigger>
          <TabsTrigger value="applications" data-testid="tab-applications">
            <FileText className="w-4 h-4 mr-2" />
            Applications
          </TabsTrigger>
          <TabsTrigger value="interviews" data-testid="tab-interviews">
            <Calendar className="w-4 h-4 mr-2" />
            Interviews
          </TabsTrigger>
        </TabsList>

        {/* Contracts Tab */}
        <TabsContent value="contracts">
          <Card>
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <Briefcase className="w-16 h-16 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-medium" data-testid="text-empty-contracts">No active contracts</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    When you have active contracts, they will appear here
                  </p>
                </div>
                <Link href="/experts/opportunities">
                  <Button data-testid="button-browse-opportunities">Browse Opportunities</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Offers Tab */}
        <TabsContent value="offers">
          <Card>
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <CheckCircle2 className="w-16 h-16 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-medium" data-testid="text-empty-offers">No offers yet</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Job offers from employers will appear here
                  </p>
                </div>
                <Link href="/experts/opportunities">
                  <Button data-testid="button-view-opportunities">View Open Roles</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Applications Tab */}
        <TabsContent value="applications">
          <Card>
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <FileText className="w-16 h-16 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-medium" data-testid="text-empty-applications">
                    You don't have any applications yet
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    All your applications will be visible here
                  </p>
                </div>
                <Link href="/experts/opportunities">
                  <Button data-testid="button-apply-now">Apply to Jobs</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Interviews Tab */}
        <TabsContent value="interviews">
          <Card>
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <Calendar className="w-16 h-16 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-medium" data-testid="text-empty-interviews">No interviews scheduled</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Scheduled interviews will appear here
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-total-applications">0</div>
              <div className="text-sm text-muted-foreground mt-1">Total Applications</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-active-interviews">0</div>
              <div className="text-sm text-muted-foreground mt-1">Active Interviews</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground" data-testid="text-pending-offers">0</div>
              <div className="text-sm text-muted-foreground mt-1">Pending Offers</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
