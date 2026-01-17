/**
 * Claim Chart Generator
 *
 * Generates evidence collection charts for patent claims to support
 * infringement detection and licensing negotiations.
 *
 * A claim chart maps each claim element to:
 * - Detection method (how to prove infringement)
 * - Evidence source (where to find proof)
 * - Collection difficulty (easy/medium/hard)
 */

import OpenAI from "openai";

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ClaimElement {
  element: string;
  detectionMethod: string;
  evidenceSource: string;
  difficulty: 'easy' | 'medium' | 'hard';
  automatable: boolean;
  notes: string;
}

export interface ClaimChart {
  claimNumber: number;
  claimType: 'method' | 'device' | 'system' | 'composition';
  claimText: string;
  elements: ClaimElement[];
  overallDetectability: number; // 1-10
  infringementStrategy: string;
  potentialTargets: string[];
}

export interface ClaimChartReport {
  patentTitle: string;
  claims: ClaimChart[];
  summary: {
    totalClaims: number;
    averageDetectability: number;
    easyElements: number;
    mediumElements: number;
    hardElements: number;
    automatableElements: number;
  };
  recommendations: string[];
  generatedAt: string;
}

// ============================================
// DETECTION METHOD CATEGORIES
// ============================================

const DETECTION_METHODS = {
  public_api: {
    name: 'Public API Analysis',
    description: 'Monitor publicly accessible APIs for infringing behavior',
    difficulty: 'easy' as const,
    automatable: true,
  },
  web_scraping: {
    name: 'Web Scraping',
    description: 'Analyze publicly visible website features',
    difficulty: 'easy' as const,
    automatable: true,
  },
  app_analysis: {
    name: 'App Store Analysis',
    description: 'Review mobile app behavior and features',
    difficulty: 'easy' as const,
    automatable: true,
  },
  network_traffic: {
    name: 'Network Traffic Analysis',
    description: 'Inspect network communications using standard tools',
    difficulty: 'medium' as const,
    automatable: true,
  },
  reverse_engineering: {
    name: 'Reverse Engineering',
    description: 'Decompile or disassemble software',
    difficulty: 'hard' as const,
    automatable: false,
  },
  hardware_teardown: {
    name: 'Hardware Teardown',
    description: 'Physical inspection of hardware components',
    difficulty: 'hard' as const,
    automatable: false,
  },
  documentation_review: {
    name: 'Documentation Review',
    description: 'Analyze public documentation, patents, and marketing materials',
    difficulty: 'easy' as const,
    automatable: true,
  },
  user_testing: {
    name: 'User Testing',
    description: 'Create test account and observe behavior',
    difficulty: 'medium' as const,
    automatable: false,
  },
  expert_analysis: {
    name: 'Expert Analysis',
    description: 'Requires domain expert to identify infringement',
    difficulty: 'hard' as const,
    automatable: false,
  },
  insider_knowledge: {
    name: 'Insider Knowledge',
    description: 'Would require internal access or testimony',
    difficulty: 'hard' as const,
    automatable: false,
  },
};

// Type for any detection method
type DetectionMethod = typeof DETECTION_METHODS[keyof typeof DETECTION_METHODS];

// ============================================
// MAIN FUNCTIONS
// ============================================

/**
 * Generate claim chart for a set of patent claims
 */
export async function generateClaimChart(
  patentTitle: string,
  claims: { [key: string]: string },
  detectabilityScore: number,
  openaiClient?: OpenAI
): Promise<ClaimChartReport> {
  const claimCharts: ClaimChart[] = [];

  // Process each claim type
  for (const [claimType, claimText] of Object.entries(claims)) {
    if (!claimText) continue;

    const chart = await analyzeClaimForChart(
      claimType,
      claimText,
      detectabilityScore,
      openaiClient
    );
    claimCharts.push(chart);
  }

  // Calculate summary statistics
  const allElements = claimCharts.flatMap(c => c.elements);
  const summary = {
    totalClaims: claimCharts.length,
    averageDetectability: claimCharts.length > 0
      ? Math.round(claimCharts.reduce((sum, c) => sum + c.overallDetectability, 0) / claimCharts.length * 10) / 10
      : 0,
    easyElements: allElements.filter(e => e.difficulty === 'easy').length,
    mediumElements: allElements.filter(e => e.difficulty === 'medium').length,
    hardElements: allElements.filter(e => e.difficulty === 'hard').length,
    automatableElements: allElements.filter(e => e.automatable).length,
  };

  // Generate recommendations
  const recommendations = generateRecommendations(claimCharts, summary);

  return {
    patentTitle,
    claims: claimCharts,
    summary,
    recommendations,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Analyze a single claim and generate chart elements
 */
async function analyzeClaimForChart(
  claimType: string,
  claimText: string,
  detectabilityScore: number,
  openaiClient?: OpenAI
): Promise<ClaimChart> {
  // Determine claim number and type
  const claimNumber = extractClaimNumber(claimText);
  const type = determineClaimType(claimType, claimText);

  // Parse claim elements
  const elements = await parseClaimElements(claimText, type, detectabilityScore, openaiClient);

  // Calculate overall detectability based on elements
  const avgDifficulty = elements.reduce((sum, e) => {
    const diffScore = e.difficulty === 'easy' ? 9 : e.difficulty === 'medium' ? 6 : 3;
    return sum + diffScore;
  }, 0) / (elements.length || 1);

  const overallDetectability = Math.round(avgDifficulty);

  // Generate infringement strategy
  const infringementStrategy = generateInfringementStrategy(elements, type);

  // Identify potential targets
  const potentialTargets = identifyPotentialTargets(claimText, type);

  return {
    claimNumber,
    claimType: type,
    claimText: claimText.substring(0, 500) + (claimText.length > 500 ? '...' : ''),
    elements,
    overallDetectability,
    infringementStrategy,
    potentialTargets,
  };
}

/**
 * Parse claim text into individual elements with detection methods
 */
async function parseClaimElements(
  claimText: string,
  claimType: 'method' | 'device' | 'system' | 'composition',
  detectabilityScore: number,
  openaiClient?: OpenAI
): Promise<ClaimElement[]> {
  // If OpenAI available, use AI for detailed parsing
  if (openaiClient) {
    return await parseClaimElementsWithAI(claimText, claimType, openaiClient);
  }

  // Fallback: Simple heuristic-based parsing
  return parseClaimElementsHeuristic(claimText, claimType, detectabilityScore);
}

/**
 * AI-powered claim element parsing
 */
async function parseClaimElementsWithAI(
  claimText: string,
  claimType: string,
  openaiClient: OpenAI
): Promise<ClaimElement[]> {
  const prompt = `Analyze this patent claim and break it down into individual elements for an infringement detection chart.

CLAIM TYPE: ${claimType}
CLAIM TEXT: ${claimText}

For each distinct element/limitation in the claim, provide:
1. The element text (what must be proven)
2. Best detection method (how to prove infringement)
3. Evidence source (where to find proof)
4. Difficulty level (easy/medium/hard)
5. Whether detection can be automated (true/false)
6. Any notes about collection challenges

Return JSON array:
[{
  "element": "receiving input data from a user interface",
  "detectionMethod": "App Store Analysis - observe app UI and input methods",
  "evidenceSource": "Mobile app testing, screenshots, video recordings",
  "difficulty": "easy",
  "automatable": true,
  "notes": "Can be documented through standard app testing procedures"
}]`;

  try {
    const response = await openaiClient.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a patent litigation expert specializing in infringement evidence collection. Parse claims into chart elements suitable for proving infringement."
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const parsed = JSON.parse(content);
    return (parsed.elements || parsed || []).map((e: any) => ({
      element: e.element || '',
      detectionMethod: e.detectionMethod || 'Manual Review',
      evidenceSource: e.evidenceSource || 'To be determined',
      difficulty: validateDifficulty(e.difficulty),
      automatable: e.automatable === true,
      notes: e.notes || '',
    }));

  } catch (error) {
    console.error('AI claim parsing failed:', error);
    return [];
  }
}

/**
 * Heuristic-based claim element parsing (no AI)
 */
function parseClaimElementsHeuristic(
  claimText: string,
  claimType: 'method' | 'device' | 'system' | 'composition',
  detectabilityScore: number
): ClaimElement[] {
  const elements: ClaimElement[] = [];

  // Split on common claim delimiters
  const parts = claimText
    .split(/[;,]|\band\b|\bwherein\b/gi)
    .map(p => p.trim())
    .filter(p => p.length > 10);

  for (const part of parts.slice(0, 8)) {
    const element = analyzeElementHeuristic(part, claimType, detectabilityScore);
    if (element) {
      elements.push(element);
    }
  }

  return elements;
}

/**
 * Analyze a single element using heuristics
 */
function analyzeElementHeuristic(
  elementText: string,
  claimType: string,
  detectabilityScore: number
): ClaimElement | null {
  const lowerText = elementText.toLowerCase();

  // Determine detection method based on keywords
  let method: DetectionMethod = DETECTION_METHODS.expert_analysis;

  if (lowerText.includes('api') || lowerText.includes('endpoint') || lowerText.includes('request')) {
    method = DETECTION_METHODS.public_api;
  } else if (lowerText.includes('display') || lowerText.includes('interface') || lowerText.includes('screen')) {
    method = DETECTION_METHODS.web_scraping;
  } else if (lowerText.includes('app') || lowerText.includes('mobile') || lowerText.includes('application')) {
    method = DETECTION_METHODS.app_analysis;
  } else if (lowerText.includes('transmit') || lowerText.includes('communication') || lowerText.includes('network')) {
    method = DETECTION_METHODS.network_traffic;
  } else if (lowerText.includes('circuit') || lowerText.includes('hardware') || lowerText.includes('sensor')) {
    method = DETECTION_METHODS.hardware_teardown;
  } else if (lowerText.includes('algorithm') || lowerText.includes('process') || lowerText.includes('calculate')) {
    method = detectabilityScore >= 7 ? DETECTION_METHODS.documentation_review : DETECTION_METHODS.reverse_engineering;
  }

  // Determine evidence source
  let evidenceSource = 'Technical analysis required';
  if (method.difficulty === 'easy') {
    evidenceSource = 'Public observation and documentation';
  } else if (method.difficulty === 'medium') {
    evidenceSource = 'Controlled testing environment';
  }

  return {
    element: elementText.substring(0, 150) + (elementText.length > 150 ? '...' : ''),
    detectionMethod: method.name + ' - ' + method.description,
    evidenceSource,
    difficulty: method.difficulty,
    automatable: method.automatable,
    notes: '',
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function extractClaimNumber(claimText: string): number {
  const match = claimText.match(/^(\d+)\./);
  return match ? parseInt(match[1]) : 1;
}

function determineClaimType(typeHint: string, claimText: string): 'method' | 'device' | 'system' | 'composition' {
  const lower = claimText.toLowerCase();
  const hint = typeHint.toLowerCase();

  if (hint.includes('method') || lower.includes('a method') || lower.includes('comprising the steps')) {
    return 'method';
  }
  if (hint.includes('device') || hint.includes('apparatus') || lower.includes('a device') || lower.includes('an apparatus')) {
    return 'device';
  }
  if (hint.includes('system') || lower.includes('a system')) {
    return 'system';
  }
  if (lower.includes('composition') || lower.includes('compound')) {
    return 'composition';
  }

  return 'method'; // Default
}

function validateDifficulty(diff: string): 'easy' | 'medium' | 'hard' {
  const lower = (diff || '').toLowerCase();
  if (lower === 'easy') return 'easy';
  if (lower === 'medium') return 'medium';
  if (lower === 'hard') return 'hard';
  return 'medium';
}

function generateInfringementStrategy(elements: ClaimElement[], claimType: string): string {
  const easyCount = elements.filter(e => e.difficulty === 'easy').length;
  const hardCount = elements.filter(e => e.difficulty === 'hard').length;
  const automatableCount = elements.filter(e => e.automatable).length;

  if (easyCount >= elements.length * 0.7) {
    return `Strong enforcement potential. ${automatableCount} of ${elements.length} elements can be detected automatically. Focus on building automated monitoring tools.`;
  }

  if (hardCount >= elements.length * 0.5) {
    return `Challenging enforcement. ${hardCount} elements require difficult evidence collection. Consider licensing approach over litigation.`;
  }

  return `Mixed enforcement difficulty. Start with easy-to-detect elements to build initial case, then pursue harder evidence through discovery.`;
}

function identifyPotentialTargets(claimText: string, claimType: string): string[] {
  const targets: string[] = [];
  const lower = claimText.toLowerCase();

  // Industry-based targeting
  if (lower.includes('machine learning') || lower.includes('neural network') || lower.includes('ai')) {
    targets.push('AI/ML companies', 'Cloud service providers', 'Tech giants');
  }
  if (lower.includes('mobile') || lower.includes('smartphone') || lower.includes('app')) {
    targets.push('Mobile app developers', 'App store publishers');
  }
  if (lower.includes('e-commerce') || lower.includes('payment') || lower.includes('transaction')) {
    targets.push('E-commerce platforms', 'Payment processors', 'Fintech companies');
  }
  if (lower.includes('healthcare') || lower.includes('medical') || lower.includes('diagnostic')) {
    targets.push('Healthcare technology companies', 'Medical device manufacturers');
  }
  if (lower.includes('automotive') || lower.includes('vehicle') || lower.includes('driving')) {
    targets.push('Automotive OEMs', 'Autonomous vehicle companies', 'Tier 1 suppliers');
  }

  if (targets.length === 0) {
    targets.push('Industry leaders in relevant technology space');
  }

  return targets.slice(0, 5);
}

function generateRecommendations(charts: ClaimChart[], summary: { easyElements: number; hardElements: number; automatableElements: number; averageDetectability: number }): string[] {
  const recommendations: string[] = [];

  if (summary.averageDetectability >= 8) {
    recommendations.push('Excellent detectability profile - consider active enforcement strategy');
    recommendations.push('Build automated monitoring tools for continuous infringement detection');
  } else if (summary.averageDetectability >= 6) {
    recommendations.push('Good detectability - focus on easy-to-prove elements first');
    recommendations.push('Consider strategic licensing program alongside selective enforcement');
  } else {
    recommendations.push('Low detectability - prioritize licensing over litigation');
    recommendations.push('Consider claim amendments to improve detectability in continuation applications');
  }

  if (summary.automatableElements >= summary.easyElements * 0.5) {
    recommendations.push(`${summary.automatableElements} elements can be monitored automatically - develop infringement monitoring system`);
  }

  if (summary.hardElements > summary.easyElements) {
    recommendations.push('Many elements require difficult evidence collection - budget for expert witnesses and technical consultants');
  }

  return recommendations;
}

// ============================================
// EXPORTS
// ============================================

export default {
  generateClaimChart,
  DETECTION_METHODS,
};
