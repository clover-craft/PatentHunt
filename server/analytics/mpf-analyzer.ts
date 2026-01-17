/**
 * Means-Plus-Function (MPF) Analyzer
 *
 * Detects 35 USC 112(f) triggering language in patent claims
 * and warns users about narrow interpretation risks.
 *
 * Key Terms That Trigger 112(f):
 * - "means for [function]"
 * - "step for [function]"
 * - "mechanism for [function]"
 * - "module for [function]"
 * - "unit for [function]"
 *
 * Consequence: Claim scope limited to specific structures
 * disclosed in specification + equivalents.
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface MPFElement {
  text: string;
  triggerTerm: string;
  function: string;
  position: number;
  risk: 'high' | 'medium' | 'low';
  recommendation: string;
}

export interface MPFAnalysisResult {
  hasMPFElements: boolean;
  mpfCount: number;
  elements: MPFElement[];
  overallRisk: 'high' | 'medium' | 'low' | 'none';
  summary: string;
  recommendations: string[];
  alternatives: { [triggerTerm: string]: string[] };
}

// ============================================
// TRIGGER TERMS
// ============================================

const MPF_TRIGGER_TERMS = [
  { term: 'means for', weight: 10, risk: 'high' as const },
  { term: 'step for', weight: 10, risk: 'high' as const },
  { term: 'mechanism for', weight: 8, risk: 'high' as const },
  { term: 'module for', weight: 7, risk: 'medium' as const },
  { term: 'unit for', weight: 6, risk: 'medium' as const },
  { term: 'device for', weight: 5, risk: 'medium' as const },
  { term: 'element for', weight: 4, risk: 'low' as const },
  { term: 'logic for', weight: 4, risk: 'low' as const },
  { term: 'circuitry for', weight: 3, risk: 'low' as const },
  { term: 'component for', weight: 3, risk: 'low' as const },
];

// Terms that NEGATE MPF interpretation (recite specific structure)
const STRUCTURE_TERMS = [
  'processor',
  'memory',
  'cpu',
  'gpu',
  'circuit',
  'transistor',
  'capacitor',
  'resistor',
  'sensor',
  'antenna',
  'display',
  'motor',
  'actuator',
  'server',
  'database',
  'api',
  'interface',
];

// Alternative phrasings to avoid MPF
const MPF_ALTERNATIVES: { [key: string]: string[] } = {
  'means for': [
    'a processor configured to',
    'circuitry configured to',
    'a module comprising [specific components] that',
    '[specific component] that performs',
  ],
  'step for': [
    'the step of [verb]ing',
    '[verb]ing the [object]',
    'executing instructions that',
  ],
  'mechanism for': [
    'a [specific mechanism type] configured to',
    'hardware that performs',
    'a system comprising [components] that',
  ],
  'module for': [
    'a software module comprising instructions that',
    'a hardware module including [components] that',
    'a processor-implemented component that',
  ],
  'unit for': [
    'a processing unit comprising',
    'a hardware unit including [specific parts] that',
    'circuitry configured to',
  ],
  'device for': [
    'an apparatus comprising [specific components]',
    'a device including a processor configured to',
    'hardware that performs',
  ],
};

// ============================================
// MAIN ANALYSIS FUNCTION
// ============================================

/**
 * Analyze claims for means-plus-function language
 */
export function analyzeMPF(claims: string | string[]): MPFAnalysisResult {
  const claimTexts = Array.isArray(claims) ? claims : [claims];
  const allElements: MPFElement[] = [];

  for (const claimText of claimTexts) {
    const elements = findMPFElements(claimText);
    allElements.push(...elements);
  }

  // Determine overall risk
  let overallRisk: 'high' | 'medium' | 'low' | 'none' = 'none';
  if (allElements.some(e => e.risk === 'high')) {
    overallRisk = 'high';
  } else if (allElements.some(e => e.risk === 'medium')) {
    overallRisk = 'medium';
  } else if (allElements.length > 0) {
    overallRisk = 'low';
  }

  // Generate summary
  const summary = generateSummary(allElements, overallRisk);

  // Generate recommendations
  const recommendations = generateRecommendations(allElements, overallRisk);

  // Collect alternatives for found trigger terms
  const alternatives: { [key: string]: string[] } = {};
  for (const element of allElements) {
    if (MPF_ALTERNATIVES[element.triggerTerm]) {
      alternatives[element.triggerTerm] = MPF_ALTERNATIVES[element.triggerTerm];
    }
  }

  return {
    hasMPFElements: allElements.length > 0,
    mpfCount: allElements.length,
    elements: allElements,
    overallRisk,
    summary,
    recommendations,
    alternatives,
  };
}

/**
 * Find MPF elements in a single claim
 */
function findMPFElements(claimText: string): MPFElement[] {
  const elements: MPFElement[] = [];
  const lowerText = claimText.toLowerCase();

  for (const trigger of MPF_TRIGGER_TERMS) {
    let position = 0;
    let searchStart = 0;

    while ((position = lowerText.indexOf(trigger.term, searchStart)) !== -1) {
      // Check if preceded by specific structure terms (negates MPF)
      const precedingText = lowerText.substring(Math.max(0, position - 50), position);
      const hasStructure = STRUCTURE_TERMS.some(s => precedingText.includes(s));

      if (!hasStructure) {
        // Extract the function being claimed
        const afterTrigger = claimText.substring(position + trigger.term.length, position + trigger.term.length + 100);
        const functionMatch = afterTrigger.match(/^\s*([^,;.]+)/);
        const functionText = functionMatch ? functionMatch[1].trim() : 'unspecified function';

        // Get surrounding context
        const contextStart = Math.max(0, position - 20);
        const contextEnd = Math.min(claimText.length, position + trigger.term.length + 80);
        const context = claimText.substring(contextStart, contextEnd);

        elements.push({
          text: context,
          triggerTerm: trigger.term,
          function: functionText,
          position,
          risk: trigger.risk,
          recommendation: generateElementRecommendation(trigger.term, functionText),
        });
      }

      searchStart = position + 1;
    }
  }

  return elements;
}

/**
 * Generate summary based on analysis
 */
function generateSummary(elements: MPFElement[], risk: 'high' | 'medium' | 'low' | 'none'): string {
  if (risk === 'none') {
    return 'No means-plus-function language detected. Claims use specific structural terminology.';
  }

  const highRiskCount = elements.filter(e => e.risk === 'high').length;
  const uniqueTriggers = Array.from(new Set(elements.map(e => e.triggerTerm)));

  if (risk === 'high') {
    return `CRITICAL: ${highRiskCount} high-risk MPF element(s) detected using "${uniqueTriggers.join('", "')}". ` +
      `These claims will be interpreted under 35 USC 112(f), limiting scope to structures disclosed in the specification and their equivalents. ` +
      `This significantly narrows claim scope and makes design-arounds easier.`;
  }

  if (risk === 'medium') {
    return `WARNING: ${elements.length} potential MPF element(s) detected. ` +
      `While not using the classic "means for" language, terms like "${uniqueTriggers.join('", "')}" ` +
      `may trigger 35 USC 112(f) interpretation depending on examiner and court interpretation.`;
  }

  return `NOTICE: ${elements.length} possible MPF element(s) detected using "${uniqueTriggers.join('", "')}". ` +
    `Low risk, but consider rewording for clarity.`;
}

/**
 * Generate recommendations
 */
function generateRecommendations(elements: MPFElement[], risk: 'high' | 'medium' | 'low' | 'none'): string[] {
  const recommendations: string[] = [];

  if (risk === 'none') {
    recommendations.push('No changes recommended - claims appear to use specific structural language');
    return recommendations;
  }

  if (risk === 'high' || risk === 'medium') {
    recommendations.push('IMMEDIATE: Rewrite claims to avoid means-plus-function language');
    recommendations.push('Replace functional language with specific structural elements');
    recommendations.push('Ensure specification discloses detailed structure for any remaining MPF elements');
  }

  // Specific recommendations for found elements
  const uniqueTriggers = Array.from(new Set(elements.map(e => e.triggerTerm)));
  for (const trigger of uniqueTriggers) {
    const alts = MPF_ALTERNATIVES[trigger];
    if (alts && alts.length > 0) {
      recommendations.push(`Replace "${trigger}" with: "${alts[0]}" or similar structural language`);
    }
  }

  recommendations.push('Consider adding dependent claims with specific structural limitations');
  recommendations.push('Ensure specification has detailed description of any structures corresponding to functional elements');

  return recommendations;
}

/**
 * Generate recommendation for specific element
 */
function generateElementRecommendation(triggerTerm: string, functionText: string): string {
  const alts = MPF_ALTERNATIVES[triggerTerm];

  if (alts && alts.length > 0) {
    return `Replace "${triggerTerm} ${functionText}" with specific structure, e.g., "${alts[0]} ${functionText}"`;
  }

  return `Rewrite to include specific structural elements that perform the function of ${functionText}`;
}

/**
 * Quick check - returns true if any MPF language found
 */
export function hasMPFLanguage(claimText: string): boolean {
  const lowerText = claimText.toLowerCase();
  return MPF_TRIGGER_TERMS.some(trigger => lowerText.includes(trigger.term));
}

/**
 * Get suggested rewrites for a claim
 */
export function suggestMPFRewrites(claimText: string): string[] {
  const analysis = analyzeMPF(claimText);
  const suggestions: string[] = [];

  for (const element of analysis.elements) {
    const alts = MPF_ALTERNATIVES[element.triggerTerm];
    if (alts) {
      for (const alt of alts.slice(0, 2)) {
        const rewritten = claimText.replace(
          new RegExp(element.triggerTerm, 'gi'),
          alt
        );
        suggestions.push(rewritten);
      }
    }
  }

  return suggestions.slice(0, 3);
}

// ============================================
// EXPORTS
// ============================================

export default {
  analyzeMPF,
  hasMPFLanguage,
  suggestMPFRewrites,
  MPF_TRIGGER_TERMS,
  MPF_ALTERNATIVES,
};
