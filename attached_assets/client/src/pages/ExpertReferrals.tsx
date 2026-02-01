import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Share2, Mail, Copy, Check, Users, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ExpertReferrals() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [timeFilter, setTimeFilter] = useState("ALL");
  
  // Mock referral code
  const referralCode = "EXPERT-REF-2024";
  const referralLink = `https://PatentHunt.AI/signup?ref=${referralCode}`;
  const bonusAmount = 750;

  // Mock referral data - empty for now
  const referrals: any[] = [];

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Referral link copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold text-foreground" data-testid="text-referrals-title">My Referrals</h1>
          <p className="text-muted-foreground mt-1">Track your referral earnings and progress</p>
        </div>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-share">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-share-referral">
              <DialogHeader>
                <DialogTitle>Share Your Referral Link</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Referral Code</span>
                    <Badge variant="secondary" data-testid="badge-referral-code">{referralCode}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={referralLink}
                      readOnly
                      data-testid="input-referral-link"
                      className="font-mono text-sm"
                    />
                    <Button
                      onClick={copyToClipboard}
                      variant="outline"
                      size="icon"
                      data-testid="button-copy-link"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <div className="text-center py-4">
                  <DollarSign className="w-12 h-12 mx-auto text-primary mb-2" />
                  <p className="text-2xl font-bold text-foreground" data-testid="text-bonus-amount">
                    ${bonusAmount} per referral
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Earn when your referrals get hired
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="w-full" data-testid="button-share-email">
                    <Mail className="w-4 h-4 mr-2" />
                    Email
                  </Button>
                  <Button variant="outline" className="w-full" data-testid="button-share-social">
                    <Share2 className="w-4 h-4 mr-2" />
                    Social
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button data-testid="button-invite">
            <Mail className="w-4 h-4 mr-2" />
            Invite
          </Button>
        </div>
      </div>

      {/* Time Period Filters */}
      <div className="flex gap-2 mb-6" data-testid="filters-time-period">
        {["1D", "3D", "7D", "ALL"].map(filter => (
          <Button
            key={filter}
            variant={timeFilter === filter ? "default" : "outline"}
            onClick={() => setTimeFilter(filter)}
            data-testid={`button-filter-${filter.toLowerCase()}`}
          >
            {filter}
          </Button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <Users className="w-8 h-8 mx-auto text-primary mb-2" />
              <div className="text-2xl font-bold text-foreground" data-testid="text-total-referrals">0</div>
              <div className="text-sm text-muted-foreground mt-1">Total Referrals</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground" data-testid="text-hired-referrals">0</div>
              <div className="text-sm text-muted-foreground mt-1">Hired</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-foreground" data-testid="text-pending-referrals">0</div>
              <div className="text-sm text-muted-foreground mt-1">Pending</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-6">
            <div className="text-center">
              <DollarSign className="w-8 h-8 mx-auto text-secondary mb-2" />
              <div className="text-2xl font-bold text-foreground" data-testid="text-referral-earnings">$0.00</div>
              <div className="text-sm text-muted-foreground mt-1">Earned</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-6 mb-6" data-testid="tabs-referral-status">
          <TabsTrigger value="all" data-testid="tab-all-applicants">All Applicants</TabsTrigger>
          <TabsTrigger value="signed-up" data-testid="tab-signed-up">Signed Up</TabsTrigger>
          <TabsTrigger value="applying" data-testid="tab-applying">Applying</TabsTrigger>
          <TabsTrigger value="review" data-testid="tab-under-review">Under Review</TabsTrigger>
          <TabsTrigger value="offer" data-testid="tab-offer">Offer</TabsTrigger>
          <TabsTrigger value="hired" data-testid="tab-hired">Hired</TabsTrigger>
        </TabsList>

        {/* All Applicants Tab */}
        <TabsContent value="all">
          <Card>
            <CardContent className="py-16">
              <div className="text-center space-y-4">
                <Users className="w-16 h-16 mx-auto text-muted-foreground" />
                <div>
                  <h3 className="text-lg font-medium" data-testid="text-empty-referrals">
                    You don't have any referrals yet
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Share your referral link to start earning ${bonusAmount} per successful hire
                  </p>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button data-testid="button-share-referral-link">
                      <Share2 className="w-4 h-4 mr-2" />
                      Share Your Referral Link
                    </Button>
                  </DialogTrigger>
                  <DialogContent data-testid="dialog-share-referral-modal">
                    <DialogHeader>
                      <DialogTitle>Share Your Referral Link</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Referral Code</span>
                          <Badge variant="secondary">{referralCode}</Badge>
                        </div>
                        <div className="flex gap-2">
                          <Input
                            value={referralLink}
                            readOnly
                            className="font-mono text-sm"
                          />
                          <Button
                            onClick={copyToClipboard}
                            variant="outline"
                            size="icon"
                          >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>

                      <div className="text-center py-4">
                        <DollarSign className="w-12 h-12 mx-auto text-primary mb-2" />
                        <p className="text-2xl font-bold text-foreground">
                          ${bonusAmount} per referral
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Earn when your referrals get hired
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" className="w-full">
                          <Mail className="w-4 h-4 mr-2" />
                          Email
                        </Button>
                        <Button variant="outline" className="w-full">
                          <Share2 className="w-4 h-4 mr-2" />
                          Social
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Other tabs show same empty state */}
        {["signed-up", "applying", "review", "offer", "hired"].map(status => (
          <TabsContent key={status} value={status}>
            <Card>
              <CardContent className="py-16">
                <div className="text-center">
                  <Users className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">No referrals in this status</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Referrals will appear here as they progress
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
