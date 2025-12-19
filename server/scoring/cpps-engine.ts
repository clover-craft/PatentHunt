/**
 * Comprehensive Patent Potential Score (CPPS) Engine
 *
 * Research-backed 0-100 scoring framework for patent evaluation
 *
 * Master Formula:
 * CPPS = [(w_N × N) + (w_L × L) + (w_M × M) + (w_F × F)] × (1 - R_load) × TRL_multiplier
 *
 * Where:
 * - N = Novelty Score (0-100) with U-curve penalty
 * - L = Legal/Grant Probability (0-100) with Track One bonus
 * - M = Market Score (0-100) with competitive density
 * - F = Financial Efficiency (0-100) with 2025 USPTO fees
 * - R_load = Regulatory friction (0.0-0.5)
 * - TRL_multiplier = 0.2 (TRL 1-2) to 1.0 (TRL 7-9)
 */

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface CPPSInput {
  // Raw scores from AI generation
  rawNovelty: number;           // 0-100 from AI assessment
  priorArtSimilarity: number;   // 0-100 how similar to existing patents

  // Legal factors
  industry: string;
  trackOneFiling: boolean;

  // Market factors
  tamTier: 'under100m' | '100m-1b' | '1b-10b' | 'over10b';
  competitiveDensity: 'crowded' | 'moderate' | 'whitespace';
  trlLevel: number;             // 1-9

  // Financial factors
  entityStatus: 'micro' | 'small' | 'large';
  estimatedRdCost: number;      // in dollars
  royaltyRate?: number;         // default 0.03 (3%)
  successProbability?: number;  // 0-1, default based on industry

  // Regulatory factors
  regulatoryPathway: 'none' | 'fcc' | 'epa' | 'fda-510k' | 'fda-denovo' | 'fda-pma' | 'itar';
}

export interface CPPSResult {
  // Composite score
  cppsScore: number;            // 0-100

  // Sub-scores
  noveltyScore: number;         // 0-100
  legalScore: number;           // 0-100
  marketScore: number;          // 0-100
  financialScore: number;       // 0-100

  // Multipliers applied
  regulatoryLoad: number;       // 0-0.5
  trlMultiplier: number;        // 0.2-1.0

  // Recommendation
  recommendation: 'FILE_IMMEDIATELY' | 'RECOMMENDED' | 'REVISE_FIRST' | 'NOT_RECOMMENDED' | 'ABANDON';
  recommendationColor: 'green' | 'blue' | 'yellow' | 'orange' | 'red';

  // Weights used
  industryWeights: IndustryWeights;

  // Metadata
  scoringVersion: string;
  scoredAt: string;
}

export interface IndustryWeights {
  novelty: number;
  legal: number;
  market: number;
  financial: number;
  regulatoryLoadBase: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const SCORING_VERSION = 'CPPS-v1.0';

// Default weights
const DEFAULT_WEIGHTS: IndustryWeights = {
  novelty: 0.30,
  legal: 0.25,
  market: 0.25,
  financial: 0.20,
  regulatoryLoadBase: 0.10,
};

// Industry-specific weight overrides
const INDUSTRY_WEIGHTS: Record<string, IndustryWeights> = {
  'software': { novelty: 0.25, legal: 0.20, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'ai': { novelty: 0.25, legal: 0.20, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'artificial intelligence': { novelty: 0.25, legal: 0.20, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'machine learning': { novelty: 0.25, legal: 0.20, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'biotech': { novelty: 0.30, legal: 0.25, market: 0.20, financial: 0.15, regulatoryLoadBase: 0.35 },
  'biotechnology': { novelty: 0.30, legal: 0.25, market: 0.20, financial: 0.15, regulatoryLoadBase: 0.35 },
  'pharma': { novelty: 0.30, legal: 0.25, market: 0.20, financial: 0.15, regulatoryLoadBase: 0.35 },
  'pharmaceuticals': { novelty: 0.30, legal: 0.25, market: 0.20, financial: 0.15, regulatoryLoadBase: 0.35 },
  'medical devices': { novelty: 0.25, legal: 0.25, market: 0.25, financial: 0.15, regulatoryLoadBase: 0.25 },
  'healthcare': { novelty: 0.25, legal: 0.25, market: 0.25, financial: 0.15, regulatoryLoadBase: 0.25 },
  'hardware': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.20, regulatoryLoadBase: 0.10 },
  'electronics': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.20, regulatoryLoadBase: 0.10 },
  'semiconductors': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.20, regulatoryLoadBase: 0.10 },
  'clean energy': { novelty: 0.25, legal: 0.25, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'sustainability': { novelty: 0.25, legal: 0.25, market: 0.30, financial: 0.15, regulatoryLoadBase: 0.15 },
  'materials': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.15, regulatoryLoadBase: 0.20 },
  'chemical': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.15, regulatoryLoadBase: 0.20 },
  'materials science': { novelty: 0.30, legal: 0.25, market: 0.25, financial: 0.15, regulatoryLoadBase: 0.20 },
};

// Technology class grant rate baselines (from USPTO data)
const TECH_CLASS_GRANT_RATES: Record<string, number> = {
  'computer': 77,       // TC 2100 Computer Architecture
  'software': 72,       // TC 2100 approximate
  'ai': 70,             // High Alice rejection risk
  'networking': 70,     // TC 2400
  'communications': 72, // TC 2600
  'semiconductors': 85, // TC 2800
  'electronics': 78,    // TC 2800 approximate
  'transportation': 72, // TC 3600
  'ecommerce': 72,      // TC 3600
  'biotech': 65,        // TC 1600
  'pharma': 65,         // TC 1600
  'mechanical': 78,     // TC 3700
  'default': 66,
};

// Regulatory load by pathway
const REGULATORY_LOADS: Record<string, number> = {
  'none': 0.05,
  'fcc': 0.10,
  'epa': 0.15,
  'fda-510k': 0.20,
  'fda-denovo': 0.30,
  'fda-pma': 0.45,
  'itar': 0.50,
};

// TRL multipliers
const TRL_MULTIPLIERS: Record<number, number> = {
  1: 0.2, 2: 0.2,
  3: 0.5, 4: 0.5,
  5: 0.75, 6: 0.75,
  7: 1.0, 8: 1.0, 9: 1.0,
};

// TAM tier scoring
const TAM_SCORES: Record<string, number> = {
  'under100m': 20,
  '100m-1b': 50,
  '1b-10b': 75,
  'over10b': 95,
};

// 2025 USPTO Fee Schedule
export const USPTO_FEES_2025 = {
  provisional: { large: 350, small: 175, micro: 87.50 },
  nonProvisional: { large: 1820, small: 728, micro: 364 },
  search: { large: 700, small: 280, micro: 140 },
  examination: { large: 800, small: 320, micro: 160 },
  claimIndependentExcess: 600,  // per claim over 3
  claimTotalExcess: 200,        // per claim over 20
  rceFirst: 1460,
  rceSubsequent: 2860,          // 43% increase from 2024
  continuation9yr: 4000,        // NEW penalty for long prosecution
  maintenanceTotal: { large: 7000, small: 2800, micro: 1400 },
};

// ============================================================================
// SUB-SCORE CALCULATORS
// ============================================================================

/**
 * 2A. Novelty Score with U-Curve Penalty
 * Sweet spot is 40-80, penalize extremes
 */
export function calculateNoveltyScore(rawNovelty: number): number {
  // Clamp to 0-100
  const clamped = Math.max(0, Math.min(100, rawNovelty));

  // Apply U-curve penalty
  if (clamped > 95) {
    // Too speculative / "flying car" territory
    return clamped * 0.7;
  }
  if (clamped < 20) {
    // Too similar to prior art
    return clamped * 0.5;
  }
  if (clamped >= 80 && clamped <= 95) {
    // Slight penalty for high novelty (harder to defend)
    return clamped * 0.9;
  }
  // Sweet spot 20-80
  return clamped;
}

/**
 * 2B. Legal/Grant Probability with Track One Bonus
 */
export function calculateLegalScore(
  industry: string,
  trackOneFiling: boolean
): number {
  // Get base grant rate for industry
  const industryLower = industry.toLowerCase();
  let baseRate = TECH_CLASS_GRANT_RATES.default;

  for (const [key, rate] of Object.entries(TECH_CLASS_GRANT_RATES)) {
    if (industryLower.includes(key)) {
      baseRate = rate;
      break;
    }
  }

  let score = baseRate;

  // Track One bonus: +15 points
  if (trackOneFiling) {
    score += 15;
  }

  // 101 penalty for software/AI (high Alice rejection risk)
  if (industryLower.includes('software') ||
      industryLower.includes('ai') ||
      industryLower.includes('artificial intelligence') ||
      industryLower.includes('machine learning')) {
    score -= 10;
  }

  // Clamp to 0-100
  return Math.max(0, Math.min(100, score));
}

/**
 * 2C. Market Score
 */
export function calculateMarketScore(
  tamTier: string,
  trlLevel: number,
  competitiveDensity: string
): number {
  // Base TAM score
  let score = TAM_SCORES[tamTier] || 50;

  // TRL multiplier
  const trlMult = TRL_MULTIPLIERS[trlLevel] || 0.5;
  score = score * trlMult;

  // Competitive density adjustment
  switch (competitiveDensity) {
    case 'crowded':
      score -= 15;
      break;
    case 'whitespace':
      score += 10;
      break;
    // 'moderate' = no adjustment
  }

  // Clamp to 0-100
  return Math.max(0, Math.min(100, score));
}

/**
 * 2D. Financial Efficiency Score
 * Calculate ROI: (TAM × royaltyRate × successProbability) / (rdCost + prosecutionCost)
 */
export function calculateFinancialScore(
  tamTier: string,
  entityStatus: 'micro' | 'small' | 'large',
  estimatedRdCost: number,
  royaltyRate: number = 0.03,
  successProbability: number = 0.5
): number {
  // Estimate TAM in dollars
  const tamEstimates: Record<string, number> = {
    'under100m': 50_000_000,
    '100m-1b': 500_000_000,
    '1b-10b': 5_000_000_000,
    'over10b': 20_000_000_000,
  };
  const tam = tamEstimates[tamTier] || 500_000_000;

  // Calculate prosecution cost based on entity status
  const fees = USPTO_FEES_2025;
  const prosecutionCost =
    fees.provisional[entityStatus] +
    fees.nonProvisional[entityStatus] +
    fees.search[entityStatus] +
    fees.examination[entityStatus] +
    fees.maintenanceTotal[entityStatus];

  // Total cost
  const totalCost = estimatedRdCost + prosecutionCost;

  // Potential revenue (conservative estimate: 1% market capture)
  const potentialRevenue = tam * 0.01 * royaltyRate * successProbability;

  // ROI calculation
  const roi = potentialRevenue / totalCost;

  // Normalize to 0-100 scale
  // ROI of 1 = 50, ROI of 5 = 75, ROI of 10+ = 90+
  let score: number;
  if (roi < 0.5) {
    score = roi * 40; // 0-20
  } else if (roi < 1) {
    score = 20 + (roi - 0.5) * 60; // 20-50
  } else if (roi < 5) {
    score = 50 + (roi - 1) * 6.25; // 50-75
  } else if (roi < 10) {
    score = 75 + (roi - 5) * 3; // 75-90
  } else {
    score = 90 + Math.min(10, (roi - 10) * 0.5); // 90-100
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * 2E. Regulatory Load (R_load)
 */
export function calculateRegulatoryLoad(
  regulatoryPathway: string,
  industryWeights: IndustryWeights
): number {
  const pathwayLoad = REGULATORY_LOADS[regulatoryPathway] || 0.05;
  const baseLoad = industryWeights.regulatoryLoadBase;

  // Use the higher of pathway-specific or industry baseline
  return Math.max(pathwayLoad, baseLoad);
}

/**
 * Get TRL multiplier
 */
export function getTrlMultiplier(trlLevel: number): number {
  return TRL_MULTIPLIERS[trlLevel] || 0.5;
}

// ============================================================================
// MAIN CPPS CALCULATOR
// ============================================================================

/**
 * Calculate Comprehensive Patent Potential Score (CPPS)
 */
export function calculateCPPS(input: CPPSInput): CPPSResult {
  // Get industry-specific weights
  const industryLower = input.industry.toLowerCase();
  let weights = { ...DEFAULT_WEIGHTS };

  for (const [key, industryWeights] of Object.entries(INDUSTRY_WEIGHTS)) {
    if (industryLower.includes(key)) {
      weights = { ...industryWeights };
      break;
    }
  }

  // Calculate sub-scores
  const noveltyScore = calculateNoveltyScore(input.rawNovelty);
  const legalScore = calculateLegalScore(input.industry, input.trackOneFiling);
  const marketScore = calculateMarketScore(
    input.tamTier,
    input.trlLevel,
    input.competitiveDensity
  );
  const financialScore = calculateFinancialScore(
    input.tamTier,
    input.entityStatus,
    input.estimatedRdCost,
    input.royaltyRate,
    input.successProbability
  );

  // Calculate multipliers
  const regulatoryLoad = calculateRegulatoryLoad(input.regulatoryPathway, weights);
  const trlMultiplier = getTrlMultiplier(input.trlLevel);

  // Apply master formula
  const weightedScore =
    (weights.novelty * noveltyScore) +
    (weights.legal * legalScore) +
    (weights.market * marketScore) +
    (weights.financial * financialScore);

  const cppsScore = weightedScore * (1 - regulatoryLoad) * trlMultiplier;

  // Round to 1 decimal place
  const finalScore = Math.round(cppsScore * 10) / 10;

  // Determine recommendation
  const { recommendation, recommendationColor } = getRecommendation(finalScore);

  return {
    cppsScore: finalScore,
    noveltyScore: Math.round(noveltyScore * 10) / 10,
    legalScore: Math.round(legalScore * 10) / 10,
    marketScore: Math.round(marketScore * 10) / 10,
    financialScore: Math.round(financialScore * 10) / 10,
    regulatoryLoad,
    trlMultiplier,
    recommendation,
    recommendationColor,
    industryWeights: weights,
    scoringVersion: SCORING_VERSION,
    scoredAt: new Date().toISOString(),
  };
}

// ============================================================================
// DECISION THRESHOLDS
// ============================================================================

export function getRecommendation(cppsScore: number): {
  recommendation: CPPSResult['recommendation'];
  recommendationColor: CPPSResult['recommendationColor'];
} {
  if (cppsScore >= 80) {
    return { recommendation: 'FILE_IMMEDIATELY', recommendationColor: 'green' };
  }
  if (cppsScore >= 60) {
    return { recommendation: 'RECOMMENDED', recommendationColor: 'blue' };
  }
  if (cppsScore >= 40) {
    return { recommendation: 'REVISE_FIRST', recommendationColor: 'yellow' };
  }
  if (cppsScore >= 20) {
    return { recommendation: 'NOT_RECOMMENDED', recommendationColor: 'orange' };
  }
  return { recommendation: 'ABANDON', recommendationColor: 'red' };
}

// ============================================================================
// RETROFIT HELPERS
// ============================================================================

/**
 * Convert legacy scores to CPPS input
 * Used for retrofitting existing patent ideas
 */
export function legacyScoresToCPPSInput(
  legacyScores: {
    novelty: number;        // 0-10 scale
    defensibility: number;  // 0-10 scale
    marketValue: string;    // "$5M" format
  },
  industry: string,
  options?: {
    entityStatus?: 'micro' | 'small' | 'large';
    trlLevel?: number;
    trackOneFiling?: boolean;
    regulatoryPathway?: string;
    competitiveDensity?: string;
  }
): CPPSInput {
  // Convert novelty from 0-10 to 0-100
  const rawNovelty = legacyScores.novelty * 10;

  // Parse market value to determine TAM tier
  const marketValueStr = legacyScores.marketValue.replace(/[^0-9.]/g, '');
  const marketValueNum = parseFloat(marketValueStr) || 5;
  let tamTier: CPPSInput['tamTier'] = '100m-1b';

  if (marketValueNum < 1) {
    tamTier = 'under100m';
  } else if (marketValueNum < 100) {
    tamTier = '100m-1b';
  } else if (marketValueNum < 1000) {
    tamTier = '1b-10b';
  } else {
    tamTier = 'over10b';
  }

  // Infer TRL from defensibility (higher defensibility = more developed)
  const trlLevel = options?.trlLevel || Math.min(9, Math.max(1, Math.round(legacyScores.defensibility * 0.9)));

  // Infer regulatory pathway from industry
  let regulatoryPathway: CPPSInput['regulatoryPathway'] = 'none';
  const industryLower = industry.toLowerCase();
  if (industryLower.includes('medical') || industryLower.includes('healthcare')) {
    regulatoryPathway = 'fda-510k';
  } else if (industryLower.includes('biotech') || industryLower.includes('pharma')) {
    regulatoryPathway = 'fda-pma';
  } else if (industryLower.includes('communications') || industryLower.includes('wireless')) {
    regulatoryPathway = 'fcc';
  } else if (industryLower.includes('defense') || industryLower.includes('aerospace')) {
    regulatoryPathway = 'itar';
  }

  return {
    rawNovelty,
    priorArtSimilarity: 100 - rawNovelty, // Inverse of novelty
    industry,
    trackOneFiling: options?.trackOneFiling || false,
    tamTier,
    competitiveDensity: options?.competitiveDensity as CPPSInput['competitiveDensity'] || 'moderate',
    trlLevel,
    entityStatus: options?.entityStatus || 'small',
    estimatedRdCost: 50000, // Default R&D cost assumption
    regulatoryPathway: (options?.regulatoryPathway as CPPSInput['regulatoryPathway']) || regulatoryPathway,
  };
}

/**
 * Quick CPPS calculation for existing patent with minimal data
 */
export function calculateQuickCPPS(
  legacyScores: {
    novelty: number;
    defensibility: number;
    marketValue: string;
  },
  industry: string
): CPPSResult {
  const input = legacyScoresToCPPSInput(legacyScores, industry);
  return calculateCPPS(input);
}
