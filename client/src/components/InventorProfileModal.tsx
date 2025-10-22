import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInventorProfileSchema, type InsertInventorProfile } from "@shared/schema";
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
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User } from "lucide-react";

interface InventorProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

export function InventorProfileModal({ open, onOpenChange, onComplete }: InventorProfileModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<InsertInventorProfile>({
    resolver: zodResolver(insertInventorProfileSchema),
    defaultValues: {
      inventorName: "",
      residence: "",
      correspondenceAddress: "",
      email: "",
      phone: "",
      entityStatus: "individual",
    },
  });

  const onSubmit = async (data: InsertInventorProfile) => {
    try {
      setIsSubmitting(true);
      await apiRequest("POST", "/api/inventor-profile", data);
      
      toast({
        title: "Profile Saved",
        description: "Your inventor profile has been saved successfully",
      });
      
      onComplete();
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <DialogTitle>Inventor Profile Setup</DialogTitle>
          </div>
          <DialogDescription>
            Set up your inventor profile to generate USPTO provisional patent applications.
            This information will be used in all your patent filings.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                      <SelectItem value="micro">Micro Entity (lowest fees)</SelectItem>
                      <SelectItem value="small">Small Entity (reduced fees)</SelectItem>
                      <SelectItem value="individual">Individual Inventor (reduced fees)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Your entity status determines USPTO filing fees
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
                ) : (
                  "Save Profile"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
