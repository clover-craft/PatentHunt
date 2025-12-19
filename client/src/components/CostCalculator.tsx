import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, DollarSign, Calculator, Globe, ChevronDown, ChevronUp, Info } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CostBreakdown {
  category: string;
  subcategory: string;
  amount: number;
  timing: string;
  notes?: string;
}

interface PatentCostEstimate {
  entityStatus: "micro" | "small" | "large";
  filingCosts: {
    provisional: number;
    nonProvisional: number;
    search: number;
    examination: number;
    excessClaims: number;
    total: number;
  };
  prosecutionCosts: {
    expectedOfficeActions: number;
    costPerResponse: number;
    rceLikelihood: number;
    rceCost: number;
    totalExpected: number;
  };
  maintenanceCosts: {
    year3_5: number;
    year7_5: number;
    year11_5: number;
    total: number;
  };
  foreignFilingEstimates?: {
    pctFiling: number;
    nationalPhasePerCountry: number;
    countryBreakdown: { country: string; cost: number }[];
    totalInternational: number;
  };
  totalLifetimeCost: {
    minimum: number;
    expected: number;
    maximum: number;
  };
  breakdown: CostBreakdown[];
  assumptions: string[];
}

interface CostCalculatorProps {
  title?: string;
  abstract?: string;
  claims?: string[];
  claimCount?: number;
  includeInternational?: boolean;
  countries?: string[];
  defaultEntityStatus?: "micro" | "small" | "large";
  defaultComplexity?: "simple" | "moderate" | "complex";
  onCalculationComplete?: (estimate: PatentCostEstimate) => void;
}

export function CostCalculator({
  title,
  abstract,
  claims,
  claimCount: initialClaimCount = 20,
  includeInternational: initialInternational = false,
  countries: initialCountries = [],
  defaultEntityStatus = "small",
  defaultComplexity = "moderate",
  onCalculationComplete,
}: CostCalculatorProps) {
  const [entityStatus, setEntityStatus] = useState<"micro" | "small" | "large">(defaultEntityStatus);
  const [complexity, setComplexity] = useState<"simple" | "moderate" | "complex">(defaultComplexity);
  const [claimCount, setClaimCount] = useState(initialClaimCount);
  const [includeProvisional, setIncludeProvisional] = useState(true);
  const [trackOneFiling, setTrackOneFiling] = useState(false);
  const [includeInternational, setIncludeInternational] = useState(initialInternational);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(initialCountries);
  const [estimate, setEstimate] = useState<PatentCostEstimate | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const availableCountries = [
    { code: "EP", name: "European Patent (EPO)", cost: 15000 },
    { code: "CN", name: "China", cost: 8000 },
    { code: "JP", name: "Japan", cost: 10000 },
    { code: "KR", name: "South Korea", cost: 7000 },
    { code: "IN", name: "India", cost: 5000 },
    { code: "CA", name: "Canada", cost: 8000 },
    { code: "AU", name: "Australia", cost: 7500 },
    { code: "BR", name: "Brazil", cost: 6000 },
  ];

  const calculateMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest<PatentCostEstimate>("POST", "/api/analytics/calculate-cost", {
        title,
        abstract,
        claims,
        claimCount,
        entityStatus,
        complexity,
        includeProvisional,
        trackOneFiling,
        includeInternational,
        countries: selectedCountries,
      });
      return response;
    },
    onSuccess: (data) => {
      setEstimate(data);
      onCalculationComplete?.(data);
    },
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const toggleCountry = (code: string) => {
    setSelectedCountries((prev) =>
      prev.includes(code)
        ? prev.filter((c) => c !== code)
        : [...prev, code]
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Patent Cost Calculator
        </CardTitle>
        <CardDescription>
          Estimate the total lifetime cost of your patent including filing, prosecution, and maintenance fees
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {!estimate ? (
          <>
            {/* Configuration Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Entity Status</Label>
                <Select value={entityStatus} onValueChange={(v) => setEntityStatus(v as typeof entityStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="micro">Micro Entity (75% discount)</SelectItem>
                    <SelectItem value="small">Small Entity (50% discount)</SelectItem>
                    <SelectItem value="large">Large Entity (no discount)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Complexity Level</Label>
                <Select value={complexity} onValueChange={(v) => setComplexity(v as typeof complexity)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simple">Simple (1-2 office actions)</SelectItem>
                    <SelectItem value="moderate">Moderate (2-3 office actions)</SelectItem>
                    <SelectItem value="complex">Complex (3+ office actions)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Number of Claims</Label>
                <Select value={claimCount.toString()} onValueChange={(v) => setClaimCount(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 claims</SelectItem>
                    <SelectItem value="15">15 claims</SelectItem>
                    <SelectItem value="20">20 claims (standard)</SelectItem>
                    <SelectItem value="25">25 claims</SelectItem>
                    <SelectItem value="30">30 claims</SelectItem>
                    <SelectItem value="40">40+ claims</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    id="provisional"
                    checked={includeProvisional}
                    onCheckedChange={setIncludeProvisional}
                  />
                  <Label htmlFor="provisional" className="cursor-pointer">Include Provisional Filing</Label>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Provisional applications provide 12 months of "patent pending" status at lower cost</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    id="trackOne"
                    checked={trackOneFiling}
                    onCheckedChange={setTrackOneFiling}
                  />
                  <Label htmlFor="trackOne" className="cursor-pointer">Track One Prioritized Examination</Label>
                </div>
                <Badge variant="outline" className="text-xs">+$1,000-$4,000</Badge>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Switch
                    id="international"
                    checked={includeInternational}
                    onCheckedChange={setIncludeInternational}
                  />
                  <Label htmlFor="international" className="cursor-pointer">Include International Filing</Label>
                </div>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {includeInternational && (
              <div className="border rounded-lg p-4 space-y-3">
                <Label>Select Countries</Label>
                <div className="grid grid-cols-2 gap-2">
                  {availableCountries.map((country) => (
                    <div
                      key={country.code}
                      className={cn(
                        "border rounded-lg p-2 cursor-pointer transition-colors text-sm",
                        selectedCountries.includes(country.code)
                          ? "bg-primary/10 border-primary"
                          : "hover:bg-muted/50"
                      )}
                      onClick={() => toggleCountry(country.code)}
                    >
                      <div className="font-medium">{country.name}</div>
                      <div className="text-xs text-muted-foreground">~{formatCurrency(country.cost)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button
              className="w-full"
              onClick={() => calculateMutation.mutate()}
              disabled={calculateMutation.isPending}
            >
              {calculateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="mr-2 h-4 w-4" />
                  Calculate Costs
                </>
              )}
            </Button>
          </>
        ) : (
          <>
            {/* Results */}
            <Tabs defaultValue="summary">
              <TabsList className="w-full">
                <TabsTrigger value="summary" className="flex-1">Summary</TabsTrigger>
                <TabsTrigger value="timeline" className="flex-1">Timeline</TabsTrigger>
                <TabsTrigger value="breakdown" className="flex-1">Breakdown</TabsTrigger>
              </TabsList>

              <TabsContent value="summary" className="space-y-4 pt-4">
                {/* Total Cost Header */}
                <div className="bg-muted/50 rounded-lg p-6 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Estimated Lifetime Cost</p>
                  <p className="text-4xl font-bold">{formatCurrency(estimate.totalLifetimeCost.expected)}</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Range: {formatCurrency(estimate.totalLifetimeCost.minimum)} - {formatCurrency(estimate.totalLifetimeCost.maximum)}
                  </p>
                  <Badge variant="secondary" className="mt-2">
                    {estimate.entityStatus.charAt(0).toUpperCase() + estimate.entityStatus.slice(1)} Entity
                  </Badge>
                </div>

                {/* Cost Categories */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="border rounded-lg p-4 space-y-2">
                    <p className="text-sm text-muted-foreground">Filing Costs</p>
                    <p className="text-2xl font-bold">{formatCurrency(estimate.filingCosts.total)}</p>
                    <p className="text-xs text-muted-foreground">One-time</p>
                  </div>
                  <div className="border rounded-lg p-4 space-y-2">
                    <p className="text-sm text-muted-foreground">Prosecution</p>
                    <p className="text-2xl font-bold">{formatCurrency(estimate.prosecutionCosts.totalExpected)}</p>
                    <p className="text-xs text-muted-foreground">~{estimate.prosecutionCosts.expectedOfficeActions} office actions</p>
                  </div>
                  <div className="border rounded-lg p-4 space-y-2">
                    <p className="text-sm text-muted-foreground">Maintenance (20yr)</p>
                    <p className="text-2xl font-bold">{formatCurrency(estimate.maintenanceCosts.total)}</p>
                    <p className="text-xs text-muted-foreground">3.5, 7.5, 11.5 years</p>
                  </div>
                </div>

                {estimate.foreignFilingEstimates && (
                  <div className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      <p className="font-medium">International Filing</p>
                    </div>
                    <p className="text-2xl font-bold">{formatCurrency(estimate.foreignFilingEstimates.totalInternational)}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {estimate.foreignFilingEstimates.countryBreakdown.map((c) => (
                        <Badge key={c.country} variant="outline">
                          {c.country}: {formatCurrency(c.cost)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="timeline" className="space-y-4 pt-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="w-20 text-center">
                      <p className="text-xs text-muted-foreground">Year 0</p>
                      <p className="font-semibold">Filing</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{formatCurrency(estimate.filingCosts.total)}</p>
                      <p className="text-sm text-muted-foreground">USPTO filing fees + attorney drafting</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="w-20 text-center">
                      <p className="text-xs text-muted-foreground">Year 1-3</p>
                      <p className="font-semibold">Prosecution</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{formatCurrency(estimate.prosecutionCosts.totalExpected)}</p>
                      <p className="text-sm text-muted-foreground">
                        ~{estimate.prosecutionCosts.expectedOfficeActions} office action responses
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="w-20 text-center">
                      <p className="text-xs text-muted-foreground">Year 3.5</p>
                      <p className="font-semibold">1st Fee</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{formatCurrency(estimate.maintenanceCosts.year3_5)}</p>
                      <p className="text-sm text-muted-foreground">First maintenance fee</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="w-20 text-center">
                      <p className="text-xs text-muted-foreground">Year 7.5</p>
                      <p className="font-semibold">2nd Fee</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{formatCurrency(estimate.maintenanceCosts.year7_5)}</p>
                      <p className="text-sm text-muted-foreground">Second maintenance fee</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3 border rounded-lg">
                    <div className="w-20 text-center">
                      <p className="text-xs text-muted-foreground">Year 11.5</p>
                      <p className="font-semibold">3rd Fee</p>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold">{formatCurrency(estimate.maintenanceCosts.year11_5)}</p>
                      <p className="text-sm text-muted-foreground">Third maintenance fee</p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="breakdown" className="space-y-4 pt-4">
                <div className="space-y-2">
                  {estimate.breakdown.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="font-medium">{item.subcategory}</p>
                        <p className="text-xs text-muted-foreground">{item.category} | {item.timing}</p>
                      </div>
                      <p className="font-semibold">{formatCurrency(item.amount)}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm font-semibold mb-2">Assumptions</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {estimate.assumptions.map((assumption, idx) => (
                      <li key={idx}>• {assumption}</li>
                    ))}
                  </ul>
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>

      {estimate && (
        <CardFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEstimate(null);
              calculateMutation.reset();
            }}
          >
            Recalculate
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

export default CostCalculator;
