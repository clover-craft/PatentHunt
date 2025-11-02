import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User, UserPlus, ChevronRight } from "lucide-react";
import { useState } from "react";
import { InventorProfileModal } from "./InventorProfileModal";

interface ProfileWelcomeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileCount: number;
}

export function ProfileWelcomeModal({ open, onOpenChange, profileCount }: ProfileWelcomeModalProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);

  const handleCreateProfile = () => {
    setShowProfileModal(true);
  };

  const handleProfileComplete = () => {
    setShowProfileModal(false);
    onOpenChange(false);
  };

  const handleSkip = () => {
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open && !showProfileModal} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-purple-100 rounded-lg">
                <User className="h-5 w-5 text-purple-600" />
              </div>
              <DialogTitle className="text-xl">
                {profileCount === 0 ? "Welcome to PatentHunt.ai!" : "Inventor Profile Setup"}
              </DialogTitle>
            </div>
            <DialogDescription className="pt-4 space-y-3">
              {profileCount === 0 ? (
                <>
                  <div>
                    To generate USPTO provisional patent documents, you'll need to set up an inventor profile 
                    with your contact information.
                  </div>
                  <div className="text-sm">
                    You can create multiple profiles for different inventors or entities, making it easy to 
                    manage patents for various projects or clients.
                  </div>
                </>
              ) : (
                <>
                  <div>
                    You currently have {profileCount} inventor {profileCount === 1 ? 'profile' : 'profiles'}. 
                    Would you like to create another profile?
                  </div>
                  <div className="text-sm">
                    Having multiple profiles allows you to easily switch between different inventors or 
                    entity statuses when generating USPTO documents.
                  </div>
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-6">
            <Button
              variant="outline"
              onClick={handleSkip}
              className="flex-1"
              data-testid="button-skip-profile"
            >
              {profileCount === 0 ? "Skip for now" : "Use existing profiles"}
            </Button>
            <Button
              onClick={handleCreateProfile}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
              data-testid="button-create-profile-welcome"
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Create Profile
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <InventorProfileModal 
        open={showProfileModal}
        onOpenChange={setShowProfileModal}
        onComplete={handleProfileComplete}
        forceNewProfile={true}
      />
    </>
  );
}