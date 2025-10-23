import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

const feedbackFormSchema = z.object({
  submitterName: z.string().optional(),
  submitterEmail: z.string().email("Invalid email address").optional().or(z.literal("")),
  viability: z.enum(["viable", "not-viable", "needs-modification"], {
    required_error: "Please select a viability assessment",
  }),
  feedbackText: z.string().min(10, "Feedback must be at least 10 characters"),
});

type FeedbackFormData = z.infer<typeof feedbackFormSchema>;

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patentId: string;
  ideaId: string;
  ideaTitle: string;
}

export function FeedbackModal({ 
  open, 
  onOpenChange, 
  patentId, 
  ideaId, 
  ideaTitle 
}: FeedbackModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FeedbackFormData>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: {
      submitterName: "",
      submitterEmail: "",
      viability: undefined,
      feedbackText: "",
    },
  });

  const onSubmit = async (data: FeedbackFormData) => {
    setIsSubmitting(true);
    try {
      await apiRequest("/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          patentId,
          ideaId,
          ...data,
        }),
      });

      toast({
        title: "Feedback submitted!",
        description: "Thank you for your expert feedback. An admin will review it soon.",
      });

      form.reset();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Expert Feedback
          </DialogTitle>
          <DialogDescription>
            Provide your expert assessment of: <strong>{ideaTitle}</strong>
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="submitterName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Name (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Dr. Jane Smith" 
                      {...field} 
                      data-testid="input-submitter-name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="submitterEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Email (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      type="email" 
                      placeholder="jane@example.com" 
                      {...field} 
                      data-testid="input-submitter-email"
                    />
                  </FormControl>
                  <FormDescription>
                    We may contact you if we have questions about your feedback.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="viability"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Viability Assessment *</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex flex-col space-y-1"
                      data-testid="radio-viability"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="viable" data-testid="radio-viable" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer">
                          ✅ Viable - This idea has strong potential and is technically feasible
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="needs-modification" data-testid="radio-needs-modification" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer">
                          ⚠️ Needs Modification - Good concept but requires changes
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="not-viable" data-testid="radio-not-viable" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer">
                          ❌ Not Viable - Significant technical or market concerns
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="feedbackText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Detailed Feedback *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Please provide your expert analysis, including technical feasibility, market considerations, prior art concerns, or suggested improvements..."
                      className="min-h-[120px]"
                      {...field}
                      data-testid="textarea-feedback"
                    />
                  </FormControl>
                  <FormDescription>
                    Your insights will help improve this patent concept.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
                data-testid="button-cancel-feedback"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                data-testid="button-submit-feedback"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Feedback"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
