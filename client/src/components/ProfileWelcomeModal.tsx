import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User, UserPlus, ChevronRight, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { InventorProfileModal } from "./InventorProfileModal";
import { type InventorProfile } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ProfileWelcomeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profiles: InventorProfile[];
  onProfileSelected?: (profileId: string) => void;
}

export function ProfileWelcomeModal({ open, onOpenChange, profiles, onProfileSelected }: ProfileWelcomeModalProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showProfileSelector, setShowProfileSelector] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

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

  const handleUseExisting = () => {
    setShowProfileSelector(true);
  };

  const handleSelectProfile = (profileId: string) => {
    setSelectedProfileId(profileId);
  };

  const handleConfirmSelection = () => {
    if (selectedProfileId && onProfileSelected) {
      onProfileSelected(selectedProfileId);
    }
    setShowProfileSelector(false);
    onOpenChange(false);
  };

  const handleBackToWelcome = () => {
    setShowProfileSelector(false);
    setSelectedProfileId(null);
  };

  return (
    <>
      <Dialog open={open && !showProfileModal} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl">
          {!showProfileSelector ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <User className="h-5 w-5 text-purple-600" />
                  </div>
                  <DialogTitle className="text-xl">
                    {profiles.length === 0 ? "Welcome to PatentHunt.AI!" : "Inventor Profile Setup"}
                  </DialogTitle>
                </div>
                <DialogDescription className="pt-4 space-y-3">
                  {profiles.length === 0 ? (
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
                        You currently have {profiles.length} inventor {profiles.length === 1 ? 'profile' : 'profiles'}. 
                        Would you like to create another profile or use an existing one?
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
                  onClick={profiles.length === 0 ? handleSkip : handleUseExisting}
                  className="flex-1"
                  data-testid="button-use-existing-profile"
                >
                  {profiles.length === 0 ? "Skip for now" : "Select Existing Profile"}
                </Button>
                <Button
                  onClick={handleCreateProfile}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  data-testid="button-create-profile-welcome"
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Create New Profile
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <User className="h-5 w-5 text-purple-600" />
                  </div>
                  <DialogTitle className="text-xl">Select Inventor Profile</DialogTitle>
                </div>
                <DialogDescription className="pt-2">
                  Choose which inventor profile to use for generating the USPTO document.
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-3 max-h-96 overflow-y-auto py-4">
                {profiles.map((profile) => (
                  <Card
                    key={profile.id}
                    className={`cursor-pointer transition-all hover-elevate ${
                      selectedProfileId === profile.id
                        ? "border-purple-600 bg-purple-50 dark:bg-purple-950/20"
                        : "border-border"
                    }`}
                    onClick={() => handleSelectProfile(profile.id)}
                    data-testid={`card-profile-${profile.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-base">{profile.profileName}</h3>
                            {profile.isDefault && (
                              <Badge variant="secondary" className="text-xs">
                                Default
                              </Badge>
                            )}
                            {selectedProfileId === profile.id && (
                              <CheckCircle2 className="h-5 w-5 text-purple-600" />
                            )}
                          </div>
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <p className="font-medium text-foreground">{profile.inventorName}</p>
                            <p>{profile.residence}</p>
                            {profile.email && <p>{profile.email}</p>}
                            <div className="flex items-center gap-2 pt-1">
                              <Badge variant="outline" className="text-xs capitalize">
                                {profile.entityStatus} Entity
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="flex gap-3 mt-6">
                <Button
                  variant="outline"
                  onClick={handleBackToWelcome}
                  className="flex-1"
                  data-testid="button-back-to-welcome"
                >
                  Back
                </Button>
                <Button
                  onClick={handleConfirmSelection}
                  disabled={!selectedProfileId}
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  data-testid="button-confirm-profile-selection"
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Use Selected Profile
                </Button>
              </div>
            </>
          )}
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