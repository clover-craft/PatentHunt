import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { insertInventorProfileSchema, type InsertInventorProfile, type InventorProfile } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Plus, Trash2, Star } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface InventorProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (profileId: string) => void;
  forceNewProfile?: boolean;
}

export function InventorProfileModal({ open, onOpenChange, onComplete, forceNewProfile = false }: InventorProfileModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [showNewProfileForm, setShowNewProfileForm] = useState(forceNewProfile);

  // Fetch all profiles
  const { data: profiles = [], isLoading } = useQuery<InventorProfile[]>({
    queryKey: ["/api/inventor-profiles"],
    enabled: open,
  });

  const form = useForm<InsertInventorProfile>({
    resolver: zodResolver(insertInventorProfileSchema),
    defaultValues: {
      profileName: "",
      inventorName: "",
      residence: "",
      correspondenceAddress: "",
      email: "",
      phone: "",
      entityStatus: "individual",
    },
  });

  // When a profile is selected from dropdown, populate the form
  useEffect(() => {
    if (!selectedProfileId || isLoading) return;
    
    if (selectedProfileId === "new") {
      form.reset({
        profileName: "",
        inventorName: "",
        residence: "",
        correspondenceAddress: "",
        email: "",
        phone: "",
        entityStatus: "individual",
      });
      setShowNewProfileForm(true);
    } else {
      const profile = profiles.find(p => p.id === selectedProfileId);
      if (profile) {
        form.reset({
          profileName: profile.profileName,
          inventorName: profile.inventorName,
          residence: profile.residence,
          correspondenceAddress: profile.correspondenceAddress,
          email: profile.email || "",
          phone: profile.phone || "",
          entityStatus: profile.entityStatus,
        });
        setShowNewProfileForm(false);
      }
    }
  }, [selectedProfileId, isLoading]); // Only depend on selectedProfileId and loading state

  // Auto-select default profile on open and reset state on close
  useEffect(() => {
    if (!open) {
      // Reset state when modal closes
      setSelectedProfileId(null);
      setShowNewProfileForm(forceNewProfile);
      form.reset();
      return;
    }
    
    // Only run selection logic when modal opens and profiles are loaded
    if (isLoading) return;
    
    if (forceNewProfile) {
      // When forced to create new profile, set to new
      if (selectedProfileId !== "new") {
        setSelectedProfileId("new");
        setShowNewProfileForm(true);
      }
    } else if (profiles.length > 0 && !selectedProfileId) {
      // Auto-select default profile only once when modal opens
      const defaultProfile = profiles.find(p => p.isDefault);
      if (defaultProfile) {
        setSelectedProfileId(defaultProfile.id);
      }
    }
  }, [open, forceNewProfile, isLoading, profiles.length]); // Use profiles.length instead of profiles array

  const onSubmit = async (data: InsertInventorProfile) => {
    try {
      setIsSubmitting(true);
      
      if (showNewProfileForm || selectedProfileId === "new") {
        // Create new profile
        const response = await apiRequest("POST", "/api/inventor-profiles", data);
        const newProfile = await response.json() as InventorProfile;
        
        toast({
          title: "Profile Created",
          description: `Profile "${data.profileName}" has been created successfully`,
        });
        
        await queryClient.invalidateQueries({ queryKey: ["/api/inventor-profiles"] });
        onComplete(newProfile.id);
      } else if (selectedProfileId) {
        // Use existing profile - just pass the ID without updating
        onComplete(selectedProfileId);
      } else {
        // No profile selected - show validation error
        toast({
          title: "No Profile Selected",
          description: "Please select a profile or create a new one",
          variant: "destructive",
        });
        return;
      }
      
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save inventor profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProfileId || selectedProfileId === "new") return;
    
    if (!confirm("Are you sure you want to delete this profile?")) {
      return;
    }
    
    try {
      await apiRequest("DELETE", `/api/inventor-profiles/${selectedProfileId}`);
      
      toast({
        title: "Profile Deleted",
        description: "The profile has been deleted successfully",
      });
      
      await queryClient.invalidateQueries({ queryKey: ["/api/inventor-profiles"] });
      setSelectedProfileId(null);
      form.reset();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSetDefault = async () => {
    if (!selectedProfileId || selectedProfileId === "new") return;
    
    try {
      await apiRequest("POST", `/api/inventor-profiles/${selectedProfileId}/set-default`, {});
      
      toast({
        title: "Default Profile Set",
        description: "This profile is now your default",
      });
      
      await queryClient.invalidateQueries({ queryKey: ["/api/inventor-profiles"] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to set default profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  const selectedProfile = profiles.find(p => p.id === selectedProfileId);
  const isDefaultProfile = selectedProfile?.isDefault;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <DialogTitle>Inventor Profile</DialogTitle>
          </div>
          <DialogDescription>
            Select an existing profile or create a new one for USPTO provisional patent applications.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {profiles.length > 0 && (
              <div className="space-y-4">
                <div className="space-y-2 p-4 bg-primary/5 border-2 border-primary/20 rounded-lg">
                  <label className="text-base font-semibold mb-2 block flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    Select Profile <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={selectedProfileId || undefined}
                    onValueChange={setSelectedProfileId}
                    data-testid="select-profile"
                  >
                    <SelectTrigger className="w-full bg-background h-12 text-base border-2">
                      <SelectValue placeholder="👆 Click here to choose a profile or create new..." />
                    </SelectTrigger>
                    <SelectContent>
                      {profiles.map((profile) => (
                        <SelectItem key={profile.id} value={profile.id}>
                          {profile.profileName}
                          {profile.isDefault && " ⭐"}
                        </SelectItem>
                      ))}
                      <SelectItem value="new">
                        <div className="flex items-center gap-2">
                          <Plus className="h-4 w-4" />
                          Create New Profile
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm font-medium text-primary">
                    {selectedProfileId && selectedProfileId !== "new" 
                      ? "Profile selected! Review details below or choose a different profile." 
                      : "Select an existing profile to use for USPTO documents, or create a new one"}
                  </p>
                </div>

                {selectedProfileId && selectedProfileId !== "new" && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSetDefault}
                      disabled={isDefaultProfile}
                      data-testid="button-set-default"
                    >
                      <Star className={`h-4 w-4 mr-1 ${isDefaultProfile ? "fill-yellow-400 text-yellow-400" : ""}`} />
                      {isDefaultProfile ? "Default Profile" : "Set as Default"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDelete}
                      data-testid="button-delete-profile"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Delete Profile
                    </Button>
                  </div>
                )}
              </div>
            )}

            {(profiles.length === 0 || showNewProfileForm || selectedProfileId === "new") && (
              <Alert>
                <AlertDescription>
                  {profiles.length === 0 
                    ? "You don't have any profiles yet. Create your first profile below." 
                    : "Creating a new inventor profile."}
                </AlertDescription>
              </Alert>
            )}

            {(selectedProfileId || profiles.length === 0) && (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="profileName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Profile Name*</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Personal, Business LLC, Research"
                            {...field}
                            data-testid="input-profile-name"
                          />
                        </FormControl>
                        <FormDescription>
                          A name to identify this profile (e.g., "Personal" or "My Company LLC")
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="inventorName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Legal Name*</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="John Smith"
                            {...field}
                            data-testid="input-inventor-name"
                          />
                        </FormControl>
                        <FormDescription>
                          Your full legal name as it should appear on patent documents
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="residence"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Residence*</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="City, State, Country"
                            {...field}
                            data-testid="input-residence"
                          />
                        </FormControl>
                        <FormDescription>
                          Your city, state, and country of residence
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="correspondenceAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mailing Address*</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="123 Main Street&#10;Apartment 4B&#10;City, ST 12345&#10;Country"
                            {...field}
                            rows={4}
                            data-testid="input-address"
                          />
                        </FormControl>
                        <FormDescription>
                          Complete mailing address for USPTO correspondence
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="inventor@example.com"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-email"
                          />
                        </FormControl>
                        <FormDescription>
                          Email address for correspondence (optional)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="+1 (555) 123-4567"
                            {...field}
                            value={field.value || ""}
                            data-testid="input-phone"
                          />
                        </FormControl>
                        <FormDescription>
                          Contact phone number (optional)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="entityStatus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Entity Status*</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          data-testid="select-entity-status"
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select entity status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="micro">
                              <div className="flex flex-col">
                                <span className="font-medium">Micro Entity - $60 (80% discount)</span>
                                <span className="text-xs text-muted-foreground">Filed ≤4 prior applications, income &lt;3× median household</span>
                              </div>
                            </SelectItem>
                            <SelectItem value="small">
                              <div className="flex flex-col">
                                <span className="font-medium">Small Entity - $140 (60% discount)</span>
                                <span className="text-xs text-muted-foreground">Small business (&lt;500 employees) or nonprofit organization</span>
                              </div>
                            </SelectItem>
                            <SelectItem value="individual">
                              <div className="flex flex-col">
                                <span className="font-medium">Individual Inventor - $140 (60% discount)</span>
                                <span className="text-xs text-muted-foreground">Independent inventor qualifying as small entity</span>
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          USPTO provisional patent filing fees (2025). Micro Entity offers the lowest fees for qualifying applicants.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      disabled={isSubmitting}
                      data-testid="button-cancel-profile"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      data-testid="button-save-profile"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : showNewProfileForm || selectedProfileId === "new" ? (
                        "Create Profile"
                      ) : (
                        "Use This Profile"
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
