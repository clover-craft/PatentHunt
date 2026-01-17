/**
 * PatentHunt ROI Scoring Engine v2.1
 * 
 * 8-Criteria ROI-focused scoring system for patent monetization
 * Updated per PatentHunt System Prompt v1.0
 * 
 * Criteria & Weights (updated):
 * - Detectability: 20% - Can we catch infringers? (HIGHEST WEIGHT)
 * - Novelty: 15% - Uniqueness vs. prior art
 * - Market Size: 13% - Total addressable market
 * - Defensibility: 12% - Claim strength, design-around difficulty
 * - Monetization Potential: 12% - Realistic licensing/sale value
 * - Speed to Market: 10% - Time to file/license
 * - Development Cost: 9% - MVP/proof of concept cost (inverted)
 * - Filing Cost: 9% - USPTO fees + preparation (inverted)
 * 
 * Filing Decision Matrix:
 * - 80+: PRIORITY FILING - Proceed immediately
 * - 70-79: STANDARD FILING - Queue for next batch
 * - 60-69: HOLD - Refine claims or improve detectability
 * - <60: ARCHIVE - Do not file unless strategic value
 * 
 * Detectability Scale (0-100):
 * - 90-100 (PUBLIC): Visible in public products, websites, APIs
 * - 70-89 (ACCESSIBLE): Detectable via teardown, reverse engineering
 * - 50-69 (TECHNICAL): Requires specialized analysis, expert witness
 * - 30-49 (INTERNAL): Requires access to internal systems
 * - 0-29 (HIDDEN): Undetectable without discovery/admission
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

// Detectability category types (0-100 scale)
export type DetectabilityCategory = 'PUBLIC' | 'ACCESSIBLE' | 'TECHNICAL' | 'INTERNAL' | 'HIDDEN';

export interface DetectabilityAnalysis {
  score: number;                      // 0-100 scale
  category: DetectabilityCategory;
  detectionMethod: string;            // How infringement would be identified
  targetInfringers: string[];         // Companies/industries likely to infringe
  evidenceAvailability: string;       // What evidence exists without discovery
  justification: string;              // Why this score
}

export interface ROIScoreInput {
  // Core scores
  novelty: number;                    // 1-10 (legacy) or 0-100: How unique vs prior art
  defensibility: number;              // 1-10 (legacy) or 0-100: Claim strength
  detectability: number;              // 0-100: Infringement detectability (CRITICAL - uses new scale)
  speedToClaim?: number;              // 1-10: Speed to file (optional, uses weeks if not provided)
  
  // Detectability analysis (new comprehensive format)
  detectabilityAnalysis?: DetectabilityAnalysis;
  
  // Raw values for normalization
  developmentCost?: number;           // $ amount (e.g., 50000)
  filingCost?: number;                // $ amount (e.g., 8000)
  marketSize?: number;                // $ amount in millions (e.g., 500 = $500M)
  monetizationPotential?: number;     // $ amount in thousands (e.g., 750 = $750K)
  
  // String formats (alternative input)
  mvpCost?: string;                   // e.g., "$25K-$75K"
  provisionalPatentCost?: string;     // e.g., "$8K-$12K"
  marketValue?: string;               // e.g., "$5M", "$500M"
  
  // Time estimates
  weeksToFile?: number;               // Weeks until filing ready
  mvpTimeframe?: string;              // e.g., "2-3 months"
}

// Filing decision types per PatentHunt System Prompt v1.0
export type FilingDecision = 'PRIORITY_FILING' | 'STANDARD_FILING' | 'HOLD' | 'ARCHIVE';

export interface ROIScoreResult {
  // Composite score (0-100)
  roiScore: number;
  
  // Filing decision per new matrix
  filingDecision: FilingDecision;
  
  // Individual component scores (0-10 normalized for display, internally 0-100 for detectability)
  scores: {
    novelty: number;
    defensibility: number;
    detectability: number;                // Now 0-100 scale
    detectabilityCategory?: DetectabilityCategory;  // PUBLIC/ACCESSIBLE/TECHNICAL/INTERNAL/HIDDEN
    speedToMarket: number;
    developmentCost: number;
    filingCost: number;
    marketSize: number;
    monetizationPotential: number;
  };
  
  // Weighted contributions to final score (max contribution = weight * 10)
  contributions: {
    novelty: number;
    defensibility: number;
    detectability: number;
    speedToMarket: number;
    developmentCost: number;
    filingCost: number;
    marketSize: number;
    monetizationPotential: number;
  };
  
  // Detectability analysis (if provided)
  detectabilityAnalysis?: DetectabilityAnalysis;
  
  // Recommendation (legacy compatibility)
  tier: 'elite' | 'excellent' | 'very_good' | 'good' | 'moderate' | 'poor';
  recommendation: 'FILE_IMMEDIATELY' | 'HIGH_PRIORITY' | 'RECOMMENDED' | 'REVIEW_FIRST' | 'NEEDS_WORK' | 'SKIP';
  recommendationColor: 'green' | 'green' | 'yellow-green' | 'yellow' | 'orange' | 'red';
  isFileWorthy: boolean;              // Score >= 70
  
  // Analysis
  strengths: string[];
  weaknesses: string[];
  
  // Metadata
  scoringVersion: string;
  scoredAt: string;
}

// ============================================
// WEIGHTS CONFIGURATION (Updated per PatentHunt System Prompt v1.0)
// ============================================

export const ROI_WEIGHTS = {
  detectability: 0.20,        // 20% - HIGHEST (critical for monetization)
  novelty: 0.15,              // 15%
  marketSize: 0.13,           // 13%
  defensibility: 0.12,        // 12%
  monetizationPotential: 0.12, // 12%
  speedToMarket: 0.10,        // 10%
  developmentCost: 0.09,      // 9%
  filingCost: 0.09,           // 9%
} as const;

// Verify weights sum to 1.0
const totalWeight = Object.values(ROI_WEIGHTS).reduce((a, b) => a + b, 0);
if (Math.abs(totalWeight - 1.0) > 0.001) {
  throw new Error(`ROI weights must sum to 1.0, got ${totalWeight}`);
}

// ============================================
// DETECTABILITY HELPERS (0-100 scale)
// ============================================

/**
 * Get detectability category from 0-100 score
 */
export function getDetectabilityCategory(score: number): DetectabilityCategory {
  if (score >= 90) return 'PUBLIC';
  if (score >= 70) return 'ACCESSIBLE';
  if (score >= 50) return 'TECHNICAL';
  if (score >= 30) return 'INTERNAL';
  return 'HIDDEN';
}

/**
 * Get filing decision based on composite ROI score
 */
export function getFilingDecision(compositeScore: number): FilingDecision {
  if (compositeScore >= 80) return 'PRIORITY_FILING';
  if (compositeScore >= 70) return 'STANDARD_FILING';
  if (compositeScore >= 60) return 'HOLD';
  return 'ARCHIVE';
}

/**
 * Convert legacy 1-10 detectability to new 0-100 scale
 */
export function convertLegacyDetectability(legacyScore: number): number {
  // Clamp to 1-10 range first
  const clamped = Math.max(1, Math.min(10, legacyScore));
  // Convert to 0-100 scale
  return Math.round(clamped * 10);
}

/**
 * Convert new 0-100 detectability to legacy 1-10 scale for backward compatibility
 */
export function convertToLegacyDetectability(newScore: number): number {
  // Clamp to 0-100 range first
  const clamped = Math.max(0, Math.min(100, newScore));
  // Convert to 1-10 scale (minimum 1)
  return Math.max(1, Math.round(clamped / 10));
}

/**
 * Normalize detectability score from input
 * IMPORTANT: Caller must specify whether input uses legacy 1-10 scale
 * 
 * New scale (0-100):
 * - 90-100: PUBLIC
 * - 70-89: ACCESSIBLE
 * - 50-69: TECHNICAL
 * - 30-49: INTERNAL
 * - 0-29: HIDDEN
 */
function normalizeDetectabilityInput(input: number, isLegacyScale: boolean = false): number {
  if (isLegacyScale) {
    // Legacy 1-10 scale: convert to 0-100
    return convertLegacyDetectability(input);
  }
  // New 0-100 scale: clamp and return
  return Math.max(0, Math.min(100, Math.round(input)));
}

/**
 * Detect if detectability value is likely from legacy 1-10 scale
 * Uses heuristics: value must be in 1-10 range AND no detectabilityCategory provided
 */
function isLikelyLegacyDetectability(value: number, hasCategory: boolean): boolean {
  // If a category is explicitly provided, it's new format
  if (hasCategory) return false;
  // If value is > 10, it's definitely new scale
  if (value > 10) return false;
  // If value is in 1-10 range and no category, likely legacy
  return value >= 1 && value <= 10;
}

// ============================================
// NORMALIZATION THRESHOLDS
// ============================================

const THRESHOLDS = {
  // Development cost: Lower is better
  developmentCost: {
    excellent: 25000,    // <= $25K = 10
    good: 50000,         // <= $50K = 8
    moderate: 100000,    // <= $100K = 6
    high: 200000,        // <= $200K = 4
    veryHigh: 500000,    // <= $500K = 2
    // > $500K = 0
  },
  
  // Filing cost: Lower is better
  filingCost: {
    excellent: 5000,     // <= $5K = 10
    good: 8000,          // <= $8K = 8
    moderate: 12000,     // <= $12K = 6
    high: 15000,         // <= $15K = 4
    veryHigh: 25000,     // <= $25K = 2
    // > $25K = 0
  },
  
  // Market size: Higher is better (in millions)
  marketSize: {
    massive: 10000,      // >= $10B = 10
    huge: 1000,          // >= $1B = 8
    large: 500,          // >= $500M = 7
    good: 100,           // >= $100M = 5
    moderate: 50,        // >= $50M = 3
    small: 10,           // >= $10M = 1
    // < $10M = 0
  },
  
  // Monetization potential: Higher is better (in thousands)
  monetization: {
    exceptional: 5000,   // >= $5M = 10
    excellent: 2000,     // >= $2M = 9
    great: 1000,         // >= $1M = 8
    good: 500,           // >= $500K = 6
    moderate: 250,       // >= $250K = 4
    low: 100,            // >= $100K = 2
    // < $100K = 1
  },
  
  // Speed to market: Faster is better (in weeks)
  speed: {
    immediate: 2,        // <= 2 weeks = 10
    fast: 4,             // <= 4 weeks = 9
    good: 8,             // <= 8 weeks = 7
    moderate: 12,        // <= 12 weeks = 5
    slow: 24,            // <= 24 weeks = 3
    verySlow: 52,        // <= 52 weeks = 1
    // > 52 weeks = 0
  }
};

// ============================================
// DETECTABILITY SCALE REFERENCE
// ============================================

/**
 * Detectability Scale (1-10):
 * 
 * 10: Fully scriptable detection
 *     - Public API behavior differences
 *     - Visible web UI features
 *     - SaaS features observable without login
 *     Example: Can run script against internet to find infringers
 * 
 * 9: Easily observable online
 *     - Public website features
 *     - Mobile app behavior visible in app stores
 *     - Marketing materials reveal implementation
 * 
 * 8: Observable with basic tools
 *     - Browser extensions reveal functionality
 *     - Network traffic analysis
 *     - Public demos/videos show implementation
 * 
 * 7: Requires account access
 *     - B2B SaaS features visible after login
 *     - Freemium features in trial accounts
 *     - Partner portal access reveals method
 * 
 * 6: Requires specific conditions
 *     - Features visible only in certain use cases
 *     - Seasonal or event-triggered behavior
 *     - Configuration-dependent visibility
 * 
 * 5: Manual inspection needed
 *     - Hardware teardown required
 *     - Code decompilation (mobile apps)
 *     - Physical product inspection
 * 
 * 4: Insider knowledge helpful
 *     - Need to know what to look for
 *     - Industry expertise required
 *     - Specialized testing equipment
 * 
 * 3: Behind corporate firewall
 *     - Internal enterprise tools
 *     - B2B backend systems
 *     - Private cloud deployments
 * 
 * 2: Deeply hidden
 *     - Backend algorithms
 *     - Internal processes
 *     - Server-side only logic
 * 
 * 1: Essentially undetectable
 *     - Trade secret territory
 *     - No external indicators
 *     - Would require insider testimony
 */

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Parse cost strings like "$25K-$75K" to average dollar amount
 */
export function parseCostString(costString: string): number {
  if (!costString) return 0;
  
  const cleanValue = costString.replace(/[$,]/g, '').trim();
  const matches = cleanValue.match(/([\d.]+)\s*([KkMmBb])?/g);
  
  if (!matches || matches.length === 0) return 0;
  
  const numbers = matches.map(m => {
    const match = m.match(/([\d.]+)\s*([KkMmBb])?/);
    if (!match) return 0;
    
    let num = parseFloat(match[1]);
    const suffix = (match[2] || '').toUpperCase();
    
    if (suffix === 'K') num *= 1000;
    else if (suffix === 'M') num *= 1000000;
    else if (suffix === 'B') num *= 1000000000;
    else if (num < 100) num *= 1000; // Assume K if small number without suffix
    
    return num;
  });
  
  // Return average of range
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

/**
 * Parse market value string to millions
 */
export function parseMarketValue(marketValue: string): number {
  if (!marketValue) return 0;
  
  const cleanValue = marketValue.replace(/[$,]/g, '').trim();
  const match = cleanValue.match(/([\d.]+)\s*([KkMmBb])?/);
  
  if (!match) return 0;
  
  let num = parseFloat(match[1]);
  const suffix = (match[2] || '').toUpperCase();
  
  if (suffix === 'B') return num * 1000; // Billions to millions
  if (suffix === 'M') return num;         // Already in millions
  if (suffix === 'K') return num / 1000;  // Thousands to millions
  
  return num; // Assume millions if no suffix
}

/**
 * Parse timeframe string to weeks
 */
export function parseTimeframeToWeeks(timeframe: string): number {
  if (!timeframe) return 8; // Default to 8 weeks
  
  const lower = timeframe.toLowerCase();
  
  // Extract numbers
  const numbers = lower.match(/(\d+)/g);
  if (!numbers || numbers.length === 0) return 8;
  
  // Get average of range
  const avgNum = numbers.map(n => parseInt(n)).reduce((a, b) => a + b, 0) / numbers.length;
  
  // Convert to weeks based on unit
  if (lower.includes('week')) return avgNum;
  if (lower.includes('month')) return avgNum * 4;
  if (lower.includes('year')) return avgNum * 52;
  if (lower.includes('day')) return avgNum / 7;
  
  // Default assumption: months
  return avgNum * 4;
}

/**
 * Normalize development cost to 0-10 score (lower cost = higher score)
 */
function normalizeDevelopmentCost(cost: number): number {
  if (cost <= THRESHOLDS.developmentCost.excellent) return 10;
  if (cost <= THRESHOLDS.developmentCost.good) return 8;
  if (cost <= THRESHOLDS.developmentCost.moderate) return 6;
  if (cost <= THRESHOLDS.developmentCost.high) return 4;
  if (cost <= THRESHOLDS.developmentCost.veryHigh) return 2;
  return 0;
}

/**
 * Normalize filing cost to 0-10 score (lower cost = higher score)
 */
function normalizeFilingCost(cost: number): number {
  if (cost <= THRESHOLDS.filingCost.excellent) return 10;
  if (cost <= THRESHOLDS.filingCost.good) return 8;
  if (cost <= THRESHOLDS.filingCost.moderate) return 6;
  if (cost <= THRESHOLDS.filingCost.high) return 4;
  if (cost <= THRESHOLDS.filingCost.veryHigh) return 2;
  return 0;
}

/**
 * Normalize market size to 0-10 score (higher = better)
 */
function normalizeMarketSize(sizeInMillions: number): number {
  if (sizeInMillions >= THRESHOLDS.marketSize.massive) return 10;
  if (sizeInMillions >= THRESHOLDS.marketSize.huge) return 8;
  if (sizeInMillions >= THRESHOLDS.marketSize.large) return 7;
  if (sizeInMillions >= THRESHOLDS.marketSize.good) return 5;
  if (sizeInMillions >= THRESHOLDS.marketSize.moderate) return 3;
  if (sizeInMillions >= THRESHOLDS.marketSize.small) return 1;
  return 0;
}

/**
 * Normalize monetization potential to 0-10 score (higher = better)
 */
function normalizeMonetization(potentialInThousands: number): number {
  if (potentialInThousands >= THRESHOLDS.monetization.exceptional) return 10;
  if (potentialInThousands >= THRESHOLDS.monetization.excellent) return 9;
  if (potentialInThousands >= THRESHOLDS.monetization.great) return 8;
  if (potentialInThousands >= THRESHOLDS.monetization.good) return 6;
  if (potentialInThousands >= THRESHOLDS.monetization.moderate) return 4;
  if (potentialInThousands >= THRESHOLDS.monetization.low) return 2;
  return 1;
}

/**
 * Normalize speed to 0-10 score (faster = better)
 */
function normalizeSpeed(weeks: number): number {
  if (weeks <= THRESHOLDS.speed.immediate) return 10;
  if (weeks <= THRESHOLDS.speed.fast) return 9;
  if (weeks <= THRESHOLDS.speed.good) return 7;
  if (weeks <= THRESHOLDS.speed.moderate) return 5;
  if (weeks <= THRESHOLDS.speed.slow) return 3;
  if (weeks <= THRESHOLDS.speed.verySlow) return 1;
  return 0;
}

/**
 * Determine score tier and recommendation
 */
function getTierAndRecommendation(score: number): {
  tier: ROIScoreResult['tier'];
  recommendation: ROIScoreResult['recommendation'];
  recommendationColor: ROIScoreResult['recommendationColor'];
} {
  if (score >= 90) {
    return { tier: 'elite', recommendation: 'FILE_IMMEDIATELY', recommendationColor: 'green' };
  }
  if (score >= 80) {
    return { tier: 'excellent', recommendation: 'HIGH_PRIORITY', recommendationColor: 'green' };
  }
  if (score >= 70) {
    return { tier: 'very_good', recommendation: 'RECOMMENDED', recommendationColor: 'yellow-green' };
  }
  if (score >= 60) {
    return { tier: 'good', recommendation: 'REVIEW_FIRST', recommendationColor: 'yellow' };
  }
  if (score >= 50) {
    return { tier: 'moderate', recommendation: 'NEEDS_WORK', recommendationColor: 'orange' };
  }
  return { tier: 'poor', recommendation: 'SKIP', recommendationColor: 'red' };
}

/**
 * Analyze strengths and weaknesses
 */
function analyzeStrengthsWeaknesses(scores: ROIScoreResult['scores']): {
  strengths: string[];
  weaknesses: string[];
} {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  
  // Novelty
  if (scores.novelty >= 8) strengths.push('Highly novel - strong differentiation from prior art');
  else if (scores.novelty <= 4) weaknesses.push('Low novelty - may face prior art rejections');
  
  // Defensibility
  if (scores.defensibility >= 8) strengths.push('Highly defensible - strong claim structure');
  else if (scores.defensibility <= 4) weaknesses.push('Weak defensibility - easy to design around');
  
  // Detectability (CRITICAL) - uses 0-100 scale now
  const detectCategory = scores.detectabilityCategory || getDetectabilityCategory(scores.detectability);
  if (scores.detectability >= 90) strengths.push(`Excellent detectability (${detectCategory}) - infringement easily proven via public evidence`);
  else if (scores.detectability >= 70) strengths.push(`Good detectability (${detectCategory}) - infringement observable with reasonable effort`);
  else if (scores.detectability >= 50) { /* Neutral - no strength or weakness */ }
  else if (scores.detectability >= 30) weaknesses.push(`Limited detectability (${detectCategory}) - may require internal access to prove`);
  else weaknesses.push(`CRITICAL: Nearly undetectable (${detectCategory}) - monetization severely limited`);
  
  // Speed to Market
  if (scores.speedToMarket >= 8) strengths.push('Fast to market - quick filing timeline');
  else if (scores.speedToMarket <= 3) weaknesses.push('Slow timeline - long development cycle');
  
  // Development Cost
  if (scores.developmentCost >= 8) strengths.push('Low development cost - efficient to build');
  else if (scores.developmentCost <= 3) weaknesses.push('High development cost - expensive to prototype');
  
  // Filing Cost
  if (scores.filingCost >= 8) strengths.push('Low filing cost - efficient patent preparation');
  else if (scores.filingCost <= 3) weaknesses.push('High filing cost - complex claims structure');
  
  // Market Size
  if (scores.marketSize >= 8) strengths.push('Large market - significant revenue potential');
  else if (scores.marketSize <= 3) weaknesses.push('Small market - limited licensing opportunities');
  
  // Monetization
  if (scores.monetizationPotential >= 8) strengths.push('Strong monetization - clear licensing/sale path');
  else if (scores.monetizationPotential <= 3) weaknesses.push('Weak monetization potential - unclear revenue path');
  
  return { strengths, weaknesses };
}

// ============================================
// MAIN SCORING FUNCTION
// ============================================

/**
 * Calculate comprehensive ROI score for a patent idea
 * Updated for PatentHunt System Prompt v1.0
 */
export function calculateROIScore(input: ROIScoreInput): ROIScoreResult {
  // Clamp core scores to 1-10 range (novelty/defensibility legacy scale)
  const novelty = Math.max(1, Math.min(10, input.novelty || 5));
  const defensibility = Math.max(1, Math.min(10, input.defensibility || 5));
  
  // Handle detectability - normalize to 0-100 scale
  // Determine if input is legacy 1-10 scale based on:
  // 1. If detectabilityAnalysis is provided with category, it's new format
  // 2. If value > 10, it's definitely new format
  // 3. If value is 1-10 with no category, likely legacy
  const rawDetectability = input.detectability ?? 50;
  const hasCategory = !!input.detectabilityAnalysis?.category;
  const isLegacy = isLikelyLegacyDetectability(rawDetectability, hasCategory);
  const detectability100 = normalizeDetectabilityInput(rawDetectability, isLegacy);
  const detectabilityCategory = input.detectabilityAnalysis?.category || getDetectabilityCategory(detectability100);
  // Convert to 0-10 scale for weighted calculation consistency
  const detectabilityNormalized = detectability100 / 10;
  
  // Calculate development cost score
  let devCost = input.developmentCost || 0;
  if (!devCost && input.mvpCost) {
    devCost = parseCostString(input.mvpCost);
  }
  const developmentCostScore = devCost > 0 ? normalizeDevelopmentCost(devCost) : 5;
  
  // Calculate filing cost score
  let fileCost = input.filingCost || 0;
  if (!fileCost && input.provisionalPatentCost) {
    fileCost = parseCostString(input.provisionalPatentCost);
  }
  const filingCostScore = fileCost > 0 ? normalizeFilingCost(fileCost) : 6;
  
  // Calculate market size score
  let marketSizeMillions = input.marketSize || 0;
  if (!marketSizeMillions && input.marketValue) {
    marketSizeMillions = parseMarketValue(input.marketValue);
  }
  const marketSizeScore = marketSizeMillions > 0 ? normalizeMarketSize(marketSizeMillions) : 5;
  
  // Calculate monetization score
  let monetizationThousands = input.monetizationPotential || 0;
  if (!monetizationThousands && input.marketValue) {
    // Estimate monetization as 10% of market value
    monetizationThousands = parseMarketValue(input.marketValue) * 100; // Convert M to K and take 10%
  }
  const monetizationScore = monetizationThousands > 0 ? normalizeMonetization(monetizationThousands) : 5;
  
  // Calculate speed to market score
  let speedScore = input.speedToClaim || 0;
  if (!speedScore) {
    let weeks = input.weeksToFile || 0;
    if (!weeks && input.mvpTimeframe) {
      weeks = parseTimeframeToWeeks(input.mvpTimeframe);
    }
    speedScore = weeks > 0 ? normalizeSpeed(weeks) : 5;
  }
  speedScore = Math.max(1, Math.min(10, speedScore));
  
  // Build scores object (detectability is now 0-100 scale)
  const scores = {
    novelty,
    defensibility,
    detectability: detectability100,  // Store as 0-100 scale
    detectabilityCategory,            // Store category for display
    speedToMarket: speedScore,
    developmentCost: developmentCostScore,
    filingCost: filingCostScore,
    marketSize: marketSizeScore,
    monetizationPotential: monetizationScore,
  };
  
  // Calculate weighted contributions (use normalized 0-10 scale for consistency)
  const contributions = {
    novelty: novelty * ROI_WEIGHTS.novelty,
    defensibility: defensibility * ROI_WEIGHTS.defensibility,
    detectability: detectabilityNormalized * ROI_WEIGHTS.detectability,
    speedToMarket: speedScore * ROI_WEIGHTS.speedToMarket,
    developmentCost: developmentCostScore * ROI_WEIGHTS.developmentCost,
    filingCost: filingCostScore * ROI_WEIGHTS.filingCost,
    marketSize: marketSizeScore * ROI_WEIGHTS.marketSize,
    monetizationPotential: monetizationScore * ROI_WEIGHTS.monetizationPotential,
  };
  
  // Calculate composite ROI score (0-100)
  const roiScore = Math.round(
    (contributions.novelty +
      contributions.defensibility +
      contributions.detectability +
      contributions.speedToMarket +
      contributions.developmentCost +
      contributions.filingCost +
      contributions.marketSize +
      contributions.monetizationPotential) * 10
  );
  
  // Get tier and recommendation (legacy)
  const { tier, recommendation, recommendationColor } = getTierAndRecommendation(roiScore);
  
  // Get filing decision (new per PatentHunt System Prompt v1.0)
  const filingDecision = getFilingDecision(roiScore);
  
  // Analyze strengths and weaknesses
  const { strengths, weaknesses } = analyzeStrengthsWeaknesses(scores);
  
  return {
    roiScore,
    filingDecision,
    scores,
    contributions,
    tier,
    recommendation,
    recommendationColor,
    isFileWorthy: roiScore >= 70,
    detectabilityAnalysis: input.detectabilityAnalysis,
    strengths,
    weaknesses,
    scoringVersion: '2.1.0',
    scoredAt: new Date().toISOString(),
  };
}

// ============================================
// LEGACY COMPATIBILITY
// ============================================

/**
 * Convert legacy PatentScores to ROIScoreInput
 * Use when detectability is not available in existing data
 */
export function legacyScoresToROIInput(
  legacyScores: {
    novelty?: number;
    defensibility?: number;
    speedToClaim?: number;
    marketValue?: string;
  },
  additionalData?: {
    mvpCost?: string;
    provisionalPatentCost?: string;
    mvpTimeframe?: string;
  }
): ROIScoreInput {
  return {
    novelty: legacyScores.novelty || 5,
    defensibility: legacyScores.defensibility || 5,
    detectability: 50, // Default to middle value for legacy patents (0-100 scale)
    speedToClaim: legacyScores.speedToClaim,
    marketValue: legacyScores.marketValue,
    mvpCost: additionalData?.mvpCost,
    provisionalPatentCost: additionalData?.provisionalPatentCost,
    mvpTimeframe: additionalData?.mvpTimeframe,
  };
}

/**
 * Calculate ROI score for legacy patent without detectability
 * Applies a penalty for unknown detectability
 */
export function calculateLegacyROIScore(
  legacyScores: {
    novelty?: number;
    defensibility?: number;
    speedToClaim?: number;
    marketValue?: string;
  },
  additionalData?: {
    mvpCost?: string;
    provisionalPatentCost?: string;
    mvpTimeframe?: string;
  }
): ROIScoreResult {
  const input = legacyScoresToROIInput(legacyScores, additionalData);
  const result = calculateROIScore(input);
  
  // Add note about legacy scoring
  result.weaknesses.push('Detectability unknown - using default value (manual review recommended)');
  
  return result;
}

// ============================================
// GOLDEN PATENT PROFILE CHECK
// ============================================

/**
 * Check if a patent meets the "Golden Patent" profile
 * 
 * Golden Patent Requirements:
 * - Novelty: 7+
 * - Defensibility: 7+
 * - Detectability: 9+ (NON-NEGOTIABLE for monetization)
 * - Speed to Market: <8 weeks
 * - Development Cost: <$100K
 * - Filing Cost: <$1K
 * - Market Size: >$50M
 * - Monetization: >$500K
 */
export function isGoldenPatent(result: ROIScoreResult): {
  isGolden: boolean;
  met: string[];
  notMet: string[];
} {
  const met: string[] = [];
  const notMet: string[] = [];
  
  // Check each criterion
  if (result.scores.novelty >= 7) met.push('Novelty ≥7');
  else notMet.push(`Novelty ${result.scores.novelty}/7`);
  
  if (result.scores.defensibility >= 7) met.push('Defensibility ≥7');
  else notMet.push(`Defensibility ${result.scores.defensibility}/7`);
  
  // Detectability now uses 0-100 scale (90+ = PUBLIC = excellent)
  if (result.scores.detectability >= 90) met.push(`Detectability ≥90 (${result.scores.detectabilityCategory || 'PUBLIC'}) ✓`);
  else notMet.push(`Detectability ${result.scores.detectability}/90 (${result.scores.detectabilityCategory || 'NEEDS IMPROVEMENT'}) (CRITICAL)`);
  
  if (result.scores.speedToMarket >= 7) met.push('Speed ≥7');
  else notMet.push(`Speed ${result.scores.speedToMarket}/7`);
  
  if (result.scores.developmentCost >= 6) met.push('Dev Cost ≤$100K');
  else notMet.push(`Dev Cost score ${result.scores.developmentCost}/6`);
  
  if (result.scores.filingCost >= 8) met.push('Filing Cost ≤$8K');
  else notMet.push(`Filing Cost score ${result.scores.filingCost}/8`);
  
  if (result.scores.marketSize >= 3) met.push('Market ≥$50M');
  else notMet.push(`Market score ${result.scores.marketSize}/3`);
  
  if (result.scores.monetizationPotential >= 6) met.push('Monetization ≥$500K');
  else notMet.push(`Monetization score ${result.scores.monetizationPotential}/6`);
  
  // Must meet ALL criteria, with detectability being absolutely required (90+ on 0-100 scale)
  const isGolden = notMet.length === 0 && result.scores.detectability >= 90;
  
  return { isGolden, met, notMet };
}

// ============================================
// EXPORT DEFAULT
// ============================================

export default {
  calculateROIScore,
  calculateLegacyROIScore,
  legacyScoresToROIInput,
  isGoldenPatent,
  parseCostString,
  parseMarketValue,
  parseTimeframeToWeeks,
  ROI_WEIGHTS,
  // New exports for v2.1
  getDetectabilityCategory,
  getFilingDecision,
  convertLegacyDetectability,
  convertToLegacyDetectability,
};
