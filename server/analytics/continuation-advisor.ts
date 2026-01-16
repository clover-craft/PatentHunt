/**
 * Continuation Strategy Advisor
 *
 * Recommends continuation vs divisional vs CIP filings,
 * tracks patent term implications, and calculates
 * terminal disclaimer consequences.
 *
 * Key Concepts:
 * - Continuation: Same disclosure, new claims
 * - Divisional: Separate invention from restriction requirement
 * - CIP: Continuation-in-part with new matter
 * - Patent Term: 20 years from earliest nonprovisional filing
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ContinuationInput {
  parentApplicationNumber: string;
  parentFilingDate: string; // Nonprovisional filing date
  parentType: 'provisional' | 'nonprovisional' | 'pct';
  restrictionRequirementReceived?: boolean;
  newMatterToAdd?: boolean;
  claimsAllowed?: boolean;
  currentClaimsFocus?: string;
  desiredClaimsFocus?: string;
  patentGranted?: boolean;
  grantDate?: string;
}

export interface ContinuationType {
  type: 'continuation' | 'divisional' | 'cip' | 'none';
  shortName: string;
  description: string;
  requirements: string[];
  advantages: string[];
  disadvantages: string[];
  patentTermImpact: string;
  terminalDisclaimerRequired: boolean;
}

export interface ContinuationRecommendation {
  recommendedType: ContinuationType;
  alternativeTypes: ContinuationType[];

  patentTerm: {
    parentExpirationDate: string;
    continuationExpirationDate: string;
    yearsRemaining: number;
    termAdjustmentPossible: boolean;
  };

  terminalDisclaimer: {
    required: boolean;
    reason?: string;
    consequence: string;
    commonOwnershipRequired: boolean;
  };

  timing: {
    mustFileWhilePending: boolean;
    parentStatus: 'pending' | 'granted' | 'abandoned';
    deadline?: string;
    daysRemaining?: number;
  };

  costEstimate: {
    filingFees: number;
    attorneyFees: number;
    idsRequirement: boolean;
    total: number;
  };

  recommendations: string[];
  warnings: string[];
}

// ============================================
// CONTINUATION TYPE DEFINITIONS
// ============================================

const CONTINUATION_TYPES: { [key: string]: ContinuationType } = {
  continuation: {
    type: 'continuation',
    shortName: 'CON',
    description: 'File new claims based on the same disclosure as the parent application.',
    requirements: [
      'Must claim same invention as parent (no new matter)',
      'Parent must be pending when filed',
      'Must claim benefit of parent filing date',
      'Copendency required - file before parent issues/abandons',
    ],
    advantages: [
      'Same priority date as parent application',
      'Can pursue different claim scope/focus',
      'Can continue prosecution after allowance',
      'Multiple continuations allowed from same parent',
      'Can address new prior art found post-filing',
    ],
    disadvantages: [
      'No new matter allowed - limited to original disclosure',
      'Same 20-year term from parent filing date',
      'Terminal disclaimer may be required (obviousness-type double patenting)',
      'Increases examination costs',
    ],
    patentTermImpact: 'Expires same date as parent (20 years from earliest nonprovisional)',
    terminalDisclaimerRequired: true, // Typically required to overcome ODP
  },

  divisional: {
    type: 'divisional',
    shortName: 'DIV',
    description: 'File claims to a distinct invention identified by a restriction requirement.',
    requirements: [
      'Restriction requirement must have been received',
      'Must claim invention identified as distinct',
      'Parent must be pending when filed',
      'No new matter allowed',
    ],
    advantages: [
      'Same priority date as parent',
      'Terminal disclaimer NOT typically required (distinct inventions)',
      'Natural path for multi-invention disclosures',
      'Examiner already identified patentably distinct subject matter',
    ],
    disadvantages: [
      'Must have restriction requirement - cannot file voluntarily',
      'Limited to subject matter identified in restriction',
      'Same 20-year patent term',
      'Cannot add new matter',
    ],
    patentTermImpact: 'Expires same date as parent (20 years from earliest nonprovisional)',
    terminalDisclaimerRequired: false, // Not required for truly distinct inventions
  },

  cip: {
    type: 'cip',
    shortName: 'CIP',
    description: 'Continuation-in-part that adds new matter to parent disclosure.',
    requirements: [
      'Parent must be pending when filed',
      'Must include some common disclosure with parent',
      'New matter clearly identified',
      'Benefits only apply to common subject matter',
    ],
    advantages: [
      'Can add new matter (improvements, embodiments)',
      'Maintains priority for original disclosure',
      'Useful for evolving technology',
      'Can capture post-filing developments',
    ],
    disadvantages: [
      'New matter has later priority date (CIP filing date)',
      'Complex priority analysis for each claim',
      'Intervening art can defeat new matter claims',
      'More examination scrutiny',
      'Terminal disclaimer likely required',
    ],
    patentTermImpact: 'Original matter: expires with parent. New matter: 20 years from CIP filing.',
    terminalDisclaimerRequired: true,
  },

  none: {
    type: 'none',
    shortName: 'N/A',
    description: 'No continuation recommended. Alternative strategies available.',
    requirements: [],
    advantages: [
      'No additional filing costs',
      'No additional maintenance fees',
      'Simplifies portfolio management',
    ],
    disadvantages: [
      'Limited claim scope to granted/pending claims',
      'Cannot pursue additional claim variations',
      'Cannot capture later developments',
    ],
    patentTermImpact: 'N/A - no new application filed',
    terminalDisclaimerRequired: false,
  },
};

// ============================================
// COST ESTIMATES
// ============================================

const CONTINUATION_COSTS = {
  continuation: {
    filingFee: { micro: 400, small: 800, large: 1600 },
    searchFee: { micro: 200, small: 400, large: 800 },
    examinationFee: { micro: 200, small: 400, large: 800 },
    attorneyFees: { min: 3000, typical: 6000, max: 12000 },
  },
  divisional: {
    filingFee: { micro: 400, small: 800, large: 1600 },
    searchFee: { micro: 200, small: 400, large: 800 },
    examinationFee: { micro: 200, small: 400, large: 800 },
    attorneyFees: { min: 2500, typical: 5000, max: 10000 },
  },
  cip: {
    filingFee: { micro: 400, small: 800, large: 1600 },
    searchFee: { micro: 200, small: 400, large: 800 },
    examinationFee: { micro: 200, small: 400, large: 800 },
    attorneyFees: { min: 5000, typical: 10000, max: 20000 }, // Higher due to new matter
  },
};

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Analyze and recommend continuation strategy
 */
export function getContinuationRecommendation(
  input: ContinuationInput,
  entityStatus: 'micro' | 'small' | 'large' = 'small'
): ContinuationRecommendation {
  const recommendations: string[] = [];
  const warnings: string[] = [];

  // Determine recommended type
  const recommendedType = determineRecommendedType(input, recommendations, warnings);
  const alternativeTypes = getAlternativeTypes(recommendedType.type);

  // Calculate patent term
  const patentTerm = calculatePatentTerm(input);

  // Determine terminal disclaimer requirements
  const terminalDisclaimer = analyzeTerminalDisclaimer(recommendedType, input);

  // Analyze timing constraints
  const timing = analyzeTiming(input, warnings);

  // Calculate costs
  const costEstimate = calculateCosts(recommendedType.type, entityStatus);

  return {
    recommendedType,
    alternativeTypes,
    patentTerm,
    terminalDisclaimer,
    timing,
    costEstimate,
    recommendations,
    warnings,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function determineRecommendedType(
  input: ContinuationInput,
  recommendations: string[],
  warnings: string[]
): ContinuationType {
  // If restriction requirement received, divisional is natural path
  if (input.restrictionRequirementReceived) {
    recommendations.push('Divisional recommended due to restriction requirement');
    recommendations.push('File divisional to preserve rights to distinct invention');
    return CONTINUATION_TYPES.divisional;
  }

  // If new matter needs to be added, CIP required
  if (input.newMatterToAdd) {
    recommendations.push('CIP required to add new matter to disclosure');
    recommendations.push('Clearly identify new matter in specification');
    warnings.push('New matter will have CIP filing date as priority - vulnerable to intervening art');
    return CONTINUATION_TYPES.cip;
  }

  // If claims allowed and want different claim focus, continuation
  if (input.claimsAllowed && input.desiredClaimsFocus !== input.currentClaimsFocus) {
    recommendations.push('Continuation recommended to pursue different claim scope');
    recommendations.push('File before parent issues to maintain copendency');
    return CONTINUATION_TYPES.continuation;
  }

  // If patent granted and within filing window
  if (input.patentGranted) {
    warnings.push('Parent patent already granted - continuation deadline has passed');
    warnings.push('Consider filing new application if significant improvements exist');
    return CONTINUATION_TYPES.none;
  }

  // Default to continuation for pending applications
  if (input.currentClaimsFocus || input.desiredClaimsFocus) {
    recommendations.push('Continuation allows pursuing additional claim scope');
    return CONTINUATION_TYPES.continuation;
  }

  // No continuation needed
  recommendations.push('Current application appears sufficient');
  recommendations.push('Monitor prosecution - file continuation if needed before allowance');
  return CONTINUATION_TYPES.none;
}

function getAlternativeTypes(primaryType: string): ContinuationType[] {
  const alternatives: ContinuationType[] = [];

  if (primaryType !== 'continuation') {
    alternatives.push(CONTINUATION_TYPES.continuation);
  }
  if (primaryType !== 'cip') {
    alternatives.push(CONTINUATION_TYPES.cip);
  }
  if (primaryType !== 'divisional') {
    alternatives.push(CONTINUATION_TYPES.divisional);
  }

  return alternatives.slice(0, 2);
}

function calculatePatentTerm(input: ContinuationInput): ContinuationRecommendation['patentTerm'] {
  const parentFiling = new Date(input.parentFilingDate);

  // Patent term is 20 years from earliest nonprovisional filing
  // If parent is provisional, term starts from nonprovisional conversion
  let termStart = parentFiling;
  if (input.parentType === 'provisional') {
    // Assume nonprovisional filed 12 months after provisional
    termStart = new Date(parentFiling);
    termStart.setMonth(termStart.getMonth() + 12);
  }

  const expirationDate = new Date(termStart);
  expirationDate.setFullYear(expirationDate.getFullYear() + 20);

  const now = new Date();
  const yearsRemaining = (expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 365);

  return {
    parentExpirationDate: expirationDate.toISOString().split('T')[0],
    continuationExpirationDate: expirationDate.toISOString().split('T')[0], // Same as parent
    yearsRemaining: Math.max(0, Math.round(yearsRemaining * 10) / 10),
    termAdjustmentPossible: yearsRemaining < 17, // PTA possible if significant delays
  };
}

function analyzeTerminalDisclaimer(
  recommendedType: ContinuationType,
  input: ContinuationInput
): ContinuationRecommendation['terminalDisclaimer'] {
  const tdRequired = recommendedType.terminalDisclaimerRequired;

  return {
    required: tdRequired,
    reason: tdRequired
      ? 'Terminal disclaimer likely required to overcome obviousness-type double patenting (ODP) rejection'
      : 'Terminal disclaimer typically not required for divisional applications (distinct inventions)',
    consequence: tdRequired
      ? 'Continuation will expire on same date as parent patent. If parent lapses for nonpayment of maintenance fees, continuation also becomes unenforceable.'
      : 'No automatic expiration tie - each patent independent.',
    commonOwnershipRequired: tdRequired,
  };
}

function analyzeTiming(
  input: ContinuationInput,
  warnings: string[]
): ContinuationRecommendation['timing'] {
  const parentStatus = input.patentGranted
    ? 'granted'
    : input.claimsAllowed
    ? 'pending'
    : 'pending';

  let deadline: string | undefined;
  let daysRemaining: number | undefined;

  if (input.patentGranted && input.grantDate) {
    // Too late - patent already granted
    deadline = input.grantDate;
    daysRemaining = 0;
    warnings.push('CRITICAL: Cannot file continuation after patent grants');
  } else if (input.claimsAllowed) {
    // Must file before issue fee payment deadline (typically 3 months)
    const allowanceDate = new Date(); // Assume recent
    const issueDeadline = new Date(allowanceDate);
    issueDeadline.setMonth(issueDeadline.getMonth() + 3);
    deadline = issueDeadline.toISOString().split('T')[0];
    daysRemaining = Math.ceil((issueDeadline.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    warnings.push(`File continuation before paying issue fee. Deadline approximately ${deadline}`);
  }

  return {
    mustFileWhilePending: true,
    parentStatus,
    deadline,
    daysRemaining,
  };
}

function calculateCosts(
  type: string,
  entityStatus: 'micro' | 'small' | 'large'
): ContinuationRecommendation['costEstimate'] {
  if (type === 'none') {
    return {
      filingFees: 0,
      attorneyFees: 0,
      idsRequirement: false,
      total: 0,
    };
  }

  const costs = CONTINUATION_COSTS[type as keyof typeof CONTINUATION_COSTS] || CONTINUATION_COSTS.continuation;

  const filingFees =
    costs.filingFee[entityStatus] +
    costs.searchFee[entityStatus] +
    costs.examinationFee[entityStatus];

  const attorneyFees = costs.attorneyFees.typical;

  return {
    filingFees,
    attorneyFees,
    idsRequirement: true, // Must file IDS with any continuation
    total: filingFees + attorneyFees,
  };
}

/**
 * Check if continuation can still be filed
 */
export function canFileContinuation(input: ContinuationInput): {
  canFile: boolean;
  reason: string;
  urgency: 'none' | 'low' | 'medium' | 'high' | 'critical';
} {
  if (input.patentGranted) {
    return {
      canFile: false,
      reason: 'Parent patent already granted. Continuation must be filed while parent is pending.',
      urgency: 'none',
    };
  }

  if (input.claimsAllowed) {
    return {
      canFile: true,
      reason: 'Claims allowed but patent not yet granted. File continuation before paying issue fee.',
      urgency: 'critical',
    };
  }

  return {
    canFile: true,
    reason: 'Parent application pending. Continuation can be filed at any time before grant.',
    urgency: 'low',
  };
}

/**
 * Get family tree implications
 */
export function getPatentFamilyImplications(
  continuationType: 'continuation' | 'divisional' | 'cip',
  numberOfApplications: number
): {
  totalMaintenanceCost: number;
  expirationDate: string;
  managementComplexity: 'low' | 'medium' | 'high';
  recommendations: string[];
} {
  // All applications in family expire on same date (20 years from earliest priority)
  const familySize = numberOfApplications;

  // Maintenance fees per patent (small entity, all three fee windows)
  const maintenancePerPatent = 850 + 1950 + 3300; // $6,100 per patent
  const totalMaintenanceCost = maintenancePerPatent * familySize;

  let managementComplexity: 'low' | 'medium' | 'high' = 'low';
  if (familySize >= 5) managementComplexity = 'high';
  else if (familySize >= 3) managementComplexity = 'medium';

  const recommendations: string[] = [];

  if (familySize >= 3) {
    recommendations.push('Consider portfolio rationalization - maintain only commercially valuable patents');
  }
  if (familySize >= 5) {
    recommendations.push('Use patent management software to track maintenance deadlines');
    recommendations.push('Consider patent pooling or cross-licensing to monetize portfolio');
  }
  if (continuationType === 'cip') {
    recommendations.push('Track different priority dates for different claims carefully');
    recommendations.push('Maintain clear records of which claims rely on new matter');
  }

  return {
    totalMaintenanceCost,
    expirationDate: 'Same as parent (20 years from earliest filing)',
    managementComplexity,
    recommendations,
  };
}

// ============================================
// EXPORTS
// ============================================

export default {
  getContinuationRecommendation,
  canFileContinuation,
  getPatentFamilyImplications,
  CONTINUATION_TYPES,
  CONTINUATION_COSTS,
};
