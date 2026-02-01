import { type ClipboardEvent, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { patentGenerationRequestSchema, type PatentGenerationRequest } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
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
import { Lightbulb, Loader2, ClipboardPaste, Wand2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface PatentGeneratorFormProps {
  onSubmit: (data: PatentGenerationRequest) => void;
  isLoading?: boolean;
}

function parseTabularData(text: string): { industry: string; subdomain: string; problem: string } | null {
  // Try to parse tab-separated values (from Excel/Sheets)
  const lines = text.trim().split('\n');
  
  for (const line of lines) {
    // Split by tabs
    const parts = line.split('\t').map(p => p.trim()).filter(p => p.length > 0);
    
    // If we have at least 3 parts, assume it's Industry, Subdomain, Problem
    if (parts.length >= 3) {
      return {
        industry: parts[0],
        subdomain: parts[1],
        problem: parts[2],
      };
    }
  }
  
  return null;
}

// Common industries for dropdown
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
  "Food and Agriculture",
  "Financial Technology (FinTech)",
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

export function PatentGeneratorForm({ onSubmit, isLoading = false }: PatentGeneratorFormProps) {
  const { toast } = useToast();
  const [showCustomIndustry, setShowCustomIndustry] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  
  const polishMutation = useMutation({
    mutationFn: async ({ text, mode }: { text: string; mode: 'polish' | 'rewrite' | 'expand' }) => {
      setIsPolishing(true);
      const res = await apiRequest("POST", "/api/polish", { text, mode });
      return res.json();
    },
    onSuccess: (data) => {
      form.setValue('problem', data.text);
      toast({
        title: "Description improved",
        description: "Your problem description has been enhanced by AI.",
        duration: 3000,
      });
    },
    onError: () => {
      toast({
        title: "Failed to improve",
        description: "Could not improve the description. Please try again.",
        variant: "destructive",
        duration: 5000,
      });
    },
    onSettled: () => {
      setIsPolishing(false);
    },
  });

  const handlePolish = (mode: 'polish' | 'rewrite' | 'expand') => {
    const currentText = form.getValues('problem');
    if (!currentText || currentText.trim().length < 10) {
      toast({
        title: "Text too short",
        description: "Please enter at least 10 characters to polish.",
        variant: "destructive",
      });
      return;
    }
    polishMutation.mutate({ text: currentText, mode });
  };
  
  const form = useForm<PatentGenerationRequest>({
    resolver: zodResolver(patentGenerationRequestSchema),
    defaultValues: {
      industry: "",
      subdomain: "",
      problem: "",
      numIdeas: 5,
    },
  });

  const handlePaste = (e: ClipboardEvent) => {
    const pastedText = e.clipboardData.getData('text');
    
    // Try to parse as tabular data
    const parsed = parseTabularData(pastedText);
    
    if (parsed) {
      e.preventDefault();
      
      // Auto-fill the form fields
      form.setValue('industry', parsed.industry);
      form.setValue('subdomain', parsed.subdomain);
      form.setValue('problem', parsed.problem);
      
      toast({
        title: "Data Imported",
        description: "Successfully populated form from pasted table data",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" onPaste={handlePaste}>
        <div className="bg-muted/50 border border-dashed rounded-lg p-3 mb-4">
          <div className="flex items-start gap-2 text-sm">
            <ClipboardPaste className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-muted-foreground leading-relaxed">
              <span className="font-medium text-foreground">Tip:</span> Copy a row from your spreadsheet (Industry, Subdomain, Problem) and paste anywhere in this form to auto-fill all fields
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-semibold">Industry</FormLabel>
                {showCustomIndustry ? (
                  <div className="space-y-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Enter custom industry name"
                        disabled={isLoading}
                        data-testid="input-industry-custom"
                        className="text-base h-12 touch-manipulation"
                      />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowCustomIndustry(false);
                        field.onChange("");
                      }}
                      disabled={isLoading}
                      className="text-xs"
                    >
                      ← Back to dropdown
                    </Button>
                  </div>
                ) : (
                  <Select
                    onValueChange={(value) => {
                      if (value === "CUSTOM") {
                        setShowCustomIndustry(true);
                        field.onChange("");
                      } else {
                        field.onChange(value);
                      }
                    }}
                    value={field.value || undefined}
                    disabled={isLoading}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-industry" className="text-base h-12 touch-manipulation">
                        <SelectValue placeholder="Select an industry" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-[60vh] overflow-y-auto">
                      {COMMON_INDUSTRIES.map((industry) => (
                        <SelectItem 
                          key={industry} 
                          value={industry}
                          className="min-h-[44px] py-3 px-4 touch-manipulation cursor-pointer"
                        >
                          {industry}
                        </SelectItem>
                      ))}
                      <SelectItem 
                        value="CUSTOM" 
                        className="font-semibold text-accent min-h-[44px] py-3 px-4 touch-manipulation cursor-pointer"
                      >
                        + Custom Industry...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="subdomain"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-semibold">Subdomain</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="e.g., Post-Quantum Cryptography, Wearable Sensors, Solar Panels"
                    disabled={isLoading}
                    data-testid="input-subdomain"
                    className="text-base h-12 touch-manipulation"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="problem"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel className="text-base font-semibold">Problem Description</FormLabel>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isLoading || isPolishing}
                        aria-busy={isPolishing}
                        data-testid="button-ai-polish"
                        className="h-8 gap-1 text-primary hover:text-primary"
                      >
                        {isPolishing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Wand2 className="h-4 w-4" />
                        )}
                        <span className="hidden sm:inline">{isPolishing ? 'Improving...' : 'AI Improve'}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handlePolish('polish')} data-testid="menu-polish">
                        <Wand2 className="h-4 w-4 mr-2" />
                        Polish - Improve clarity
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePolish('rewrite')} data-testid="menu-rewrite">
                        <Wand2 className="h-4 w-4 mr-2" />
                        Rewrite - Complete overhaul
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePolish('expand')} data-testid="menu-expand">
                        <Wand2 className="h-4 w-4 mr-2" />
                        Expand - Add more details
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Describe the problem you want to solve. Be specific about current limitations, pain points, or inefficiencies..."
                    disabled={isLoading || isPolishing}
                    data-testid="input-problem"
                    className="min-h-32 text-base resize-none touch-manipulation p-4"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="numIdeas"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-semibold">Number of Patent Ideas</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  defaultValue={field.value.toString()}
                  disabled={isLoading}
                >
                  <FormControl>
                    <SelectTrigger data-testid="select-numideas" className="text-base h-12 touch-manipulation">
                      <SelectValue placeholder="Select number of ideas" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="max-h-[60vh]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <SelectItem 
                        key={num} 
                        value={num.toString()} 
                        className="min-h-[44px] py-3 px-4 touch-manipulation cursor-pointer"
                      >
                        {num} {num === 1 ? 'idea' : 'ideas'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 text-base font-semibold"
          data-testid="button-generate"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              AI Analyzing...
            </>
          ) : (
            <>
              <Lightbulb className="mr-2 h-5 w-5" />
              Generate Patent Ideas
            </>
          )}
        </Button>
      </form>
    </Form>
  );
}
