/**
 * Track One (Prioritized Examination) Advisor
 *
 * Helps users decide whether to file for USPTO Track One
 * prioritized examination based on:
 * - Competitive urgency
 * - Market timing
 * - Cost/benefit analysis
 * - Technology lifecycle
 *
 * Track One Details:
 * - Extra fee: $1,000 (micro) / $2,000 (small) / $4,000 (large)
 * - Average pendency: 6-12 months vs 24-36 months standard
 * - Requirements: ≤4 independent claims, ≤30 total claims
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface TrackOneInput {
  // Patent characteristics
  industry: string;
  independentClaimsCount: number;
  totalClaimsCount: number;
  entityStatus: 'micro' | 'small' | 'large';

  // Market factors
  competitorLaunchTimeline?: string; // "3 months", "6 months", "1 year", "unknown"
  investorRequiresPatent?: boolean;
  licensingOpportunityPending?: boolean;
  technologyLifecycle?: 'short' | 'medium' | 'long'; // <3 years, 3-7 years, >7 years

  // Strategic factors
  marketValue?: string; // "$5M", "$50M", etc.
  portfolioStrategy?: 'defensive' | 'licensing' | 'enforcement' | 'exit';
}

export interface TrackOneRecommendation {
  recommended: boolean;
  score: number; // 0-100 (higher = more strongly recommended)
  confidence: 'high' | 'medium' | 'low';

  costAnalysis: {
    trackOneFee: number;
    standardTimeline: string;
    trackOneTimeline: string;
    timelineSavings: string;
    breakEvenScenario: string;
  };

  factors: {
    factor: string;
    impact: 'positive' | 'negative' | 'neutral';
    weight: number;
    reasoning: string;
  }[];

  requirements: {
    met: string[];
    notMet: string[];
    warnings: string[];
  };

  alternatives: string[];
  recommendation: string;
}

// ============================================
// CONSTANTS
// ============================================

const TRACK_ONE_FEES = {
  micro: 1000,
  small: 2000,
  large: 4000,
};

const TRACK_ONE_REQUIREMENTS = {
  maxIndependentClaims: 4,
  maxTotalClaims: 30,
};

// Industry-specific urgency factors
const INDUSTRY_URGENCY: { [key: string]: number } = {
  'software': 8,
  'ai': 9,
  'artificial intelligence': 9,
  'mobile': 8,
  'fintech': 7,
  'cryptocurrency': 9,
  'blockchain': 8,
  'social media': 8,
  'e-commerce': 7,
  'biotech': 5,
  'pharmaceuticals': 4,
  'medical devices': 5,
  'automotive': 6,
  'aerospace': 4,
  'manufacturing': 5,
  'energy': 5,
  'default': 6,
};

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Evaluate whether Track One prioritized examination is recommended
 */
export function evaluateTrackOne(input: TrackOneInput): TrackOneRecommendation {
  const factors: TrackOneRecommendation['factors'] = [];
  let totalScore = 0;
  let totalWeight = 0;

  // Check requirements first
  const requirements = checkRequirements(input);

  // Factor 1: Claim count compliance (required)
  if (requirements.notMet.length > 0) {
    factors.push({
      factor: 'Claim Requirements',
      impact: 'negative',
      weight: 100,
      reasoning: `Track One requires ≤${TRACK_ONE_REQUIREMENTS.maxIndependentClaims} independent claims and ≤${TRACK_ONE_REQUIREMENTS.maxTotalClaims} total claims. Current: ${input.independentClaimsCount} independent, ${input.totalClaimsCount} total.`,
    });

    return buildNegativeRecommendation(input, factors, requirements);
  }

  factors.push({
    factor: 'Claim Requirements',
    impact: 'positive',
    weight: 10,
    reasoning: 'Claim counts within Track One limits.',
  });
  totalScore += 10 * 10;
  totalWeight += 10;

  // Factor 2: Industry urgency
  const industryLower = input.industry.toLowerCase();
  let industryUrgency = INDUSTRY_URGENCY.default;
  for (const [key, value] of Object.entries(INDUSTRY_URGENCY)) {
    if (industryLower.includes(key)) {
      industryUrgency = value;
      break;
    }
  }

  const industryImpact = industryUrgency >= 7 ? 'positive' : industryUrgency <= 4 ? 'negative' : 'neutral';
  factors.push({
    factor: 'Industry Speed Requirements',
    impact: industryImpact,
    weight: 20,
    reasoning: `${input.industry} has ${industryUrgency >= 7 ? 'fast-moving' : industryUrgency <= 4 ? 'slower' : 'moderate'} innovation cycles. Track One value: ${industryUrgency}/10.`,
  });
  totalScore += industryUrgency * 20;
  totalWeight += 20;

  // Factor 3: Competitor timeline
  if (input.competitorLaunchTimeline) {
    const timeline = input.competitorLaunchTimeline.toLowerCase();
    let urgencyScore = 5;
    let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

    if (timeline.includes('3 month') || timeline.includes('imminent') || timeline.includes('soon')) {
      urgencyScore = 10;
      impact = 'positive';
    } else if (timeline.includes('6 month')) {
      urgencyScore = 8;
      impact = 'positive';
    } else if (timeline.includes('1 year') || timeline.includes('12 month')) {
      urgencyScore = 6;
      impact = 'neutral';
    } else if (timeline.includes('unknown') || timeline.includes('none')) {
      urgencyScore = 3;
      impact = 'negative';
    }

    factors.push({
      factor: 'Competitive Urgency',
      impact,
      weight: 25,
      reasoning: `Competitor launch timeline: ${input.competitorLaunchTimeline}. ${urgencyScore >= 8 ? 'High urgency - Track One critical for establishing priority.' : urgencyScore <= 4 ? 'Low urgency - standard examination may suffice.' : 'Moderate urgency.'}`,
    });
    totalScore += urgencyScore * 25;
    totalWeight += 25;
  }

  // Factor 4: Investor requirements
  if (input.investorRequiresPatent) {
    factors.push({
      factor: 'Investor Requirements',
      impact: 'positive',
      weight: 20,
      reasoning: 'Investor due diligence requires issued patent. Track One can accelerate funding timeline.',
    });
    totalScore += 9 * 20;
    totalWeight += 20;
  }

  // Factor 5: Licensing opportunity
  if (input.licensingOpportunityPending) {
    factors.push({
      factor: 'Licensing Opportunity',
      impact: 'positive',
      weight: 20,
      reasoning: 'Pending licensing deal benefits from issued patent. Track One can accelerate revenue.',
    });
    totalScore += 9 * 20;
    totalWeight += 20;
  }

  // Factor 6: Technology lifecycle
  if (input.technologyLifecycle) {
    let lifecycleScore = 5;
    let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

    if (input.technologyLifecycle === 'short') {
      lifecycleScore = 10;
      impact = 'positive';
    } else if (input.technologyLifecycle === 'medium') {
      lifecycleScore = 6;
      impact = 'neutral';
    } else {
      lifecycleScore = 3;
      impact = 'negative';
    }

    factors.push({
      factor: 'Technology Lifecycle',
      impact,
      weight: 15,
      reasoning: `Technology lifecycle: ${input.technologyLifecycle}. ${lifecycleScore >= 8 ? 'Short lifecycle requires fast patent grant before obsolescence.' : 'Longer lifecycle reduces Track One urgency.'}`,
    });
    totalScore += lifecycleScore * 15;
    totalWeight += 15;
  }

  // Factor 7: Market value vs. Track One cost
  if (input.marketValue) {
    const marketNum = parseMarketValue(input.marketValue);
    const trackOneCost = TRACK_ONE_FEES[input.entityStatus];
    const ratio = marketNum / trackOneCost;

    let valueScore = 5;
    let impact: 'positive' | 'negative' | 'neutral' = 'neutral';

    if (ratio >= 1000) {
      valueScore = 10;
      impact = 'positive';
    } else if (ratio >= 100) {
      valueScore = 7;
      impact = 'positive';
    } else if (ratio < 10) {
      valueScore = 2;
      impact = 'negative';
    }

    factors.push({
      factor: 'Cost/Benefit Ratio',
      impact,
      weight: 10,
      reasoning: `Market value (${input.marketValue}) vs Track One fee ($${trackOneCost}). Ratio: ${Math.round(ratio)}:1. ${valueScore >= 7 ? 'Strong ROI justification.' : valueScore <= 3 ? 'Weak ROI - consider standard examination.' : 'Moderate ROI.'}`,
    });
    totalScore += valueScore * 10;
    totalWeight += 10;
  }

  // Calculate final score
  const finalScore = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 50;
  const recommended = finalScore >= 60;
  const confidence = finalScore >= 75 || finalScore <= 35 ? 'high' : 'medium';

  // Build cost analysis
  const costAnalysis = {
    trackOneFee: TRACK_ONE_FEES[input.entityStatus],
    standardTimeline: '24-36 months',
    trackOneTimeline: '6-12 months',
    timelineSavings: '12-24 months',
    breakEvenScenario: calculateBreakEven(input),
  };

  // Build alternatives
  const alternatives = generateAlternatives(recommended, input);

  // Build recommendation text
  const recommendation = buildRecommendationText(recommended, finalScore, factors);

  return {
    recommended,
    score: finalScore,
    confidence,
    costAnalysis,
    factors,
    requirements,
    alternatives,
    recommendation,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function checkRequirements(input: TrackOneInput): TrackOneRecommendation['requirements'] {
  const met: string[] = [];
  const notMet: string[] = [];
  const warnings: string[] = [];

  // Independent claims check
  if (input.independentClaimsCount <= TRACK_ONE_REQUIREMENTS.maxIndependentClaims) {
    met.push(`Independent claims: ${input.independentClaimsCount}/${TRACK_ONE_REQUIREMENTS.maxIndependentClaims}`);
  } else {
    notMet.push(`Too many independent claims: ${input.independentClaimsCount} (max ${TRACK_ONE_REQUIREMENTS.maxIndependentClaims})`);
  }

  // Total claims check
  if (input.totalClaimsCount <= TRACK_ONE_REQUIREMENTS.maxTotalClaims) {
    met.push(`Total claims: ${input.totalClaimsCount}/${TRACK_ONE_REQUIREMENTS.maxTotalClaims}`);
  } else {
    notMet.push(`Too many total claims: ${input.totalClaimsCount} (max ${TRACK_ONE_REQUIREMENTS.maxTotalClaims})`);
  }

  // Warnings for edge cases
  if (input.independentClaimsCount === TRACK_ONE_REQUIREMENTS.maxIndependentClaims) {
    warnings.push('At independent claim limit - no room for amendments adding claims');
  }
  if (input.totalClaimsCount >= TRACK_ONE_REQUIREMENTS.maxTotalClaims - 5) {
    warnings.push('Near total claim limit - limited flexibility for adding dependent claims');
  }

  return { met, notMet, warnings };
}

function buildNegativeRecommendation(
  input: TrackOneInput,
  factors: TrackOneRecommendation['factors'],
  requirements: TrackOneRecommendation['requirements']
): TrackOneRecommendation {
  return {
    recommended: false,
    score: 0,
    confidence: 'high',
    costAnalysis: {
      trackOneFee: TRACK_ONE_FEES[input.entityStatus],
      standardTimeline: '24-36 months',
      trackOneTimeline: 'N/A - requirements not met',
      timelineSavings: 'N/A',
      breakEvenScenario: 'N/A - Track One not available with current claims',
    },
    factors,
    requirements,
    alternatives: [
      'Reduce claim count to meet Track One requirements',
      'File continuation application with reduced claims for Track One',
      'Use Petition to Make Special (PTMS) for alternative acceleration',
      'Proceed with standard examination',
    ],
    recommendation: `Track One prioritized examination is NOT available. Current claims exceed Track One limits. Options: (1) Reduce to ≤${TRACK_ONE_REQUIREMENTS.maxIndependentClaims} independent and ≤${TRACK_ONE_REQUIREMENTS.maxTotalClaims} total claims, or (2) File standard application and file continuation with Track One later.`,
  };
}

function parseMarketValue(marketValue: string): number {
  const clean = marketValue.replace(/[^0-9.KMB]/gi, '');
  const match = clean.match(/([\d.]+)([KMB])?/i);
  if (!match) return 1000000;

  let num = parseFloat(match[1]);
  const suffix = (match[2] || '').toUpperCase();

  if (suffix === 'K') num *= 1000;
  else if (suffix === 'M') num *= 1000000;
  else if (suffix === 'B') num *= 1000000000;
  else if (num < 1000) num *= 1000000; // Assume millions if no suffix

  return num;
}

function calculateBreakEven(input: TrackOneInput): string {
  const fee = TRACK_ONE_FEES[input.entityStatus];
  const monthsSaved = 18; // Average months saved

  // Break even if monthly value > fee / months saved
  const monthlyValueNeeded = fee / monthsSaved;

  return `Track One pays off if patent generates >${Math.round(monthlyValueNeeded).toLocaleString()}/month in value (licensing, valuation, competitive advantage) during the ${monthsSaved} months saved.`;
}

function generateAlternatives(recommended: boolean, input: TrackOneInput): string[] {
  const alternatives: string[] = [];

  if (!recommended) {
    alternatives.push('Standard examination with strategic response to Office Actions');
    alternatives.push('Petition to Make Special (PTMS) based on applicant age, health, or environmental focus');
  }

  alternatives.push('Patent Prosecution Highway (PPH) if filing internationally');
  alternatives.push('After Final Consideration Pilot (AFCP) for faster after-final responses');

  if (input.portfolioStrategy === 'defensive') {
    alternatives.push('Consider defensive publication instead of patent for cost savings');
  }

  return alternatives;
}

function buildRecommendationText(recommended: boolean, score: number, factors: TrackOneRecommendation['factors']): string {
  const positiveFactors = factors.filter(f => f.impact === 'positive');
  const negativeFactors = factors.filter(f => f.impact === 'negative');

  if (recommended && score >= 75) {
    return `STRONGLY RECOMMENDED: Track One prioritized examination is highly advisable. Key drivers: ${positiveFactors.map(f => f.factor).join(', ')}. The time savings of 12-24 months significantly outweigh the additional fee.`;
  }

  if (recommended) {
    return `RECOMMENDED: Track One prioritized examination is advisable based on ${positiveFactors.length} positive factors. Consider the $${TRACK_ONE_FEES.small} additional investment against the 12-24 month timeline acceleration.`;
  }

  if (score >= 40) {
    return `OPTIONAL: Track One could provide value but is not strongly recommended. Consider if: ${positiveFactors.map(f => f.factor).join(', ')} outweigh concerns about: ${negativeFactors.map(f => f.factor).join(', ')}.`;
  }

  return `NOT RECOMMENDED: Standard examination is preferred. Concerns: ${negativeFactors.map(f => f.factor).join(', ')}. Track One fee may not provide sufficient ROI.`;
}

// ============================================
// EXPORTS
// ============================================

export default {
  evaluateTrackOne,
  TRACK_ONE_FEES,
  TRACK_ONE_REQUIREMENTS,
};
