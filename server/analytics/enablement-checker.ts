/**
 * Enablement & Written Description Checker
 *
 * Analyzes patent applications for 35 USC 112(a) compliance:
 * - Enablement: Would a PHOSITA be able to make/use the invention?
 * - Written Description: Does the spec show possession of the claimed invention?
 * - Best Mode: Is the best mode disclosed? (no longer enforced but good practice)
 *
 * PHOSITA = Person Having Ordinary Skill In The Art
 */

import OpenAI from "openai";

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface EnablementInput {
  title: string;
  claims: string[];
  specification: string; // Detailed description
  abstract: string;
  industry: string;
  hasWorkingExamples?: boolean;
  hasSourceCode?: boolean;
  hasExperimentalData?: boolean;
}

export interface EnablementCheckItem {
  item: string;
  status: 'pass' | 'warn' | 'fail';
  finding: string;
  suggestion?: string;
}

export interface EnablementResult {
  // Overall assessment
  passes: boolean;
  score: number; // 0-100
  confidence: 'high' | 'medium' | 'low';

  // Individual checks
  enablementChecks: EnablementCheckItem[];
  writtenDescriptionChecks: EnablementCheckItem[];
  bestModeChecks: EnablementCheckItem[];

  // Wands factors (enablement analysis)
  wandsFactors: {
    factor: string;
    assessment: 'favorable' | 'neutral' | 'unfavorable';
    reasoning: string;
  }[];

  // Summary
  summary: string;
  recommendations: string[];
  riskAreas: string[];

  // Metadata
  analysisVersion: string;
  analyzedAt: string;
}

// ============================================
// WANDS FACTORS
// ============================================

/**
 * In re Wands (Fed. Cir. 1988) established 8 factors for enablement:
 */
const WANDS_FACTORS = [
  {
    id: 'breadth',
    name: 'Breadth of Claims',
    question: 'How broad are the claims relative to the disclosure?',
  },
  {
    id: 'nature',
    name: 'Nature of the Invention',
    question: 'Is this a predictable or unpredictable art?',
  },
  {
    id: 'state_of_art',
    name: 'State of the Prior Art',
    question: 'How mature is the technology?',
  },
  {
    id: 'skill_level',
    name: 'Level of Ordinary Skill',
    question: 'What level of skill would a PHOSITA have?',
  },
  {
    id: 'predictability',
    name: 'Level of Predictability',
    question: 'How predictable are results in this field?',
  },
  {
    id: 'guidance',
    name: 'Amount of Direction/Guidance',
    question: 'How much guidance does the specification provide?',
  },
  {
    id: 'examples',
    name: 'Working Examples',
    question: 'Are there sufficient working examples?',
  },
  {
    id: 'experimentation',
    name: 'Quantity of Experimentation',
    question: 'How much experimentation would be needed to practice the full scope?',
  },
];

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Analyze patent for enablement and written description compliance
 */
export async function checkEnablement(
  input: EnablementInput,
  openaiClient?: OpenAI
): Promise<EnablementResult> {
  // Run heuristic checks
  const enablementChecks = runEnablementChecks(input);
  const writtenDescriptionChecks = runWrittenDescriptionChecks(input);
  const bestModeChecks = runBestModeChecks(input);

  // Assess Wands factors
  const wandsFactors = assessWandsFactors(input);

  // Calculate overall score
  const allChecks = [...enablementChecks, ...writtenDescriptionChecks];
  const passCount = allChecks.filter(c => c.status === 'pass').length;
  const warnCount = allChecks.filter(c => c.status === 'warn').length;
  const failCount = allChecks.filter(c => c.status === 'fail').length;

  const score = Math.round(((passCount * 100) + (warnCount * 50)) / allChecks.length);
  const passes = score >= 70 && failCount === 0;

  // Determine confidence
  let confidence: 'high' | 'medium' | 'low' = 'medium';
  if (input.specification.length > 5000 && input.hasWorkingExamples) {
    confidence = 'high';
  } else if (input.specification.length < 1000) {
    confidence = 'low';
  }

  // Generate summary
  const summary = generateSummary(passes, score, enablementChecks, writtenDescriptionChecks);

  // Generate recommendations
  const recommendations = generateRecommendations(enablementChecks, writtenDescriptionChecks, bestModeChecks);

  // Identify risk areas
  const riskAreas = [
    ...enablementChecks.filter(c => c.status === 'fail').map(c => c.item),
    ...writtenDescriptionChecks.filter(c => c.status === 'fail').map(c => c.item),
  ];

  return {
    passes,
    score,
    confidence,
    enablementChecks,
    writtenDescriptionChecks,
    bestModeChecks,
    wandsFactors,
    summary,
    recommendations,
    riskAreas,
    analysisVersion: '1.0.0',
    analyzedAt: new Date().toISOString(),
  };
}

// ============================================
// CHECK FUNCTIONS
// ============================================

function runEnablementChecks(input: EnablementInput): EnablementCheckItem[] {
  const checks: EnablementCheckItem[] = [];
  const specLower = input.specification.toLowerCase();
  const claimsText = input.claims.join(' ').toLowerCase();

  // Check 1: Specification length
  if (input.specification.length >= 5000) {
    checks.push({
      item: 'Specification Detail Level',
      status: 'pass',
      finding: 'Specification provides substantial detail for enablement.',
    });
  } else if (input.specification.length >= 2000) {
    checks.push({
      item: 'Specification Detail Level',
      status: 'warn',
      finding: 'Specification is moderately detailed. Consider adding more implementation details.',
      suggestion: 'Expand detailed description with specific parameters, alternatives, and examples.',
    });
  } else {
    checks.push({
      item: 'Specification Detail Level',
      status: 'fail',
      finding: 'Specification may be too brief to enable the full claim scope.',
      suggestion: 'Significantly expand the detailed description with step-by-step implementation guidance.',
    });
  }

  // Check 2: Working examples
  if (input.hasWorkingExamples || specLower.includes('example') || specLower.includes('embodiment')) {
    const exampleCount = (specLower.match(/example|embodiment|implementation/g) || []).length;
    if (exampleCount >= 3) {
      checks.push({
        item: 'Working Examples',
        status: 'pass',
        finding: `Multiple examples/embodiments described (${exampleCount} found).`,
      });
    } else {
      checks.push({
        item: 'Working Examples',
        status: 'warn',
        finding: 'Limited examples found. More embodiments would strengthen enablement.',
        suggestion: 'Add at least 2-3 detailed working examples with specific parameters.',
      });
    }
  } else {
    checks.push({
      item: 'Working Examples',
      status: 'fail',
      finding: 'No clear working examples found in specification.',
      suggestion: 'Add concrete working examples showing how to make and use the invention.',
    });
  }

  // Check 3: Technical parameters
  const hasParameters = specLower.includes('range') ||
    specLower.includes('approximately') ||
    specLower.includes('between') ||
    /\d+\s*(to|and|-)\s*\d+/.test(specLower);

  if (hasParameters) {
    checks.push({
      item: 'Technical Parameters',
      status: 'pass',
      finding: 'Specification includes specific technical parameters and ranges.',
    });
  } else {
    checks.push({
      item: 'Technical Parameters',
      status: 'warn',
      finding: 'Limited specific parameters found.',
      suggestion: 'Add numerical ranges, thresholds, and specific values where applicable.',
    });
  }

  // Check 4: Step-by-step guidance
  const hasSteps = specLower.includes('first') && specLower.includes('then') ||
    specLower.includes('step 1') || specLower.includes('step (a)') ||
    /\(\d\)|\(a\)/.test(specLower);

  if (hasSteps) {
    checks.push({
      item: 'Step-by-Step Guidance',
      status: 'pass',
      finding: 'Specification provides sequential implementation guidance.',
    });
  } else {
    checks.push({
      item: 'Step-by-Step Guidance',
      status: 'warn',
      finding: 'No clear step-by-step instructions found.',
      suggestion: 'Add numbered steps or sequential instructions for implementing the invention.',
    });
  }

  // Check 5: Claim scope vs. disclosure
  const claimBreadth = estimateClaimBreadth(input.claims);
  if (claimBreadth === 'narrow' || (claimBreadth === 'moderate' && input.specification.length > 3000)) {
    checks.push({
      item: 'Claim Scope Balance',
      status: 'pass',
      finding: 'Claim scope appears commensurate with disclosure.',
    });
  } else if (claimBreadth === 'broad' && input.specification.length < 5000) {
    checks.push({
      item: 'Claim Scope Balance',
      status: 'warn',
      finding: 'Broad claims may exceed disclosure scope.',
      suggestion: 'Either narrow claims or expand specification to cover full claim scope.',
    });
  }

  return checks;
}

function runWrittenDescriptionChecks(input: EnablementInput): EnablementCheckItem[] {
  const checks: EnablementCheckItem[] = [];
  const specLower = input.specification.toLowerCase();

  // Check 1: Possession of the invention
  const claimTerms = extractKeyTerms(input.claims.join(' '));
  const specTerms = extractKeyTerms(input.specification);
  const overlap = claimTerms.filter(t => specTerms.includes(t)).length / claimTerms.length;

  if (overlap >= 0.8) {
    checks.push({
      item: 'Possession of Claimed Subject Matter',
      status: 'pass',
      finding: 'Specification adequately describes all claimed elements.',
    });
  } else if (overlap >= 0.5) {
    checks.push({
      item: 'Possession of Claimed Subject Matter',
      status: 'warn',
      finding: 'Some claimed elements may lack adequate description.',
      suggestion: 'Ensure all claim terms and elements are fully described in specification.',
    });
  } else {
    checks.push({
      item: 'Possession of Claimed Subject Matter',
      status: 'fail',
      finding: 'Significant claim elements appear unsupported by specification.',
      suggestion: 'Add detailed description for all claimed elements to show possession.',
    });
  }

  // Check 2: Structural description
  const hasStructure = specLower.includes('comprises') ||
    specLower.includes('includes') ||
    specLower.includes('component') ||
    specLower.includes('module') ||
    specLower.includes('unit');

  if (hasStructure) {
    checks.push({
      item: 'Structural Description',
      status: 'pass',
      finding: 'Specification describes structural elements of the invention.',
    });
  } else {
    checks.push({
      item: 'Structural Description',
      status: 'warn',
      finding: 'Limited structural description found.',
      suggestion: 'Add description of physical/logical structure and component relationships.',
    });
  }

  // Check 3: Algorithm description (for software)
  if (input.industry.toLowerCase().includes('software') ||
      input.industry.toLowerCase().includes('ai') ||
      input.industry.toLowerCase().includes('computer')) {
    const hasAlgorithm = specLower.includes('algorithm') ||
      specLower.includes('pseudocode') ||
      specLower.includes('flowchart') ||
      specLower.includes('if ') ||
      specLower.includes('loop') ||
      input.hasSourceCode;

    if (hasAlgorithm || input.hasSourceCode) {
      checks.push({
        item: 'Algorithm/Software Description',
        status: 'pass',
        finding: 'Software implementation adequately described.',
      });
    } else {
      checks.push({
        item: 'Algorithm/Software Description',
        status: 'warn',
        finding: 'Software-related claims may need more algorithmic detail.',
        suggestion: 'Add flowcharts, pseudocode, or detailed algorithm steps.',
      });
    }
  }

  return checks;
}

function runBestModeChecks(input: EnablementInput): EnablementCheckItem[] {
  const checks: EnablementCheckItem[] = [];
  const specLower = input.specification.toLowerCase();

  // Note: Best mode is no longer a basis for invalidity (AIA 2011)
  // but is still a requirement and good practice

  // Check for preferred embodiment
  const hasPreferred = specLower.includes('preferred') ||
    specLower.includes('best') ||
    specLower.includes('optimal') ||
    specLower.includes('recommended');

  if (hasPreferred) {
    checks.push({
      item: 'Best Mode Disclosure',
      status: 'pass',
      finding: 'Specification indicates preferred/best implementation.',
    });
  } else {
    checks.push({
      item: 'Best Mode Disclosure',
      status: 'warn',
      finding: 'No explicit best mode identified. Consider adding preferred embodiment.',
      suggestion: 'Add section describing the currently preferred implementation.',
    });
  }

  return checks;
}

function assessWandsFactors(input: EnablementInput): EnablementResult['wandsFactors'] {
  const factors: EnablementResult['wandsFactors'] = [];
  const specLength = input.specification.length;

  // Factor 1: Breadth of claims
  const breadth = estimateClaimBreadth(input.claims);
  factors.push({
    factor: 'Breadth of Claims',
    assessment: breadth === 'narrow' ? 'favorable' : breadth === 'moderate' ? 'neutral' : 'unfavorable',
    reasoning: breadth === 'narrow'
      ? 'Claims are reasonably narrow, reducing enablement burden.'
      : breadth === 'broad'
        ? 'Broad claims increase enablement burden - ensure full scope is enabled.'
        : 'Claims have moderate scope.',
  });

  // Factor 2: Nature of the invention
  const isUnpredictable = ['biotech', 'pharma', 'chemical', 'drug'].some(
    t => input.industry.toLowerCase().includes(t)
  );
  factors.push({
    factor: 'Nature of the Invention',
    assessment: isUnpredictable ? 'unfavorable' : 'favorable',
    reasoning: isUnpredictable
      ? 'Unpredictable art (biotech/chemical) requires more detailed enablement.'
      : 'Predictable art (software/mechanical) has lower enablement burden.',
  });

  // Factor 3: Amount of direction
  factors.push({
    factor: 'Amount of Direction/Guidance',
    assessment: specLength > 5000 ? 'favorable' : specLength > 2000 ? 'neutral' : 'unfavorable',
    reasoning: specLength > 5000
      ? 'Specification provides substantial guidance.'
      : specLength > 2000
        ? 'Moderate guidance provided.'
        : 'Limited guidance may require undue experimentation.',
  });

  // Factor 4: Working examples
  factors.push({
    factor: 'Working Examples',
    assessment: input.hasWorkingExamples ? 'favorable' : 'neutral',
    reasoning: input.hasWorkingExamples
      ? 'Working examples demonstrate enablement.'
      : 'Adding working examples would strengthen enablement.',
  });

  return factors;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function estimateClaimBreadth(claims: string[]): 'narrow' | 'moderate' | 'broad' {
  const claimText = claims.join(' ').toLowerCase();
  const wordCount = claimText.split(/\s+/).length;

  // Broad indicators
  const broadTerms = ['any', 'all', 'every', 'plurality of', 'one or more', 'at least one'];
  const broadCount = broadTerms.filter(t => claimText.includes(t)).length;

  // Narrow indicators
  const narrowTerms = ['specific', 'particular', 'exactly', 'consisting of', 'only'];
  const narrowCount = narrowTerms.filter(t => claimText.includes(t)).length;

  if (broadCount >= 3 || wordCount < 50) return 'broad';
  if (narrowCount >= 2 || wordCount > 200) return 'narrow';
  return 'moderate';
}

function extractKeyTerms(text: string): string[] {
  const words = text.toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 4);

  // Remove common words
  const stopWords = ['the', 'and', 'for', 'with', 'that', 'this', 'from', 'which', 'wherein', 'comprising', 'method', 'system', 'device'];
  return Array.from(new Set(words.filter(w => !stopWords.includes(w))));
}

function generateSummary(
  passes: boolean,
  score: number,
  enablementChecks: EnablementCheckItem[],
  writtenDescriptionChecks: EnablementCheckItem[]
): string {
  const failCount = [...enablementChecks, ...writtenDescriptionChecks].filter(c => c.status === 'fail').length;
  const warnCount = [...enablementChecks, ...writtenDescriptionChecks].filter(c => c.status === 'warn').length;

  if (passes && score >= 85) {
    return 'Strong enablement and written description support. Specification adequately discloses how to make and use the claimed invention.';
  }

  if (passes) {
    return `Acceptable enablement with ${warnCount} area(s) for improvement. Consider strengthening specification before filing.`;
  }

  return `Enablement concerns detected. ${failCount} issue(s) should be addressed before filing to avoid 112(a) rejection.`;
}

function generateRecommendations(
  enablementChecks: EnablementCheckItem[],
  writtenDescriptionChecks: EnablementCheckItem[],
  bestModeChecks: EnablementCheckItem[]
): string[] {
  const recommendations: string[] = [];
  const allChecks = [...enablementChecks, ...writtenDescriptionChecks, ...bestModeChecks];

  for (const check of allChecks) {
    if (check.status !== 'pass' && check.suggestion) {
      recommendations.push(check.suggestion);
    }
  }

  // Add general recommendations
  if (recommendations.length === 0) {
    recommendations.push('Specification appears adequate. Consider review by patent counsel before filing.');
  }

  return recommendations.slice(0, 5);
}

// ============================================
// EXPORTS
// ============================================

export default {
  checkEnablement,
  WANDS_FACTORS,
};
