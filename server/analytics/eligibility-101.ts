/**
 * Section 101 Eligibility Checker
 *
 * Analyzes patent claims for 35 USC 101 subject matter eligibility risks.
 * Critical for software, AI, and business method patents post-Alice/Mayo.
 *
 * Alice Corp. v. CLS Bank (2014): Abstract ideas implemented on generic computers
 * Mayo Collaborative Services v. Prometheus (2012): Laws of nature/natural phenomena
 *
 * Two-Step Alice/Mayo Framework:
 * Step 1: Is the claim directed to a judicial exception (abstract idea, law of nature, natural phenomenon)?
 * Step 2A: If yes, does it recite additional elements that amount to "significantly more"?
 */

import OpenAI from "openai";

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface EligibilityInput {
  title: string;
  claims: string[];
  abstract: string;
  industry: string;
  subdomain?: string;
  problem?: string;
  solution?: string;
}

export interface EligibilityResult {
  // Overall assessment
  overallRisk: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-100 (higher = safer from 101 rejection)

  // Alice/Mayo two-step analysis
  aliceMayoAnalysis: {
    step1DirectedToException: boolean;
    step1ExceptionType: 'abstract_idea' | 'law_of_nature' | 'natural_phenomenon' | 'none';
    step1Reasoning: string;
    step2SignificantlyMore: boolean;
    step2Elements: string[];
    step2Reasoning: string;
  };

  // Individual checks
  checks: {
    technicalImprovement: { passes: boolean; reasoning: string };
    practicalApplication: { passes: boolean; reasoning: string };
    notAbstractIdea: { passes: boolean; reasoning: string };
    machineOrTransformation: { passes: boolean; reasoning: string };
    specificImplementation: { passes: boolean; reasoning: string };
    notMentalProcess: { passes: boolean; reasoning: string };
    notMathFormula: { passes: boolean; reasoning: string };
    notBusinessMethod: { passes: boolean; reasoning: string };
  };

  // Claim-level analysis
  claimAnalysis: {
    claimNumber: number;
    claimText: string;
    risk: 'low' | 'medium' | 'high' | 'critical';
    issues: string[];
    suggestions: string[];
  }[];

  // Recommendations
  recommendations: string[];
  riskFactors: string[];

  // Metadata
  analysisVersion: string;
  analyzedAt: string;
}

// ============================================
// CONSTANTS
// ============================================

const ANALYSIS_VERSION = '1.0.0';

// High-risk industries for 101 rejections
const HIGH_RISK_INDUSTRIES = [
  'software',
  'artificial intelligence',
  'ai',
  'machine learning',
  'fintech',
  'finance',
  'business method',
  'e-commerce',
  'data processing',
  'blockchain',
  'cryptocurrency',
];

// Keywords that trigger abstract idea concerns
const ABSTRACT_IDEA_TRIGGERS = [
  'method for',
  'system for processing',
  'computer-implemented',
  'data processing',
  'algorithm',
  'calculating',
  'determining',
  'analyzing',
  'organizing information',
  'collecting data',
  'comparing',
  'mathematical',
  'economic practice',
  'commercial interaction',
  'managing',
  'mitigating risk',
];

// Keywords that suggest technical improvement (safer)
const TECHNICAL_IMPROVEMENT_INDICATORS = [
  'processor',
  'memory',
  'circuit',
  'sensor',
  'hardware',
  'specific structure',
  'reducing latency',
  'improving efficiency',
  'faster processing',
  'reduced memory',
  'novel architecture',
  'physical transformation',
  'electrical signal',
  'mechanical',
  'chemical process',
];

// ============================================
// QUICK ANALYSIS (No AI required)
// ============================================

/**
 * Quick heuristic-based 101 risk assessment
 * Use this for fast screening before full AI analysis
 */
export function quickEligibilityCheck(input: EligibilityInput): {
  preliminaryRisk: 'low' | 'medium' | 'high';
  flaggedIssues: string[];
} {
  const flaggedIssues: string[] = [];
  let riskScore = 0;

  const industryLower = input.industry.toLowerCase();
  const claimsText = input.claims.join(' ').toLowerCase();
  const titleLower = input.title.toLowerCase();

  // Check if high-risk industry
  for (const highRisk of HIGH_RISK_INDUSTRIES) {
    if (industryLower.includes(highRisk)) {
      riskScore += 20;
      flaggedIssues.push(`High-risk industry: ${highRisk}`);
      break;
    }
  }

  // Check for abstract idea triggers in claims
  let triggerCount = 0;
  for (const trigger of ABSTRACT_IDEA_TRIGGERS) {
    if (claimsText.includes(trigger)) {
      triggerCount++;
    }
  }
  if (triggerCount >= 3) {
    riskScore += 25;
    flaggedIssues.push(`Multiple abstract idea indicators found (${triggerCount})`);
  } else if (triggerCount >= 1) {
    riskScore += 10;
    flaggedIssues.push(`Abstract idea indicator: ${ABSTRACT_IDEA_TRIGGERS.find(t => claimsText.includes(t))}`);
  }

  // Check for technical improvement indicators (reduces risk)
  let techCount = 0;
  for (const tech of TECHNICAL_IMPROVEMENT_INDICATORS) {
    if (claimsText.includes(tech)) {
      techCount++;
    }
  }
  if (techCount >= 3) {
    riskScore -= 20;
    flaggedIssues.push(`Strong technical grounding (${techCount} technical elements)`);
  } else if (techCount === 0) {
    riskScore += 15;
    flaggedIssues.push('No specific technical implementation details in claims');
  }

  // Check for "computer-implemented" without specifics
  if (claimsText.includes('computer-implemented') || claimsText.includes('computer readable medium')) {
    if (!claimsText.includes('processor') && !claimsText.includes('memory') && !claimsText.includes('circuit')) {
      riskScore += 20;
      flaggedIssues.push('Generic computer implementation without specific hardware');
    }
  }

  // Check for pure data manipulation
  if (claimsText.includes('receiving data') && claimsText.includes('processing') && claimsText.includes('outputting')) {
    if (!claimsText.includes('transform') && !claimsText.includes('physical')) {
      riskScore += 15;
      flaggedIssues.push('Claims describe generic data manipulation flow');
    }
  }

  // Determine preliminary risk level
  let preliminaryRisk: 'low' | 'medium' | 'high';
  if (riskScore >= 50) {
    preliminaryRisk = 'high';
  } else if (riskScore >= 25) {
    preliminaryRisk = 'medium';
  } else {
    preliminaryRisk = 'low';
  }

  return { preliminaryRisk, flaggedIssues };
}

// ============================================
// AI-POWERED ANALYSIS
// ============================================

/**
 * Full AI-powered 101 eligibility analysis
 */
export async function analyzeEligibility(
  input: EligibilityInput,
  openaiClient?: OpenAI
): Promise<EligibilityResult> {
  // First do quick check
  const quickCheck = quickEligibilityCheck(input);

  // If no OpenAI client, return heuristic-based result
  if (!openaiClient) {
    return buildHeuristicResult(input, quickCheck);
  }

  const prompt = buildAnalysisPrompt(input);

  try {
    const response = await openaiClient.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert USPTO patent examiner specializing in 35 USC 101 subject matter eligibility analysis.
You have deep knowledge of Alice Corp. v. CLS Bank, Mayo v. Prometheus, and the USPTO's 2019 Revised Patent Subject Matter Eligibility Guidance.
Analyze patents using the two-step Alice/Mayo framework rigorously.
Respond only with valid JSON in the exact format requested.`
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 4096,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const parsed = JSON.parse(content);
    return formatAIResponse(parsed, input);

  } catch (error) {
    console.error("Error in 101 eligibility analysis:", error);
    // Fall back to heuristic result
    return buildHeuristicResult(input, quickCheck);
  }
}

/**
 * Build the AI analysis prompt
 */
function buildAnalysisPrompt(input: EligibilityInput): string {
  return `Analyze the following patent for 35 USC 101 subject matter eligibility:

TITLE: ${input.title}
INDUSTRY: ${input.industry}
SUBDOMAIN: ${input.subdomain || 'Not specified'}

CLAIMS:
${input.claims.map((c, i) => `Claim ${i + 1}: ${c}`).join('\n')}

ABSTRACT:
${input.abstract}

PROBLEM ADDRESSED:
${input.problem || 'Not specified'}

PROPOSED SOLUTION:
${input.solution || 'Not specified'}

Perform a complete Alice/Mayo two-step analysis:

STEP 1: Determine if the claims are directed to a judicial exception:
- Abstract idea (fundamental economic practice, method of organizing human activity, mathematical concept, mental process)
- Law of nature
- Natural phenomenon

STEP 2: If directed to an exception, determine if additional elements provide "significantly more":
- Improvements to computer functionality
- Improvements to another technology/technical field
- Applying the exception with a particular machine
- Transforming an article to a different state or thing
- Other meaningful limitations beyond linking to technological environment

Return JSON with this exact structure:
{
  "overallRisk": "low" | "medium" | "high" | "critical",
  "score": <0-100, higher is safer>,
  "aliceMayoAnalysis": {
    "step1DirectedToException": <boolean>,
    "step1ExceptionType": "abstract_idea" | "law_of_nature" | "natural_phenomenon" | "none",
    "step1Reasoning": "<2-3 sentences explaining Step 1 conclusion>",
    "step2SignificantlyMore": <boolean>,
    "step2Elements": ["<element 1>", "<element 2>"],
    "step2Reasoning": "<2-3 sentences explaining Step 2 conclusion>"
  },
  "checks": {
    "technicalImprovement": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "practicalApplication": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "notAbstractIdea": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "machineOrTransformation": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "specificImplementation": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "notMentalProcess": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "notMathFormula": { "passes": <boolean>, "reasoning": "<1 sentence>" },
    "notBusinessMethod": { "passes": <boolean>, "reasoning": "<1 sentence>" }
  },
  "claimAnalysis": [
    {
      "claimNumber": 1,
      "risk": "low" | "medium" | "high" | "critical",
      "issues": ["<issue 1>", "<issue 2>"],
      "suggestions": ["<suggestion 1>", "<suggestion 2>"]
    }
  ],
  "recommendations": ["<recommendation 1>", "<recommendation 2>", "<recommendation 3>"],
  "riskFactors": ["<risk factor 1>", "<risk factor 2>"]
}

Be thorough but concise. Focus on actionable guidance for improving 101 eligibility.`;
}

/**
 * Build heuristic-based result when AI is unavailable
 */
function buildHeuristicResult(
  input: EligibilityInput,
  quickCheck: { preliminaryRisk: 'low' | 'medium' | 'high'; flaggedIssues: string[] }
): EligibilityResult {
  const riskMap = { low: 80, medium: 50, high: 25 };
  const score = riskMap[quickCheck.preliminaryRisk];

  // Determine overall risk (add 'critical' for very high-risk scenarios)
  let overallRisk: EligibilityResult['overallRisk'] = quickCheck.preliminaryRisk;
  if (quickCheck.flaggedIssues.length >= 4 && quickCheck.preliminaryRisk === 'high') {
    overallRisk = 'critical';
  }

  return {
    overallRisk,
    score,
    aliceMayoAnalysis: {
      step1DirectedToException: quickCheck.preliminaryRisk !== 'low',
      step1ExceptionType: quickCheck.preliminaryRisk === 'low' ? 'none' : 'abstract_idea',
      step1Reasoning: 'Heuristic analysis based on claim language patterns. Full AI analysis recommended.',
      step2SignificantlyMore: quickCheck.preliminaryRisk === 'low',
      step2Elements: [],
      step2Reasoning: 'Unable to perform detailed Step 2 analysis without AI. Manual review recommended.',
    },
    checks: {
      technicalImprovement: { passes: score >= 60, reasoning: 'Based on technical keyword analysis' },
      practicalApplication: { passes: score >= 50, reasoning: 'Requires manual review' },
      notAbstractIdea: { passes: score >= 70, reasoning: 'Based on claim language patterns' },
      machineOrTransformation: { passes: score >= 60, reasoning: 'Based on hardware keyword presence' },
      specificImplementation: { passes: score >= 50, reasoning: 'Requires detailed claim review' },
      notMentalProcess: { passes: true, reasoning: 'Default assumption - verify manually' },
      notMathFormula: { passes: true, reasoning: 'Default assumption - verify manually' },
      notBusinessMethod: { passes: !input.industry.toLowerCase().includes('business'), reasoning: 'Based on industry classification' },
    },
    claimAnalysis: input.claims.map((claim, i) => ({
      claimNumber: i + 1,
      claimText: claim.substring(0, 100) + (claim.length > 100 ? '...' : ''),
      risk: quickCheck.preliminaryRisk,
      issues: quickCheck.flaggedIssues.slice(0, 2),
      suggestions: ['Consider adding specific technical implementation details', 'Tie claims to particular machine or transformation'],
    })),
    recommendations: [
      'Request full AI-powered 101 analysis for detailed guidance',
      'Consider adding specific hardware or technical implementation details',
      'Ensure claims recite concrete steps, not abstract concepts',
      'Consult a patent attorney for high-risk applications',
    ],
    riskFactors: quickCheck.flaggedIssues,
    analysisVersion: ANALYSIS_VERSION,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Format AI response into standard result structure
 */
function formatAIResponse(parsed: any, input: EligibilityInput): EligibilityResult {
  return {
    overallRisk: parsed.overallRisk || 'medium',
    score: parsed.score || 50,
    aliceMayoAnalysis: parsed.aliceMayoAnalysis || {
      step1DirectedToException: true,
      step1ExceptionType: 'abstract_idea',
      step1Reasoning: 'Analysis incomplete',
      step2SignificantlyMore: false,
      step2Elements: [],
      step2Reasoning: 'Analysis incomplete',
    },
    checks: parsed.checks || {
      technicalImprovement: { passes: false, reasoning: 'Not analyzed' },
      practicalApplication: { passes: false, reasoning: 'Not analyzed' },
      notAbstractIdea: { passes: false, reasoning: 'Not analyzed' },
      machineOrTransformation: { passes: false, reasoning: 'Not analyzed' },
      specificImplementation: { passes: false, reasoning: 'Not analyzed' },
      notMentalProcess: { passes: true, reasoning: 'Not analyzed' },
      notMathFormula: { passes: true, reasoning: 'Not analyzed' },
      notBusinessMethod: { passes: true, reasoning: 'Not analyzed' },
    },
    claimAnalysis: parsed.claimAnalysis || input.claims.map((c, i) => ({
      claimNumber: i + 1,
      claimText: c.substring(0, 100),
      risk: 'medium' as const,
      issues: [],
      suggestions: [],
    })),
    recommendations: parsed.recommendations || [],
    riskFactors: parsed.riskFactors || [],
    analysisVersion: ANALYSIS_VERSION,
    analyzedAt: new Date().toISOString(),
  };
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get risk level color for UI display
 */
export function getRiskColor(risk: EligibilityResult['overallRisk']): string {
  switch (risk) {
    case 'low': return 'green';
    case 'medium': return 'yellow';
    case 'high': return 'orange';
    case 'critical': return 'red';
    default: return 'gray';
  }
}

/**
 * Get risk level description for user
 */
export function getRiskDescription(risk: EligibilityResult['overallRisk']): string {
  switch (risk) {
    case 'low':
      return 'Low 101 rejection risk. Claims appear to recite patent-eligible subject matter.';
    case 'medium':
      return 'Moderate 101 rejection risk. Consider strengthening technical implementation details.';
    case 'high':
      return 'High 101 rejection risk. Claims may face Alice/Mayo rejection. Significant revisions recommended.';
    case 'critical':
      return 'Critical 101 rejection risk. Claims very likely to be rejected under Alice/Mayo. Major restructuring required.';
    default:
      return 'Risk level unknown.';
  }
}

/**
 * Check if industry is high-risk for 101
 */
export function isHighRiskIndustry(industry: string): boolean {
  const industryLower = industry.toLowerCase();
  return HIGH_RISK_INDUSTRIES.some(hr => industryLower.includes(hr));
}

export default {
  analyzeEligibility,
  quickEligibilityCheck,
  getRiskColor,
  getRiskDescription,
  isHighRiskIndustry,
};
