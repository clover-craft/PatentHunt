/**
 * Lifecycle Cost Calculator
 *
 * Calculates comprehensive patent costs including filing,
 * prosecution, maintenance, and international filing estimates.
 */

import { type ArtUnitPrediction } from "./art-unit-predictor";

export interface PatentCostEstimate {
  entityStatus: "micro" | "small" | "large";
  filingCosts: {
    provisional: number;
    nonProvisional: number;
    search: number;
    examination: number;
    excessClaims: number;
    excessIndependentClaims: number;
    applicationSize: number;
    total: number;
  };
  prosecutionCosts: {
    expectedOfficeActions: number;
    costPerResponse: number;
    rcelikelihood: number;
    rceCost: number;
    appealLikelihood: number;
    appealCost: number;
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
    suggestedCountries: string[];
    countryBreakdown: { country: string; cost: number }[];
    totalInternational: number;
  };
  totalLifetimeCost: {
    minimum: number; // Best case
    expected: number; // Based on art unit data
    maximum: number; // Worst case (multiple RCEs, appeals)
  };
  breakdown: {
    category: string;
    subcategory: string;
    amount: number;
    timing: string;
    notes?: string;
  }[];
  assumptions: string[];
}

// Track One (Prioritized Examination) Fees
const TRACK_ONE_FEES = {
  micro: 1000,
  small: 2000,
  large: 4000,
};

// Design Patent Fees
const DESIGN_PATENT_FEES = {
  filing: {
    micro: 200,
    small: 400,
    large: 800,
  },
  search: {
    micro: 40,
    small: 80,
    large: 160,
  },
  examination: {
    micro: 150,
    small: 300,
    large: 600,
  },
  issue: {
    micro: 200,
    small: 400,
    large: 800,
  },
  maintenance14: {
    // 14-year term, no maintenance fees
    micro: 0,
    small: 0,
    large: 0,
  },
  attorneyDrafting: {
    simple: 1500,
    moderate: 2500,
    complex: 4000,
  },
};

// 2025 USPTO Fee Schedule (effective January 2025)
const USPTO_FEES_2025 = {
  // Filing fees
  provisional: {
    micro: 320,
    small: 640,
    large: 1280,
  },
  nonProvisional: {
    micro: 400,
    small: 800,
    large: 1600,
  },
  searchFee: {
    micro: 200,
    small: 400,
    large: 800,
  },
  examinationFee: {
    micro: 200,
    small: 400,
    large: 800,
  },

  // Excess claims
  excessClaim: {
    // Over 20 claims total
    micro: 25,
    small: 50,
    large: 100,
  },
  excessIndependentClaim: {
    // Over 3 independent claims
    micro: 60,
    small: 120,
    large: 240,
  },
  applicationSizeOver100: {
    // Per 50 sheets over 100
    micro: 100,
    small: 200,
    large: 400,
  },

  // Issue and publication
  issueFee: {
    micro: 300,
    small: 600,
    large: 1200,
  },
  publicationFee: {
    all: 0, // Included with filing
  },

  // Prosecution
  rce: {
    // Request for Continued Examination
    micro: 350,
    small: 700,
    large: 1400,
  },
  appeal: {
    micro: 200,
    small: 400,
    large: 800,
  },
  oralHearing: {
    micro: 325,
    small: 650,
    large: 1300,
  },

  // Maintenance
  maintenance3_5: {
    micro: 425,
    small: 850,
    large: 1700,
  },
  maintenance7_5: {
    micro: 975,
    small: 1950,
    large: 3900,
  },
  maintenance11_5: {
    micro: 1650,
    small: 3300,
    large: 6600,
  },
};

// Attorney fee estimates
const ATTORNEY_FEES = {
  provisionalDrafting: {
    simple: 2500,
    moderate: 5000,
    complex: 10000,
  },
  nonProvisionalDrafting: {
    simple: 6000,
    moderate: 12000,
    complex: 25000,
  },
  officeActionResponse: {
    simple: 1500,
    moderate: 3000,
    complex: 6000,
  },
  rceWithAmendments: {
    simple: 2000,
    moderate: 4000,
    complex: 8000,
  },
  appealBrief: {
    all: 8000,
  },
  interview: {
    all: 500,
  },
};

// International filing costs (estimates)
const INTERNATIONAL_COSTS = {
  pctFiling: {
    filing: 1500,
    search: 2000,
    attorney: 3000,
    total: 6500,
  },
  nationalPhase: {
    EP: { filing: 2500, attorney: 5000, translation: 3000 },
    CN: { filing: 800, attorney: 3000, translation: 2000 },
    JP: { filing: 1200, attorney: 4000, translation: 3000 },
    KR: { filing: 600, attorney: 2500, translation: 1500 },
    AU: { filing: 800, attorney: 2000, translation: 0 },
    CA: { filing: 600, attorney: 2000, translation: 0 },
    IN: { filing: 400, attorney: 1500, translation: 0 },
    BR: { filing: 500, attorney: 2000, translation: 1000 },
  },
};

// Industry-based complexity mapping
const INDUSTRY_COMPLEXITY: Record<string, "simple" | "moderate" | "complex"> = {
  software: "moderate",
  "artificial intelligence": "complex",
  "machine learning": "complex",
  biotech: "complex",
  pharmaceutical: "complex",
  medical: "complex",
  mechanical: "simple",
  electrical: "moderate",
  chemical: "moderate",
  semiconductor: "complex",
  fintech: "moderate",
  ecommerce: "moderate",
  iot: "moderate",
  automotive: "moderate",
  aerospace: "complex",
  energy: "moderate",
  default: "moderate",
};

export interface CostCalculatorInput {
  entityStatus: "micro" | "small" | "large";
  artUnitPrediction?: ArtUnitPrediction;
  claimCount: {
    independent: number;
    total: number;
  };
  industry?: string;
  internationalStrategy?: string[];
  includeProvisional?: boolean;
  includeTrackOne?: boolean;
}

export interface DesignPatentCost {
  entityStatus: "micro" | "small" | "large";
  filingCost: number;
  searchFee: number;
  examinationFee: number;
  issueFee: number;
  attorneyFees: number;
  totalCost: number;
  termYears: 15; // Design patents: 15 years from grant date
  maintenanceFees: number; // $0 for design patents
  advantages: string[];
  disadvantages: string[];
}

export interface ProvisionalTimeline {
  provisionalFilingDate: string;
  conversionDeadline: string;
  daysRemaining: number;
  isExpired: boolean;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  recommendedActions: string[];
  pctDeadline: string;
  pctDaysRemaining: number;
}

/**
 * Calculate comprehensive patent lifecycle costs
 */
export function calculateLifetimeCost(input: CostCalculatorInput): PatentCostEstimate {
  const {
    entityStatus,
    artUnitPrediction,
    claimCount,
    industry = "default",
    internationalStrategy = [],
    includeProvisional = true,
    includeTrackOne = false,
  } = input;

  const complexity = INDUSTRY_COMPLEXITY[industry.toLowerCase()] || INDUSTRY_COMPLEXITY.default;
  const fees = USPTO_FEES_2025;
  const attorneyFees = ATTORNEY_FEES;

  const breakdown: PatentCostEstimate["breakdown"] = [];
  const assumptions: string[] = [];

  // =====================
  // FILING COSTS
  // =====================
  const filingCosts = {
    provisional: includeProvisional
      ? fees.provisional[entityStatus] + attorneyFees.provisionalDrafting[complexity]
      : 0,
    nonProvisional:
      fees.nonProvisional[entityStatus] + attorneyFees.nonProvisionalDrafting[complexity],
    search: fees.searchFee[entityStatus],
    examination: fees.examinationFee[entityStatus],
    excessClaims:
      claimCount.total > 20
        ? (claimCount.total - 20) * fees.excessClaim[entityStatus]
        : 0,
    excessIndependentClaims:
      claimCount.independent > 3
        ? (claimCount.independent - 3) * fees.excessIndependentClaim[entityStatus]
        : 0,
    applicationSize: 0, // Assume under 100 pages
    total: 0,
  };

  filingCosts.total =
    filingCosts.provisional +
    filingCosts.nonProvisional +
    filingCosts.search +
    filingCosts.examination +
    filingCosts.excessClaims +
    filingCosts.excessIndependentClaims +
    filingCosts.applicationSize;

  // Add filing breakdown
  if (includeProvisional) {
    breakdown.push({
      category: "Filing",
      subcategory: "Provisional Application",
      amount: filingCosts.provisional,
      timing: "Year 0",
      notes: "USPTO fee + attorney drafting",
    });
  }

  breakdown.push({
    category: "Filing",
    subcategory: "Non-Provisional Application",
    amount: filingCosts.nonProvisional,
    timing: includeProvisional ? "Year 1" : "Year 0",
    notes: "USPTO fee + attorney drafting",
  });

  breakdown.push({
    category: "Filing",
    subcategory: "Search & Examination",
    amount: filingCosts.search + filingCosts.examination,
    timing: includeProvisional ? "Year 1" : "Year 0",
  });

  if (filingCosts.excessClaims > 0) {
    breakdown.push({
      category: "Filing",
      subcategory: "Excess Claims",
      amount: filingCosts.excessClaims + filingCosts.excessIndependentClaims,
      timing: includeProvisional ? "Year 1" : "Year 0",
      notes: `${claimCount.total - 20} excess total, ${Math.max(0, claimCount.independent - 3)} excess independent`,
    });
  }

  // Track One (Prioritized Examination)
  const trackOneCost = includeTrackOne ? TRACK_ONE_FEES[entityStatus] : 0;
  if (includeTrackOne) {
    filingCosts.total += trackOneCost;
    breakdown.push({
      category: "Filing",
      subcategory: "Track One (Prioritized Examination)",
      amount: trackOneCost,
      timing: includeProvisional ? "Year 1" : "Year 0",
      notes: "Reduces pendency from 24-36 months to 6-12 months",
    });
  }

  // =====================
  // PROSECUTION COSTS
  // =====================
  const expectedOAs = artUnitPrediction?.historicalStats?.avgProsecutionRounds || 2.5;
  const rceProb = artUnitPrediction?.historicalStats?.common101Rejections ? 0.4 : 0.25;
  const appealProb = 0.15;

  const prosecutionCosts = {
    expectedOfficeActions: Math.ceil(expectedOAs),
    costPerResponse: attorneyFees.officeActionResponse[complexity],
    rcelikelihood: rceProb * 100,
    rceCost: fees.rce[entityStatus] + attorneyFees.rceWithAmendments[complexity],
    appealLikelihood: appealProb * 100,
    appealCost: fees.appeal[entityStatus] + attorneyFees.appealBrief.all,
    totalExpected: 0,
  };

  // Calculate expected prosecution cost
  const oaCost = prosecutionCosts.expectedOfficeActions * prosecutionCosts.costPerResponse;
  const expectedRceCost = rceProb * prosecutionCosts.rceCost;
  const expectedAppealCost = appealProb * prosecutionCosts.appealCost;
  const issueFee = fees.issueFee[entityStatus];

  prosecutionCosts.totalExpected = oaCost + expectedRceCost + expectedAppealCost + issueFee;

  breakdown.push({
    category: "Prosecution",
    subcategory: "Office Action Responses",
    amount: oaCost,
    timing: "Years 1-3",
    notes: `~${prosecutionCosts.expectedOfficeActions} expected responses`,
  });

  breakdown.push({
    category: "Prosecution",
    subcategory: "RCE (if needed)",
    amount: Math.round(expectedRceCost),
    timing: "Years 2-3",
    notes: `${(rceProb * 100).toFixed(0)}% probability`,
  });

  breakdown.push({
    category: "Prosecution",
    subcategory: "Issue Fee",
    amount: issueFee,
    timing: "Upon Allowance",
  });

  // =====================
  // MAINTENANCE COSTS
  // =====================
  const maintenanceCosts = {
    year3_5: fees.maintenance3_5[entityStatus],
    year7_5: fees.maintenance7_5[entityStatus],
    year11_5: fees.maintenance11_5[entityStatus],
    total: 0,
  };

  maintenanceCosts.total =
    maintenanceCosts.year3_5 + maintenanceCosts.year7_5 + maintenanceCosts.year11_5;

  breakdown.push({
    category: "Maintenance",
    subcategory: "3.5 Year Fee",
    amount: maintenanceCosts.year3_5,
    timing: "Year 3-4",
  });

  breakdown.push({
    category: "Maintenance",
    subcategory: "7.5 Year Fee",
    amount: maintenanceCosts.year7_5,
    timing: "Year 7-8",
  });

  breakdown.push({
    category: "Maintenance",
    subcategory: "11.5 Year Fee",
    amount: maintenanceCosts.year11_5,
    timing: "Year 11-12",
  });

  // =====================
  // INTERNATIONAL COSTS
  // =====================
  let foreignFilingEstimates: PatentCostEstimate["foreignFilingEstimates"] | undefined;

  if (internationalStrategy && internationalStrategy.length > 0) {
    const countryBreakdown: { country: string; cost: number }[] = [];
    let totalIntl = INTERNATIONAL_COSTS.pctFiling.total;

    for (const country of internationalStrategy) {
      const countryKey = country.toUpperCase() as keyof typeof INTERNATIONAL_COSTS.nationalPhase;
      const costs = INTERNATIONAL_COSTS.nationalPhase[countryKey];

      if (costs) {
        const countryCost = costs.filing + costs.attorney + costs.translation;
        countryBreakdown.push({ country, cost: countryCost });
        totalIntl += countryCost;
      }
    }

    foreignFilingEstimates = {
      pctFiling: INTERNATIONAL_COSTS.pctFiling.total,
      nationalPhasePerCountry: Math.round(totalIntl / internationalStrategy.length),
      suggestedCountries: internationalStrategy,
      countryBreakdown,
      totalInternational: totalIntl,
    };

    breakdown.push({
      category: "International",
      subcategory: "PCT Filing",
      amount: INTERNATIONAL_COSTS.pctFiling.total,
      timing: "Year 1",
    });

    for (const country of countryBreakdown) {
      breakdown.push({
        category: "International",
        subcategory: `${country.country} National Phase`,
        amount: country.cost,
        timing: "Year 2-3",
      });
    }
  }

  // =====================
  // TOTAL CALCULATIONS
  // =====================
  const baseCost = filingCosts.total + prosecutionCosts.totalExpected + maintenanceCosts.total;
  const intlCost = foreignFilingEstimates?.totalInternational || 0;

  const totalLifetimeCost = {
    minimum: Math.round(
      filingCosts.total +
        attorneyFees.officeActionResponse.simple * 1 +
        issueFee +
        maintenanceCosts.total +
        intlCost * 0.8
    ),
    expected: Math.round(baseCost + intlCost),
    maximum: Math.round(
      filingCosts.total +
        attorneyFees.officeActionResponse.complex * 4 +
        prosecutionCosts.rceCost * 2 +
        prosecutionCosts.appealCost +
        issueFee +
        maintenanceCosts.total +
        intlCost * 1.2
    ),
  };

  // =====================
  // ASSUMPTIONS
  // =====================
  assumptions.push(`Entity status: ${entityStatus}`);
  assumptions.push(`Application complexity: ${complexity}`);
  assumptions.push(`Expected prosecution rounds: ${expectedOAs.toFixed(1)}`);
  assumptions.push(`RCE probability: ${(rceProb * 100).toFixed(0)}%`);
  if (artUnitPrediction) {
    assumptions.push(
      `Based on Art Unit ${artUnitPrediction.predictedArtUnit} statistics`
    );
    assumptions.push(
      `Historical allowance rate: ${artUnitPrediction.historicalStats.allowanceRate}%`
    );
  }
  assumptions.push("USPTO fees based on 2025 fee schedule");
  assumptions.push("Attorney fees are estimates and may vary");

  return {
    entityStatus,
    filingCosts,
    prosecutionCosts,
    maintenanceCosts,
    foreignFilingEstimates,
    totalLifetimeCost,
    breakdown,
    assumptions,
  };
}

/**
 * Get quick cost estimate for a given entity status
 */
export function getQuickEstimate(
  entityStatus: "micro" | "small" | "large"
): {
  provisionalTotal: string;
  nonProvisionalTotal: string;
  fullLifecycle: string;
} {
  const simpleEstimate = calculateLifetimeCost({
    entityStatus,
    claimCount: { independent: 3, total: 20 },
    industry: "software",
  });

  return {
    provisionalTotal: `$${simpleEstimate.filingCosts.provisional.toLocaleString()}`,
    nonProvisionalTotal: `$${simpleEstimate.filingCosts.nonProvisional.toLocaleString()}`,
    fullLifecycle: `$${simpleEstimate.totalLifetimeCost.expected.toLocaleString()}`,
  };
}

/**
 * Compare costs across entity statuses
 */
export function compareEntityStatuses(
  claimCount: { independent: number; total: number },
  industry: string
): {
  micro: PatentCostEstimate;
  small: PatentCostEstimate;
  large: PatentCostEstimate;
  savings: { microVsLarge: number; smallVsLarge: number };
} {
  const micro = calculateLifetimeCost({ entityStatus: "micro", claimCount, industry });
  const small = calculateLifetimeCost({ entityStatus: "small", claimCount, industry });
  const large = calculateLifetimeCost({ entityStatus: "large", claimCount, industry });

  return {
    micro,
    small,
    large,
    savings: {
      microVsLarge: large.totalLifetimeCost.expected - micro.totalLifetimeCost.expected,
      smallVsLarge: large.totalLifetimeCost.expected - small.totalLifetimeCost.expected,
    },
  };
}

/**
 * Get recommended international filing strategy based on industry
 */
export function getRecommendedCountries(
  industry: string
): string[] {
  const industryLower = industry.toLowerCase();

  if (industryLower.includes("software") || industryLower.includes("tech")) {
    return ["EP", "CN", "JP", "KR"];
  }
  if (industryLower.includes("pharma") || industryLower.includes("biotech")) {
    return ["EP", "CN", "JP", "CA", "AU"];
  }
  if (industryLower.includes("auto") || industryLower.includes("vehicle")) {
    return ["EP", "CN", "JP", "KR"];
  }
  if (industryLower.includes("consumer")) {
    return ["EP", "CN"];
  }

  // Default recommendation
  return ["EP", "CN", "JP"];
}

/**
 * Calculate design patent costs
 * Design patents: 15-year term, no maintenance fees, ornamental only
 */
export function calculateDesignPatentCost(
  entityStatus: "micro" | "small" | "large",
  complexity: "simple" | "moderate" | "complex" = "moderate"
): DesignPatentCost {
  const fees = DESIGN_PATENT_FEES;

  const filingCost = fees.filing[entityStatus];
  const searchFee = fees.search[entityStatus];
  const examinationFee = fees.examination[entityStatus];
  const issueFee = fees.issue[entityStatus];
  const attorneyFees = fees.attorneyDrafting[complexity];

  return {
    entityStatus,
    filingCost,
    searchFee,
    examinationFee,
    issueFee,
    attorneyFees,
    totalCost: filingCost + searchFee + examinationFee + issueFee + attorneyFees,
    termYears: 15,
    maintenanceFees: 0,
    advantages: [
      "Lower cost than utility patents ($2,000-$5,000 vs $15,000-$30,000)",
      "Faster examination (average 12-15 months)",
      "No maintenance fees required",
      "15-year term from grant date",
      "Strong protection for ornamental designs",
      "No claims to invalidate - scope is the drawings",
    ],
    disadvantages: [
      "Protects ornamental appearance only, not function",
      "Easy to design around with different aesthetics",
      "No protection for underlying technology",
      "Cannot claim functional advantages",
      "Limited to single article of manufacture",
    ],
  };
}

/**
 * Calculate provisional application timeline and deadlines
 */
export function getProvisionalTimeline(provisionalFilingDate: string): ProvisionalTimeline {
  const filingDate = new Date(provisionalFilingDate);
  const now = new Date();

  // 12-month conversion deadline
  const conversionDeadline = new Date(filingDate);
  conversionDeadline.setMonth(conversionDeadline.getMonth() + 12);

  // PCT filing deadline (also 12 months)
  const pctDeadline = new Date(filingDate);
  pctDeadline.setMonth(pctDeadline.getMonth() + 12);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.ceil((conversionDeadline.getTime() - now.getTime()) / msPerDay);
  const pctDaysRemaining = Math.ceil((pctDeadline.getTime() - now.getTime()) / msPerDay);

  // Determine urgency
  let urgency: 'critical' | 'high' | 'medium' | 'low';
  if (daysRemaining <= 0) {
    urgency = 'critical';
  } else if (daysRemaining <= 30) {
    urgency = 'critical';
  } else if (daysRemaining <= 60) {
    urgency = 'high';
  } else if (daysRemaining <= 120) {
    urgency = 'medium';
  } else {
    urgency = 'low';
  }

  // Generate recommended actions based on timeline
  const recommendedActions: string[] = [];

  if (daysRemaining <= 0) {
    recommendedActions.push('EXPIRED: Provisional has lapsed. Priority date lost unless converted before midnight on deadline day.');
    recommendedActions.push('Consider filing new provisional if within 1 year of public disclosure.');
  } else if (daysRemaining <= 30) {
    recommendedActions.push('URGENT: File nonprovisional application immediately');
    recommendedActions.push('Contact patent attorney for expedited filing');
    recommendedActions.push('Decide on international strategy (PCT or Paris direct filing)');
  } else if (daysRemaining <= 60) {
    recommendedActions.push('Finalize nonprovisional application claims and specification');
    recommendedActions.push('Complete prior art search and prepare IDS');
    recommendedActions.push('Determine international filing strategy');
    recommendedActions.push('Consider Track One if expedited examination needed');
  } else if (daysRemaining <= 120) {
    recommendedActions.push('Draft nonprovisional claims with focus on patentability');
    recommendedActions.push('Conduct comprehensive prior art search');
    recommendedActions.push('Evaluate international market opportunities');
    recommendedActions.push('Budget for filing fees and attorney costs');
  } else {
    recommendedActions.push('Continue developing specification with additional embodiments');
    recommendedActions.push('Document any improvements or variations');
    recommendedActions.push('Monitor competitor activity and prior art');
    recommendedActions.push('Plan filing budget and timeline');
  }

  return {
    provisionalFilingDate,
    conversionDeadline: conversionDeadline.toISOString().split('T')[0],
    daysRemaining,
    isExpired: daysRemaining <= 0,
    urgency,
    recommendedActions,
    pctDeadline: pctDeadline.toISOString().split('T')[0],
    pctDaysRemaining,
  };
}

/**
 * Compare utility vs design patent costs
 */
export function compareUtilityVsDesign(
  entityStatus: "micro" | "small" | "large",
  claimCount: { independent: number; total: number },
  industry: string
): {
  utility: PatentCostEstimate;
  design: DesignPatentCost;
  costDifference: number;
  recommendation: string;
} {
  const utility = calculateLifetimeCost({
    entityStatus,
    claimCount,
    industry,
  });

  const design = calculateDesignPatentCost(entityStatus, "moderate");

  const costDifference = utility.totalLifetimeCost.expected - design.totalCost;

  let recommendation: string;
  if (industry.toLowerCase().includes("software") || industry.toLowerCase().includes("ai")) {
    recommendation = "Utility patent recommended - software inventions require functional claims, not design protection.";
  } else if (industry.toLowerCase().includes("fashion") || industry.toLowerCase().includes("furniture") || industry.toLowerCase().includes("consumer")) {
    recommendation = "Consider both - design patent for ornamental appearance, utility for functional innovations.";
  } else {
    recommendation = "Utility patent recommended for most technical innovations. Design patents protect aesthetics only.";
  }

  return {
    utility,
    design,
    costDifference,
    recommendation,
  };
}

/**
 * Get Track One cost and benefit analysis
 */
export function getTrackOneCostBenefit(
  entityStatus: "micro" | "small" | "large"
): {
  fee: number;
  standardPendency: string;
  trackOnePendency: string;
  timeSaved: string;
  requirements: string[];
  recommendation: string;
} {
  return {
    fee: TRACK_ONE_FEES[entityStatus],
    standardPendency: "24-36 months",
    trackOnePendency: "6-12 months",
    timeSaved: "12-24 months",
    requirements: [
      "≤4 independent claims",
      "≤30 total claims",
      "Must file with nonprovisional application",
      "Cannot be a design patent",
      "Application must be complete at filing",
    ],
    recommendation: `Track One adds $${TRACK_ONE_FEES[entityStatus].toLocaleString()} but saves 12-24 months. ` +
      `Recommended when: investor requires issued patent, competitor launching soon, licensing deal pending, or technology has short lifecycle.`,
  };
}

export default {
  calculateLifetimeCost,
  getQuickEstimate,
  compareEntityStatuses,
  getRecommendedCountries,
  calculateDesignPatentCost,
  getProvisionalTimeline,
  compareUtilityVsDesign,
  getTrackOneCostBenefit,
  TRACK_ONE_FEES,
  DESIGN_PATENT_FEES,
};
