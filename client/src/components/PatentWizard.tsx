import { useState, type ClipboardEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { patentGenerationRequestSchema, type PatentGenerationRequest } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Lightbulb,
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Building2,
  Target,
  FileText,
  Sparkles,
  Check,
  ArrowRight,
  Settings2,
  Zap,
  Building,
  GraduationCap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PatentWizardProps {
  onSubmit: (data: PatentGenerationRequest) => void;
  isLoading?: boolean;
}

// Example prompts for each industry
const INDUSTRY_EXAMPLES: Record<string, { subdomain: string; problem: string }[]> = {
  "Artificial Intelligence & Machine Learning": [
    {
      subdomain: "Natural Language Processing",
      problem: "Current chatbots struggle with context retention across long conversations, leading to repetitive and inaccurate responses.",
    },
    {
      subdomain: "Computer Vision",
      problem: "Medical image analysis systems have high false positive rates when detecting early-stage tumors.",
    },
  ],
  "Healthcare & Medical Devices": [
    {
      subdomain: "Remote Patient Monitoring",
      problem: "Elderly patients often forget to take medications on time, leading to poor health outcomes.",
    },
    {
      subdomain: "Surgical Robotics",
      problem: "Minimally invasive surgeries require expensive equipment that smaller hospitals cannot afford.",
    },
  ],
  "Financial Technology (FinTech)": [
    {
      subdomain: "Fraud Detection",
      problem: "Credit card fraud detection systems have a 3-5 second delay, allowing fraudulent transactions to complete.",
    },
    {
      subdomain: "Digital Payments",
      problem: "Cross-border payments take 3-5 days and charge 5-7% fees, hurting small businesses.",
    },
  ],
  "Clean Energy & Sustainability": [
    {
      subdomain: "Solar Energy Storage",
      problem: "Home solar battery systems lose 15-20% efficiency in cold weather conditions.",
    },
    {
      subdomain: "Smart Grid",
      problem: "Power grid operators cannot predict renewable energy supply fluctuations accurately.",
    },
  ],
};

const COMMON_INDUSTRIES = [
  "Aerospace & Defense",
  "Artificial Intelligence & Machine Learning",
  "Automotive & Transportation",
  "Biotechnology & Life Sciences",
  "Clean Energy & Sustainability",
  "Consumer Electronics",
  "Cybersecurity",
  "E-commerce & Retail",
  "Education Technology",
  "Financial Technology (FinTech)",
  "Food and Agriculture",
  "Healthcare & Medical Devices",
  "Internet of Things (IoT)",
  "Manufacturing & Industrial",
  "Materials Science",
  "Pharmaceuticals",
  "Quantum Computing",
  "Robotics & Automation",
  "Software & Cloud Computing",
  "Telecommunications",
];

const WIZARD_STEPS = [
  {
    id: 1,
    title: "Select Industry",
    description: "Choose your innovation area",
    icon: Building2,
  },
  {
    id: 2,
    title: "Define Focus",
    description: "Specify your subdomain",
    icon: Target,
  },
  {
    id: 3,
    title: "Describe Problem",
    description: "Explain the challenge",
    icon: FileText,
  },
  {
    id: 4,
    title: "Generate",
    description: "Review & create patents",
    icon: Sparkles,
  },
];

export function PatentWizard({ onSubmit, isLoading = false }: PatentWizardProps) {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [showCustomIndustry, setShowCustomIndustry] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const form = useForm<PatentGenerationRequest>({
    resolver: zodResolver(patentGenerationRequestSchema),
    defaultValues: {
      industry: "",
      subdomain: "",
      problem: "",
      numIdeas: 5,
      trackOneFiling: false,
      entityStatus: undefined,
      estimatedTrl: undefined,
    },
  });

  const watchedIndustry = form.watch("industry");
  const watchedSubdomain = form.watch("subdomain");
  const watchedProblem = form.watch("problem");

  const examples = INDUSTRY_EXAMPLES[watchedIndustry] || [];

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return watchedIndustry.length > 0;
      case 2:
        return watchedSubdomain.length > 0;
      case 3:
        return watchedProblem.length >= 20;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep < 4 && canProceed()) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleExampleClick = (example: { subdomain: string; problem: string }) => {
    form.setValue("subdomain", example.subdomain);
    form.setValue("problem", example.problem);
    setCurrentStep(4); // Jump to review
    toast({
      title: "Example Applied",
      description: "Form populated with example. Feel free to modify!",
    });
  };

  const progressPercentage = ((currentStep - 1) / (WIZARD_STEPS.length - 1)) * 100;

  return (
    <div className="space-y-6" id="patent-wizard">
      {/* Progress Header */}
      <div className="space-y-4" id="wizard-progress">
        <Progress value={progressPercentage} className="h-2" />

        {/* Step Indicators */}
        <div className="grid grid-cols-4 gap-2">
          {WIZARD_STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            const StepIcon = step.icon;

            return (
              <button
                key={step.id}
                onClick={() => {
                  // Allow going back to completed steps
                  if (step.id < currentStep) {
                    setCurrentStep(step.id);
                  }
                }}
                disabled={step.id > currentStep}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
                  isCurrent && "bg-primary/10 border-2 border-primary",
                  isCompleted && "bg-green-500/10 cursor-pointer hover:bg-green-500/20",
                  !isCurrent && !isCompleted && "opacity-50"
                )}
                id={`wizard-step-${step.id}`}
              >
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full",
                    isCurrent && "bg-primary text-primary-foreground",
                    isCompleted && "bg-green-500 text-white",
                    !isCurrent && !isCompleted && "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <StepIcon className="h-4 w-4" />
                  )}
                </div>
                <span className="text-xs font-medium hidden sm:block">{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Step 1: Industry Selection */}
          {currentStep === 1 && (
            <Card id="wizard-step-1-content">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Select Your Industry
                </CardTitle>
                <CardDescription>
                  Choose the industry where your innovation applies
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {showCustomIndustry ? (
                  <div className="space-y-3">
                    <FormField
                      control={form.control}
                      name="industry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom Industry</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Enter your industry name"
                              id="wizard-input-industry-custom"
                              className="h-12"
                              autoFocus
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowCustomIndustry(false);
                        form.setValue("industry", "");
                      }}
                      id="wizard-btn-back-to-dropdown"
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Back to list
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COMMON_INDUSTRIES.map((industry) => (
                      <Button
                        key={industry}
                        type="button"
                        variant={watchedIndustry === industry ? "default" : "outline"}
                        className={cn(
                          "justify-start h-auto py-3 px-4 text-left",
                          watchedIndustry === industry && "ring-2 ring-primary"
                        )}
                        onClick={() => form.setValue("industry", industry)}
                        id={`wizard-industry-${industry.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                      >
                        {industry}
                      </Button>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-start h-auto py-3 px-4 text-left border-dashed"
                      onClick={() => setShowCustomIndustry(true)}
                      id="wizard-btn-custom-industry"
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      Custom Industry...
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 2: Subdomain */}
          {currentStep === 2 && (
            <Card id="wizard-step-2-content">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Define Your Focus Area
                </CardTitle>
                <CardDescription>
                  Specify the subdomain or niche within {watchedIndustry}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="subdomain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subdomain / Focus Area</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="e.g., Natural Language Processing, Wearable Sensors"
                          id="wizard-input-subdomain"
                          className="h-12"
                        />
                      </FormControl>
                      <FormDescription>
                        Be specific about the technology or application area
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Example Templates */}
                {examples.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">
                      Quick start with an example:
                    </p>
                    <div className="grid gap-2">
                      {examples.map((example, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleExampleClick(example)}
                          className="text-left p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                          id={`wizard-example-${idx}`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-xs">
                              Example
                            </Badge>
                            <span className="font-medium text-sm">{example.subdomain}</span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {example.problem}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 3: Problem Description */}
          {currentStep === 3 && (
            <Card id="wizard-step-3-content">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Describe the Problem
                </CardTitle>
                <CardDescription>
                  Explain the challenge you want to solve in {watchedSubdomain}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="problem"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Problem Description</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Describe the problem in detail. Include current limitations, pain points, metrics, or inefficiencies..."
                          id="wizard-input-problem"
                          className="min-h-[150px] resize-none"
                        />
                      </FormControl>
                      <FormDescription>
                        <span className={cn(
                          "text-xs",
                          watchedProblem.length < 20 && "text-orange-500",
                          watchedProblem.length >= 20 && watchedProblem.length < 100 && "text-yellow-500",
                          watchedProblem.length >= 100 && "text-green-500"
                        )}>
                          {watchedProblem.length} characters
                          {watchedProblem.length < 20 && " (minimum 20)"}
                          {watchedProblem.length >= 100 && " ✓ Good detail"}
                        </span>
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Writing Tips */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                  <p className="text-sm font-medium">Tips for better results:</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• Include specific metrics (e.g., "takes 5 hours", "costs $1000")</li>
                    <li>• Mention who is affected by this problem</li>
                    <li>• Describe current solutions and their limitations</li>
                    <li>• Be specific about the context or environment</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 4: Review & Generate */}
          {currentStep === 4 && (
            <Card id="wizard-step-4-content">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Review & Generate
                </CardTitle>
                <CardDescription>
                  Confirm your inputs and generate patent ideas
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-muted-foreground">Industry</span>
                    <Badge variant="secondary">{watchedIndustry}</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-muted-foreground">Focus Area</span>
                    <Badge variant="secondary">{watchedSubdomain}</Badge>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <span className="text-sm text-muted-foreground block mb-2">Problem</span>
                    <p className="text-sm">{watchedProblem}</p>
                  </div>
                </div>

                {/* Number of Ideas */}
                <FormField
                  control={form.control}
                  name="numIdeas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Patent Ideas</FormLabel>
                      <Select
                        onValueChange={(value) => field.onChange(parseInt(value))}
                        defaultValue={field.value.toString()}
                      >
                        <FormControl>
                          <SelectTrigger id="wizard-select-numideas" className="h-12">
                            <SelectValue placeholder="Select number of ideas" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map((num) => (
                            <SelectItem key={num} value={num.toString()}>
                              {num} {num === 1 ? "idea" : "ideas"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Advanced CPPS Options */}
                <Collapsible
                  open={showAdvancedOptions}
                  onOpenChange={setShowAdvancedOptions}
                  className="border rounded-lg"
                  id="wizard-advanced-options"
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full flex items-center justify-between p-4 h-auto"
                      id="wizard-btn-advanced-toggle"
                    >
                      <div className="flex items-center gap-2">
                        <Settings2 className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Advanced Scoring Options</span>
                        <Badge variant="secondary" className="text-xs">Optional</Badge>
                      </div>
                      <ChevronDown className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform",
                        showAdvancedOptions && "rotate-180"
                      )} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="px-4 pb-4 space-y-4">
                    <p className="text-xs text-muted-foreground">
                      These options help calculate more accurate CPPS (Comprehensive Patent Potential Score) estimates for filing costs and strategic recommendations.
                    </p>

                    {/* Track One Filing */}
                    <FormField
                      control={form.control}
                      name="trackOneFiling"
                      render={({ field }) => (
                        <FormItem className="flex items-start space-x-3 space-y-0 rounded-lg border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              id="wizard-input-track-one"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="flex items-center gap-2 cursor-pointer">
                              <Zap className="h-4 w-4 text-amber-500" />
                              Track One Prioritized Examination
                            </FormLabel>
                            <FormDescription className="text-xs">
                              USPTO priority processing (12-month goal). Adds ~$1,000-$4,000 in fees but accelerates examination.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    {/* Entity Status */}
                    <FormField
                      control={form.control}
                      name="entityStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Building className="h-4 w-4 text-muted-foreground" />
                            Entity Status
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value || ""}
                          >
                            <FormControl>
                              <SelectTrigger id="wizard-input-entity-status" className="h-12">
                                <SelectValue placeholder="Select your entity type (optional)" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="micro">
                                <div className="flex flex-col items-start">
                                  <span className="font-medium">Micro Entity</span>
                                  <span className="text-xs text-muted-foreground">75% fee discount (solo inventors, small startups)</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="small">
                                <div className="flex flex-col items-start">
                                  <span className="font-medium">Small Entity</span>
                                  <span className="text-xs text-muted-foreground">50% fee discount (&lt;500 employees)</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="large">
                                <div className="flex flex-col items-start">
                                  <span className="font-medium">Large Entity</span>
                                  <span className="text-xs text-muted-foreground">Standard USPTO fees</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription className="text-xs">
                            Affects USPTO filing fee estimates. Micro entities pay 75% less than large entities.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Estimated TRL */}
                    <FormField
                      control={form.control}
                      name="estimatedTrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <GraduationCap className="h-4 w-4 text-muted-foreground" />
                            Technology Readiness Level (TRL)
                          </FormLabel>
                          <Select
                            onValueChange={(value) => field.onChange(parseInt(value))}
                            value={field.value?.toString() || ""}
                          >
                            <FormControl>
                              <SelectTrigger id="wizard-input-trl" className="h-12">
                                <SelectValue placeholder="Estimate your TRL (optional)" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">TRL 1 - Basic principles observed</SelectItem>
                              <SelectItem value="2">TRL 2 - Technology concept formulated</SelectItem>
                              <SelectItem value="3">TRL 3 - Proof of concept</SelectItem>
                              <SelectItem value="4">TRL 4 - Lab validation</SelectItem>
                              <SelectItem value="5">TRL 5 - Relevant environment validation</SelectItem>
                              <SelectItem value="6">TRL 6 - Prototype demonstration</SelectItem>
                              <SelectItem value="7">TRL 7 - System prototype in operational environment</SelectItem>
                              <SelectItem value="8">TRL 8 - System complete and qualified</SelectItem>
                              <SelectItem value="9">TRL 9 - Full commercial operation</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription className="text-xs">
                            Higher TRL (6-9) indicates more mature technology, which affects patent timing recommendations.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CollapsibleContent>
                </Collapsible>

                {/* What You'll Get */}
                <div className="border rounded-lg p-4 space-y-2">
                  <p className="text-sm font-medium">What you'll receive:</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      Complete patent concepts with claims
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      <span><strong>CPPS Score</strong> - Comprehensive Patent Potential Score (0-100)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      Sub-scores: Novelty, Legal, Market & Financial viability
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      Prior art gap analysis
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      USPTO filing cost estimates (2025 fees)
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      Strategic filing recommendations
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 text-green-500" />
                      USPTO-ready document generation
                    </li>
                  </ul>
                </div>

                {/* Generate Button */}
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-14 text-lg font-semibold"
                  id="wizard-btn-generate"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Generating Patent Ideas...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="mr-2 h-5 w-5" />
                      Generate {form.getValues("numIdeas")} Patent Ideas
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Navigation Buttons */}
          {currentStep < 4 && (
            <div className="flex justify-between gap-4" id="wizard-navigation">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={currentStep === 1}
                id="wizard-btn-back"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              <Button
                type="button"
                onClick={handleNext}
                disabled={!canProceed()}
                id="wizard-btn-next"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          )}

          {currentStep === 4 && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleBack}
              className="w-full"
              id="wizard-btn-edit"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Edit Details
            </Button>
          )}
        </form>
      </Form>
    </div>
  );
}
