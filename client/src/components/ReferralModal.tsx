import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Check, Mail, Share2, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ReferralModal({ open, onOpenChange }: ReferralModalProps) {
  const [copied, setCopied] = useState(false);
  const [referralLink, setReferralLink] = useState("");
  const { toast } = useToast();
  
  const referralCode = "PATENT2025";

  useEffect(() => {
    if (typeof window !== "undefined") {
      setReferralLink(`${window.location.origin}/experts/opportunities?ref=${referralCode}`);
    }
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast({
        title: "Link copied!",
        description: "Share this link to earn referral bonuses",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent("Join PatentHunt.ai Expert Marketplace");
    const body = encodeURIComponent(
      `I'm inviting you to join PatentHunt.ai's expert marketplace! Use my referral link to get started:\n\n${referralLink}\n\nYou'll get access to high-paying patent expert opportunities, and I'll earn a referral bonus when you complete your first project.`
    );
    if (typeof window !== "undefined") {
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="modal-referral">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Share2 className="h-5 w-5 text-purple-600" />
            Refer & Earn $750
          </DialogTitle>
          <DialogDescription>
            Invite fellow experts to join PatentHunt.ai and earn $750 for each qualified referral
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          {/* Earnings Highlight */}
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-950/30 dark:to-blue-950/30 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-purple-600 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="font-semibold text-purple-900 dark:text-purple-100">
                  Earn $750 per referral
                </p>
                <p className="text-sm text-purple-700 dark:text-purple-300">
                  When they complete their first project
                </p>
              </div>
            </div>
          </div>

          {/* How it works */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-foreground">How it works:</h4>
            <ol className="space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span className="font-semibold text-purple-600">1.</span>
                <span>Share your unique referral link</span>
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-purple-600">2.</span>
                <span>Your friend applies and gets accepted</span>
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-purple-600">3.</span>
                <span>They complete their first paid project</span>
              </li>
              <li className="flex gap-2">
                <span className="font-semibold text-purple-600">4.</span>
                <span>You receive $750 bonus!</span>
              </li>
            </ol>
          </div>

          {/* Referral Link */}
          <div className="space-y-2">
            <Label htmlFor="referral-link" className="text-sm font-semibold">
              Your referral link
            </Label>
            <div className="flex gap-2">
              <Input
                id="referral-link"
                data-testid="input-referral-link"
                value={referralLink}
                readOnly
                className="font-mono text-sm"
              />
              <Button
                size="icon"
                variant="outline"
                onClick={handleCopyLink}
                data-testid="button-copy-link"
                className="flex-shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleShareEmail}
              data-testid="button-share-email"
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Mail className="h-4 w-4 mr-2" />
              Share via Email
            </Button>
            <Button
              onClick={handleCopyLink}
              variant="outline"
              data-testid="button-copy-link-alt"
              className="flex-1"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </>
              )}
            </Button>
          </div>

          {/* Terms */}
          <p className="text-xs text-muted-foreground text-center">
            Referral bonuses are paid after the referred expert completes their first project.
            See terms and conditions for details.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
