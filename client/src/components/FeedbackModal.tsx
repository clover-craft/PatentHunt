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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, MessageSquare, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

const feedbackFormSchema = z.object({
  submitterName: z.string().min(1, "Please provide your name"),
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

const PREDEFINED_EXPERTS = [
  { id: "dennis", name: "Dennis", email: "dennis@expert.com" },
  { id: "ken", name: "Ken", email: "ken@expert.com" },
  { id: "sheri", name: "Sheri", email: "sheri@expert.com" },
  { id: "giresh", name: "Giresh", email: "giresh@expert.com" },
  { id: "kevin", name: "Kevin D Harvard", email: "kevin@expert.com" },
];

export function FeedbackModal({ 
  open, 
  onOpenChange, 
  patentId, 
  ideaId, 
  ideaTitle 
}: FeedbackModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCustomExpert, setShowCustomExpert] = useState(false);
  const [selectedExpertId, setSelectedExpertId] = useState("");
  const [expertSelectionError, setExpertSelectionError] = useState("");

  const form = useForm<FeedbackFormData>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: {
      submitterName: "",
      submitterEmail: "",
      viability: undefined,
      feedbackText: "",
    },
  });
  
  // Auto-populate name and email when expert is selected
  const handleExpertChange = (value: string) => {
    setSelectedExpertId(value);
    setExpertSelectionError(""); // Clear error when expert is selected
    
    const expert = PREDEFINED_EXPERTS.find(e => e.id === value);
    if (expert) {
      form.setValue("submitterName", expert.name);
      form.setValue("submitterEmail", expert.email);
      setShowCustomExpert(false);
    } else if (value === "custom") {
      form.setValue("submitterName", "");
      form.setValue("submitterEmail", "");
      setShowCustomExpert(true);
    } else if (value === "mike") {
      form.setValue("submitterName", "Mike (Admin)");
      form.setValue("submitterEmail", "mike@mmivip.com");
      setShowCustomExpert(false);
    }
  };

  const onSubmit = async (data: FeedbackFormData) => {
    // Validate expert selection
    if (!selectedExpertId) {
      setExpertSelectionError("Please select an expert");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest("POST", "/api/feedback", {
        patentId,
        ideaId,
        ...data,
      });

      toast({
        title: "Feedback submitted!",
        description: "Thank you for your expert feedback. An admin will review it soon.",
      });

      // Reset form and selection state
      form.reset();
      setSelectedExpertId("");
      setShowCustomExpert(false);
      setExpertSelectionError("");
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
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Expert Selection Dropdown (not part of form schema) */}
            <div className="space-y-3">
              <label className="text-base font-semibold">Expert *</label>
              <Select 
                onValueChange={handleExpertChange} 
                value={selectedExpertId}
              >
                <SelectTrigger data-testid="select-expert">
                  <SelectValue placeholder="Select an expert..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dennis">Dennis (dennis@expert.com)</SelectItem>
                  <SelectItem value="ken">Ken (ken@expert.com)</SelectItem>
                  <SelectItem value="sheri">Sheri (sheri@expert.com)</SelectItem>
                  <SelectItem value="giresh">Giresh (giresh@expert.com)</SelectItem>
                  <SelectItem value="kevin">Kevin D Harvard (kevin@expert.com)</SelectItem>
                  <SelectItem value="mike">Mike - Admin (mike@mmivip.com)</SelectItem>
                  <SelectItem value="custom">Other Expert...</SelectItem>
                </SelectContent>
              </Select>
              {expertSelectionError && (
                <p className="text-sm font-medium text-destructive">{expertSelectionError}</p>
              )}
            </div>

            {/* Show custom name/email fields only if "Other Expert" is selected */}
            {showCustomExpert && (
              <>
                <FormField
                  control={form.control}
                  name="submitterName"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Expert Name *</FormLabel>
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
                    <FormItem className="space-y-3">
                      <FormLabel className="text-base font-semibold">Expert Email *</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="jane@example.com" 
                          {...field} 
                          data-testid="input-submitter-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            <FormField
              control={form.control}
              name="viability"
              render={({ field }) => (
                <FormItem className="space-y-4">
                  <FormLabel className="text-base font-semibold">Viability Assessment *</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex flex-col space-y-2"
                      data-testid="radio-viability"
                    >
                      <FormItem className="flex items-start space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="viable" data-testid="radio-viable" className="mt-0.5" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                          <span>Viable - This idea has strong potential and is technically feasible</span>
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-start space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="needs-modification" data-testid="radio-needs-modification" className="mt-0.5" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
                          <span>Needs Modification - Good concept but requires changes</span>
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-start space-x-3 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="not-viable" data-testid="radio-not-viable" className="mt-0.5" />
                        </FormControl>
                        <FormLabel className="font-normal cursor-pointer flex items-start gap-2">
                          <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          <span>Not Viable - Significant technical or market concerns</span>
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
                <FormItem className="space-y-3">
                  <FormLabel className="text-base font-semibold">Detailed Feedback *</FormLabel>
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
