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
import { Lightbulb, Loader2 } from "lucide-react";

interface PatentGeneratorFormProps {
  onSubmit: (data: PatentGenerationRequest) => void;
  isLoading?: boolean;
}

export function PatentGeneratorForm({ onSubmit, isLoading = false }: PatentGeneratorFormProps) {
  const form = useForm<PatentGenerationRequest>({
    resolver: zodResolver(patentGenerationRequestSchema),
    defaultValues: {
      industry: "",
      subdomain: "",
      problem: "",
      numIdeas: 5,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-base font-semibold">Industry</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="e.g., shoelace technology, medical devices, renewable energy"
                    disabled={isLoading}
                    data-testid="input-industry"
                    className="text-base"
                  />
                </FormControl>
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
                    placeholder="e.g., fastening systems, wearable sensors, solar panels"
                    disabled={isLoading}
                    data-testid="input-subdomain"
                    className="text-base"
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
                <FormLabel className="text-base font-semibold">Problem Description</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Describe the problem you want to solve. Be specific about current limitations, pain points, or inefficiencies..."
                    disabled={isLoading}
                    data-testid="input-problem"
                    className="min-h-32 text-base resize-none"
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
                    <SelectTrigger data-testid="select-numideas" className="text-base">
                      <SelectValue placeholder="Select number of ideas" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="1">1 idea</SelectItem>
                    <SelectItem value="2">2 ideas</SelectItem>
                    <SelectItem value="3">3 ideas</SelectItem>
                    <SelectItem value="4">4 ideas</SelectItem>
                    <SelectItem value="5">5 ideas</SelectItem>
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
