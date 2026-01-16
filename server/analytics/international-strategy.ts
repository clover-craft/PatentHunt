/**
 * International Filing Strategy Generator
 *
 * Provides guidance on PCT vs Paris Convention filing,
 * country selection, timelines, and cost estimates.
 *
 * Key Deadlines:
 * - Paris Convention: 12 months from priority date
 * - PCT Filing: 12 months from priority date
 * - PCT National Phase: 30/31 months from priority date
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface InternationalInput {
  industry: string;
  marketValue: string;
  priorityDate: string; // Date of provisional filing
  entityStatus: 'micro' | 'small' | 'large';
  targetMarkets?: string[]; // "US", "EU", "China", etc.
  portfolioStrategy?: 'defensive' | 'licensing' | 'enforcement' | 'exit';
  budget?: number;
}

export interface CountryRecommendation {
  country: string;
  code: string;
  marketRelevance: 'high' | 'medium' | 'low';
  estimatedCost: number;
  reason: string;
  considerations: string[];
}

export interface InternationalStrategy {
  recommendedPath: 'pct' | 'paris_direct' | 'none';
  reasoning: string;
  confidence: 'high' | 'medium' | 'low';

  timeline: {
    priorityDate: string;
    parisDeadline: string;
    pctFilingDeadline: string;
    pctNationalPhaseDeadline: string;
    daysRemaining: {
      paris: number;
      pctFiling: number;
      pctNationalPhase: number;
    };
  };

  recommendedCountries: CountryRecommendation[];

  costEstimate: {
    pctFilingCost: number;
    nationalPhaseCostTotal: number;
    maintenanceCost5Year: number;
    totalEstimate: number;
    breakdown: { item: string; cost: number }[];
  };

  alternatives: string[];
  warnings: string[];
}

// ============================================
// CONSTANTS
// ============================================

const PCT_COSTS = {
  internationalFiling: 1500,
  internationalSearch: 2100, // ISA/US
  transmittalFee: 280,
  preliminaryExam: 750, // Optional Chapter II
  attorneyFees: 3000,
};

const COUNTRY_COSTS: { [code: string]: { filing: number; attorney: number; translation: number; maintenance5yr: number } } = {
  EP: { filing: 2500, attorney: 5000, translation: 3000, maintenance5yr: 8000 },
  CN: { filing: 800, attorney: 3000, translation: 2000, maintenance5yr: 3000 },
  JP: { filing: 1200, attorney: 4000, translation: 3000, maintenance5yr: 5000 },
  KR: { filing: 700, attorney: 2500, translation: 1500, maintenance5yr: 2500 },
  IN: { filing: 400, attorney: 1500, translation: 500, maintenance5yr: 1500 },
  BR: { filing: 500, attorney: 2000, translation: 1000, maintenance5yr: 2000 },
  AU: { filing: 600, attorney: 2500, translation: 0, maintenance5yr: 3000 },
  CA: { filing: 500, attorney: 2500, translation: 0, maintenance5yr: 2500 },
  MX: { filing: 400, attorney: 1500, translation: 500, maintenance5yr: 1500 },
  IL: { filing: 500, attorney: 2000, translation: 500, maintenance5yr: 2000 },
  SG: { filing: 400, attorney: 2000, translation: 0, maintenance5yr: 2000 },
  TW: { filing: 400, attorney: 1500, translation: 1000, maintenance5yr: 1500 },
};

const INDUSTRY_COUNTRIES: { [industry: string]: string[] } = {
  'software': ['EP', 'CN', 'JP', 'KR', 'IN', 'CA'],
  'ai': ['EP', 'CN', 'JP', 'KR', 'CA', 'IL'],
  'artificial intelligence': ['EP', 'CN', 'JP', 'KR', 'CA', 'IL'],
  'biotech': ['EP', 'JP', 'CN', 'AU', 'CA', 'IN'],
  'pharmaceuticals': ['EP', 'JP', 'CN', 'IN', 'BR', 'CA'],
  'medical devices': ['EP', 'JP', 'CN', 'AU', 'CA', 'BR'],
  'automotive': ['EP', 'CN', 'JP', 'KR', 'IN', 'MX'],
  'electronics': ['EP', 'CN', 'JP', 'KR', 'TW', 'IN'],
  'semiconductors': ['EP', 'CN', 'JP', 'KR', 'TW', 'SG'],
  'telecommunications': ['EP', 'CN', 'JP', 'KR', 'IN', 'BR'],
  'fintech': ['EP', 'SG', 'JP', 'AU', 'CA', 'IL'],
  'e-commerce': ['EP', 'CN', 'JP', 'IN', 'AU', 'CA'],
  'clean energy': ['EP', 'CN', 'JP', 'IN', 'AU', 'BR'],
  'default': ['EP', 'CN', 'JP', 'KR', 'IN'],
};

const COUNTRY_NAMES: { [code: string]: string } = {
  EP: 'European Patent (EPO)',
  CN: 'China',
  JP: 'Japan',
  KR: 'South Korea',
  IN: 'India',
  BR: 'Brazil',
  AU: 'Australia',
  CA: 'Canada',
  MX: 'Mexico',
  IL: 'Israel',
  SG: 'Singapore',
  TW: 'Taiwan',
};

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Generate international filing strategy
 */
export function getInternationalStrategy(input: InternationalInput): InternationalStrategy {
  // Calculate timelines
  const timeline = calculateTimeline(input.priorityDate);

  // Determine recommended path
  const { path, reasoning, confidence } = determineFilingPath(input, timeline);

  // Get country recommendations
  const recommendedCountries = getCountryRecommendations(input);

  // Calculate costs
  const costEstimate = calculateCosts(recommendedCountries, input.entityStatus);

  // Generate warnings
  const warnings = generateWarnings(timeline, input);

  // Generate alternatives
  const alternatives = generateAlternatives(path, input);

  return {
    recommendedPath: path,
    reasoning,
    confidence,
    timeline,
    recommendedCountries,
    costEstimate,
    alternatives,
    warnings,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function calculateTimeline(priorityDateStr: string): InternationalStrategy['timeline'] {
  const priorityDate = new Date(priorityDateStr);
  const now = new Date();

  // Paris Convention: 12 months
  const parisDeadline = new Date(priorityDate);
  parisDeadline.setMonth(parisDeadline.getMonth() + 12);

  // PCT Filing: 12 months (same as Paris for filing)
  const pctFilingDeadline = new Date(priorityDate);
  pctFilingDeadline.setMonth(pctFilingDeadline.getMonth() + 12);

  // PCT National Phase: 30 months (31 for some countries)
  const pctNationalPhaseDeadline = new Date(priorityDate);
  pctNationalPhaseDeadline.setMonth(pctNationalPhaseDeadline.getMonth() + 30);

  const daysDiff = (deadline: Date) => Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return {
    priorityDate: priorityDateStr,
    parisDeadline: parisDeadline.toISOString().split('T')[0],
    pctFilingDeadline: pctFilingDeadline.toISOString().split('T')[0],
    pctNationalPhaseDeadline: pctNationalPhaseDeadline.toISOString().split('T')[0],
    daysRemaining: {
      paris: daysDiff(parisDeadline),
      pctFiling: daysDiff(pctFilingDeadline),
      pctNationalPhase: daysDiff(pctNationalPhaseDeadline),
    },
  };
}

function determineFilingPath(
  input: InternationalInput,
  timeline: InternationalStrategy['timeline']
): { path: 'pct' | 'paris_direct' | 'none'; reasoning: string; confidence: 'high' | 'medium' | 'low' } {
  const marketValue = parseMarketValue(input.marketValue);
  const countryCount = input.targetMarkets?.length || 5;

  // If very limited budget or low market value, may not be worth it
  if (input.budget && input.budget < 10000) {
    return {
      path: 'none',
      reasoning: 'Limited budget suggests focusing on US patent only. International filing costs typically exceed $15,000-$50,000+ for meaningful coverage.',
      confidence: 'high',
    };
  }

  if (marketValue < 1000000) {
    return {
      path: 'none',
      reasoning: `Market value ($${(marketValue / 1000).toFixed(0)}K) may not justify international filing costs. Consider focusing on US patent and revisiting international strategy if product gains traction.`,
      confidence: 'medium',
    };
  }

  // If very few countries (1-2) and Paris deadline not passed
  if (countryCount <= 2 && timeline.daysRemaining.paris > 30) {
    return {
      path: 'paris_direct',
      reasoning: `For ${countryCount} countries, direct Paris Convention filing is more cost-effective than PCT. PCT adds ~$6,000-$8,000 in fees but provides no benefit for limited country coverage.`,
      confidence: 'high',
    };
  }

  // If multiple countries or need more time
  if (countryCount >= 3 || timeline.daysRemaining.paris < 60) {
    return {
      path: 'pct',
      reasoning: `PCT recommended for ${countryCount}+ countries. Benefits: (1) Single filing covers 150+ countries, (2) Additional 18 months to decide country selection, (3) International search report helps assess patentability, (4) Cost-effective for 3+ countries.`,
      confidence: 'high',
    };
  }

  // Default to PCT for flexibility
  return {
    path: 'pct',
    reasoning: 'PCT provides maximum flexibility and time to evaluate international markets before committing to national phase costs.',
    confidence: 'medium',
  };
}

function getCountryRecommendations(input: InternationalInput): CountryRecommendation[] {
  const recommendations: CountryRecommendation[] = [];

  // Get industry-specific countries
  const industryLower = input.industry.toLowerCase();
  let targetCodes = INDUSTRY_COUNTRIES.default;

  for (const [key, countries] of Object.entries(INDUSTRY_COUNTRIES)) {
    if (industryLower.includes(key)) {
      targetCodes = countries;
      break;
    }
  }

  // If user specified targets, use those
  if (input.targetMarkets && input.targetMarkets.length > 0) {
    targetCodes = input.targetMarkets;
  }

  // Build recommendations
  for (const code of targetCodes.slice(0, 8)) {
    const costs = COUNTRY_COSTS[code];
    if (!costs) continue;

    const totalCost = costs.filing + costs.attorney + costs.translation;
    const relevance = targetCodes.indexOf(code) < 3 ? 'high' : targetCodes.indexOf(code) < 5 ? 'medium' : 'low';

    recommendations.push({
      country: COUNTRY_NAMES[code] || code,
      code,
      marketRelevance: relevance,
      estimatedCost: totalCost,
      reason: getCountryReason(code, input.industry),
      considerations: getCountryConsiderations(code),
    });
  }

  // Sort by relevance
  recommendations.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.marketRelevance] - order[b.marketRelevance];
  });

  return recommendations;
}

function getCountryReason(code: string, industry: string): string {
  const reasons: { [key: string]: string } = {
    EP: 'Single filing covers 38 European countries. Strong IP enforcement. Essential for European market access.',
    CN: 'World\'s largest manufacturing hub. Crucial for supply chain protection. Growing IP enforcement.',
    JP: 'Strong IP protection. Important for electronics, automotive, and pharmaceuticals.',
    KR: 'Major tech hub. Strong semiconductor and electronics markets. Fast examination.',
    IN: 'Large emerging market. Growing tech sector. Cost-effective filing.',
    BR: 'Largest Latin American market. Important for pharma and automotive.',
    AU: 'English-language jurisdiction. Strong IP enforcement. Gateway to Asia-Pacific.',
    CA: 'English-language. Strong IP courts. Close ties to US market.',
    IL: 'Innovation hub. Strong tech sector. Important for AI and cybersecurity.',
    SG: 'Asian IP hub. English-language. Fast and efficient examination.',
    TW: 'Major electronics manufacturing. Important for semiconductor IP.',
    MX: 'Manufacturing hub. USMCA trade agreement benefits.',
  };
  return reasons[code] || 'Strategic market for industry coverage.';
}

function getCountryConsiderations(code: string): string[] {
  const considerations: { [key: string]: string[] } = {
    EP: ['Validation required in each desired country', 'Translation costs can be significant', 'Annual maintenance fees per country'],
    CN: ['Strict local working requirements', 'Consider utility model for faster protection', 'Local counsel essential'],
    JP: ['Request examination within 3 years', 'Japanese translation required', 'Accelerated examination available'],
    KR: ['Request examination within 3 years', 'Korean translation required', 'Fast-track examination options'],
    IN: ['Pre-grant opposition possible', 'Local working statement required', 'Section 3(k) software patentability limits'],
    BR: ['Lengthy examination times (5+ years)', 'Portuguese translation required', 'Consider utility model'],
    AU: ['Innovation patent option for faster protection', 'English-language filing', 'Strong patent term extension for pharma'],
    CA: ['No working requirement', 'Patent term adjustment available', 'English or French filing'],
  };
  return considerations[code] || ['Local counsel recommended', 'Monitor examination deadlines'];
}

function calculateCosts(
  countries: CountryRecommendation[],
  entityStatus: 'micro' | 'small' | 'large'
): InternationalStrategy['costEstimate'] {
  // PCT filing costs
  const pctFiling = PCT_COSTS.internationalFiling + PCT_COSTS.internationalSearch + PCT_COSTS.transmittalFee + PCT_COSTS.attorneyFees;

  // National phase costs
  let nationalPhaseTotal = 0;
  let maintenanceTotal = 0;
  const breakdown: { item: string; cost: number }[] = [];

  breakdown.push({ item: 'PCT Filing (with ISR)', cost: pctFiling });

  for (const country of countries) {
    const costs = COUNTRY_COSTS[country.code];
    if (!costs) continue;

    const npCost = costs.filing + costs.attorney + costs.translation;
    nationalPhaseTotal += npCost;
    maintenanceTotal += costs.maintenance5yr;

    breakdown.push({ item: `${country.country} National Phase`, cost: npCost });
  }

  breakdown.push({ item: '5-Year Maintenance (all countries)', cost: maintenanceTotal });

  return {
    pctFilingCost: pctFiling,
    nationalPhaseCostTotal: nationalPhaseTotal,
    maintenanceCost5Year: maintenanceTotal,
    totalEstimate: pctFiling + nationalPhaseTotal + maintenanceTotal,
    breakdown,
  };
}

function generateWarnings(timeline: InternationalStrategy['timeline'], input: InternationalInput): string[] {
  const warnings: string[] = [];

  if (timeline.daysRemaining.paris < 0) {
    warnings.push('CRITICAL: Paris Convention deadline has passed. Direct national filings no longer possible.');
  } else if (timeline.daysRemaining.paris < 30) {
    warnings.push(`URGENT: Only ${timeline.daysRemaining.paris} days until Paris Convention deadline. Act immediately.`);
  } else if (timeline.daysRemaining.paris < 60) {
    warnings.push(`WARNING: ${timeline.daysRemaining.paris} days until Paris Convention deadline. Begin preparations.`);
  }

  if (timeline.daysRemaining.pctNationalPhase < 0) {
    warnings.push('CRITICAL: PCT national phase deadline has passed. No further filings possible under PCT.');
  }

  return warnings;
}

function generateAlternatives(path: 'pct' | 'paris_direct' | 'none', input: InternationalInput): string[] {
  const alternatives: string[] = [];

  if (path === 'pct') {
    alternatives.push('Direct Paris Convention filing to specific high-priority countries (if <3 countries needed)');
    alternatives.push('Provisional + Continuation strategy for additional US patent term');
  }

  if (path === 'paris_direct') {
    alternatives.push('PCT filing for additional time to evaluate markets');
    alternatives.push('File in top 1-2 countries now, use PCT for remaining');
  }

  if (path === 'none') {
    alternatives.push('License US patent to international partners with territory-specific rights');
    alternatives.push('Revisit international filing if product gains significant traction');
    alternatives.push('Consider design registrations in key markets (lower cost, limited protection)');
  }

  alternatives.push('Patent Prosecution Highway (PPH) for accelerated examination in partner countries');

  return alternatives;
}

function parseMarketValue(marketValue: string): number {
  const clean = marketValue.replace(/[^0-9.KMB]/gi, '');
  const match = clean.match(/([\d.]+)([KMB])?/i);
  if (!match) return 5000000;

  let num = parseFloat(match[1]);
  const suffix = (match[2] || '').toUpperCase();

  if (suffix === 'K') num *= 1000;
  else if (suffix === 'M') num *= 1000000;
  else if (suffix === 'B') num *= 1000000000;
  else if (num < 1000) num *= 1000000;

  return num;
}

// ============================================
// EXPORTS
// ============================================

export default {
  getInternationalStrategy,
  PCT_COSTS,
  COUNTRY_COSTS,
  INDUSTRY_COUNTRIES,
};
