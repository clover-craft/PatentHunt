/**
 * Patent Filing Timeline Generator
 *
 * Generates key deadlines and milestones from provisional filing
 * through grant and maintenance.
 *
 * Critical Deadlines:
 * - 12 months: Convert provisional to nonprovisional
 * - 12 months: PCT filing deadline
 * - 18 months: Publication (unless nonpub requested)
 * - 30 months: PCT national phase deadline
 * - 3.5, 7.5, 11.5 years: Maintenance fees
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface TimelineInput {
  provisionalFilingDate: string;
  inventionTitle?: string;
  entityStatus?: 'micro' | 'small' | 'large';
  filingStrategy?: 'us_only' | 'pct' | 'paris_direct';
  targetCountries?: string[];
}

export interface TimelineMilestone {
  date: string;
  daysFromNow: number;
  daysFromFiling: number;
  event: string;
  description: string;
  actionRequired: string;
  urgency: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: 'filing' | 'prosecution' | 'maintenance' | 'international' | 'publication';
  estimatedCost?: number;
}

export interface PatentTimeline {
  title: string;
  priorityDate: string;
  currentPhase: string;
  milestones: TimelineMilestone[];
  upcomingDeadlines: TimelineMilestone[];
  passedMilestones: TimelineMilestone[];
  nextAction: {
    deadline: string;
    daysRemaining: number;
    action: string;
    urgency: 'critical' | 'high' | 'medium' | 'low';
  };
  summary: {
    totalMilestones: number;
    criticalDeadlines: number;
    estimatedCostNextYear: number;
  };
  generatedAt: string;
}

// ============================================
// CONSTANTS
// ============================================

const MILESTONE_TEMPLATES = {
  // Filing milestones
  provisional_filed: {
    event: 'Provisional Patent Filed',
    description: 'Priority date established. 12-month clock starts.',
    actionRequired: 'None - milestone completed',
    category: 'filing' as const,
  },
  nonprovisional_deadline: {
    event: 'Nonprovisional Filing Deadline',
    description: 'Convert provisional to nonprovisional application to maintain priority date.',
    actionRequired: 'File nonprovisional application OR abandon provisional',
    category: 'filing' as const,
  },
  pct_filing_deadline: {
    event: 'PCT Filing Deadline',
    description: 'Last day to file PCT application claiming priority to provisional.',
    actionRequired: 'File PCT application if seeking international protection',
    category: 'international' as const,
  },
  publication: {
    event: 'Application Publication (Expected)',
    description: 'Application will be published by USPTO. Provisional rights begin.',
    actionRequired: 'Review published application for accuracy',
    category: 'publication' as const,
  },
  pct_national_phase: {
    event: 'PCT National Phase Deadline',
    description: 'Enter national phase in desired countries or lose international rights.',
    actionRequired: 'File national phase applications in target countries',
    category: 'international' as const,
  },

  // Prosecution milestones (estimated)
  first_office_action: {
    event: 'First Office Action (Estimated)',
    description: 'Expect examiner response with rejections/objections.',
    actionRequired: 'Prepare response strategy, review prior art cited',
    category: 'prosecution' as const,
  },
  response_deadline: {
    event: 'Office Action Response Deadline',
    description: 'Final date to respond to outstanding Office Action.',
    actionRequired: 'File response, amendments, and/or arguments',
    category: 'prosecution' as const,
  },
  estimated_grant: {
    event: 'Estimated Grant Date',
    description: 'Based on average pendency for technology area.',
    actionRequired: 'Pay issue fee when Notice of Allowance received',
    category: 'prosecution' as const,
  },

  // Maintenance milestones
  maintenance_3_5: {
    event: '3.5 Year Maintenance Fee Due',
    description: 'First maintenance fee window opens. 6-month window.',
    actionRequired: 'Pay maintenance fee to keep patent in force',
    category: 'maintenance' as const,
  },
  maintenance_7_5: {
    event: '7.5 Year Maintenance Fee Due',
    description: 'Second maintenance fee window opens. 6-month window.',
    actionRequired: 'Pay maintenance fee to keep patent in force',
    category: 'maintenance' as const,
  },
  maintenance_11_5: {
    event: '11.5 Year Maintenance Fee Due',
    description: 'Third (final) maintenance fee window opens. 6-month window.',
    actionRequired: 'Pay maintenance fee to keep patent in force',
    category: 'maintenance' as const,
  },
  patent_expiration: {
    event: 'Patent Expiration',
    description: 'Patent term ends. Invention enters public domain.',
    actionRequired: 'None - patent expires after 20 years from nonprovisional filing',
    category: 'maintenance' as const,
  },
};

const MAINTENANCE_FEES = {
  micro: { year3_5: 400, year7_5: 900, year11_5: 1850 },
  small: { year3_5: 800, year7_5: 1800, year11_5: 3700 },
  large: { year3_5: 1600, year7_5: 3600, year11_5: 7400 },
};

// ============================================
// MAIN FUNCTION
// ============================================

/**
 * Generate complete patent timeline
 */
export function generateTimeline(input: TimelineInput): PatentTimeline {
  const provisionalDate = new Date(input.provisionalFilingDate);
  const now = new Date();
  const milestones: TimelineMilestone[] = [];

  // Add all milestones
  addFilingMilestones(milestones, provisionalDate, input);
  addProsecutionMilestones(milestones, provisionalDate, input);
  addMaintenanceMilestones(milestones, provisionalDate, input);

  if (input.filingStrategy === 'pct' || input.filingStrategy === 'paris_direct') {
    addInternationalMilestones(milestones, provisionalDate, input);
  }

  // Sort by date
  milestones.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Calculate days from now
  for (const m of milestones) {
    m.daysFromNow = Math.ceil((new Date(m.date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  // Split into upcoming and passed
  const upcomingDeadlines = milestones.filter(m => m.daysFromNow >= 0);
  const passedMilestones = milestones.filter(m => m.daysFromNow < 0);

  // Determine current phase
  const currentPhase = determineCurrentPhase(upcomingDeadlines, passedMilestones, provisionalDate);

  // Get next action
  const nextAction = getNextAction(upcomingDeadlines);

  // Calculate summary
  const summary = {
    totalMilestones: milestones.length,
    criticalDeadlines: upcomingDeadlines.filter(m => m.urgency === 'critical').length,
    estimatedCostNextYear: calculateCostNextYear(upcomingDeadlines, input.entityStatus || 'small'),
  };

  return {
    title: input.inventionTitle || 'Patent Application',
    priorityDate: input.provisionalFilingDate,
    currentPhase,
    milestones,
    upcomingDeadlines,
    passedMilestones,
    nextAction,
    summary,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================
// MILESTONE GENERATORS
// ============================================

function addFilingMilestones(
  milestones: TimelineMilestone[],
  provisionalDate: Date,
  input: TimelineInput
): void {
  const entity = input.entityStatus || 'small';

  // Provisional filed
  milestones.push({
    date: provisionalDate.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 0,
    ...MILESTONE_TEMPLATES.provisional_filed,
    urgency: 'info',
    estimatedCost: 0,
  });

  // 12-month nonprovisional deadline
  const nonprovisionalDeadline = new Date(provisionalDate);
  nonprovisionalDeadline.setMonth(nonprovisionalDeadline.getMonth() + 12);
  milestones.push({
    date: nonprovisionalDeadline.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 365,
    ...MILESTONE_TEMPLATES.nonprovisional_deadline,
    urgency: 'critical',
    estimatedCost: entity === 'micro' ? 2000 : entity === 'small' ? 4000 : 8000,
  });

  // 18-month publication
  const publicationDate = new Date(nonprovisionalDeadline);
  publicationDate.setMonth(publicationDate.getMonth() + 6);
  milestones.push({
    date: publicationDate.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 540,
    ...MILESTONE_TEMPLATES.publication,
    urgency: 'low',
    estimatedCost: 0,
  });
}

function addProsecutionMilestones(
  milestones: TimelineMilestone[],
  provisionalDate: Date,
  input: TimelineInput
): void {
  const entity = input.entityStatus || 'small';

  // First Office Action (estimated 18-24 months from nonprovisional)
  const foaDate = new Date(provisionalDate);
  foaDate.setMonth(foaDate.getMonth() + 30); // 12 + 18 months
  milestones.push({
    date: foaDate.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 900,
    ...MILESTONE_TEMPLATES.first_office_action,
    urgency: 'medium',
    estimatedCost: 0,
  });

  // Estimated grant (3-4 years from provisional)
  const grantDate = new Date(provisionalDate);
  grantDate.setFullYear(grantDate.getFullYear() + 3, grantDate.getMonth() + 6);
  milestones.push({
    date: grantDate.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 1275,
    ...MILESTONE_TEMPLATES.estimated_grant,
    urgency: 'low',
    estimatedCost: entity === 'micro' ? 500 : entity === 'small' ? 1000 : 2000,
  });
}

function addMaintenanceMilestones(
  milestones: TimelineMilestone[],
  provisionalDate: Date,
  input: TimelineInput
): void {
  const entity = input.entityStatus || 'small';
  const fees = MAINTENANCE_FEES[entity];

  // Assume nonprovisional filing date is 12 months after provisional
  const nonprovisionalDate = new Date(provisionalDate);
  nonprovisionalDate.setMonth(nonprovisionalDate.getMonth() + 12);

  // 3.5 year maintenance
  const m35 = new Date(nonprovisionalDate);
  m35.setFullYear(m35.getFullYear() + 3, m35.getMonth() + 6);
  milestones.push({
    date: m35.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 1643,
    ...MILESTONE_TEMPLATES.maintenance_3_5,
    urgency: 'high',
    estimatedCost: fees.year3_5,
  });

  // 7.5 year maintenance
  const m75 = new Date(nonprovisionalDate);
  m75.setFullYear(m75.getFullYear() + 7, m75.getMonth() + 6);
  milestones.push({
    date: m75.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 3104,
    ...MILESTONE_TEMPLATES.maintenance_7_5,
    urgency: 'high',
    estimatedCost: fees.year7_5,
  });

  // 11.5 year maintenance
  const m115 = new Date(nonprovisionalDate);
  m115.setFullYear(m115.getFullYear() + 11, m115.getMonth() + 6);
  milestones.push({
    date: m115.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 4565,
    ...MILESTONE_TEMPLATES.maintenance_11_5,
    urgency: 'high',
    estimatedCost: fees.year11_5,
  });

  // Patent expiration (20 years from nonprovisional)
  const expiration = new Date(nonprovisionalDate);
  expiration.setFullYear(expiration.getFullYear() + 20);
  milestones.push({
    date: expiration.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 7670,
    ...MILESTONE_TEMPLATES.patent_expiration,
    urgency: 'info',
    estimatedCost: 0,
  });
}

function addInternationalMilestones(
  milestones: TimelineMilestone[],
  provisionalDate: Date,
  input: TimelineInput
): void {
  // PCT/Paris deadline (12 months)
  const pctDeadline = new Date(provisionalDate);
  pctDeadline.setMonth(pctDeadline.getMonth() + 12);
  milestones.push({
    date: pctDeadline.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 365,
    ...MILESTONE_TEMPLATES.pct_filing_deadline,
    urgency: 'critical',
    estimatedCost: 6500,
  });

  // PCT national phase (30 months)
  const nationalPhaseDeadline = new Date(provisionalDate);
  nationalPhaseDeadline.setMonth(nationalPhaseDeadline.getMonth() + 30);
  milestones.push({
    date: nationalPhaseDeadline.toISOString().split('T')[0],
    daysFromNow: 0,
    daysFromFiling: 912,
    ...MILESTONE_TEMPLATES.pct_national_phase,
    urgency: 'critical',
    estimatedCost: 25000, // Estimate for 4-5 countries
  });
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function determineCurrentPhase(
  upcoming: TimelineMilestone[],
  passed: TimelineMilestone[],
  provisionalDate: Date
): string {
  const now = new Date();
  const monthsSinceFiling = (now.getTime() - provisionalDate.getTime()) / (1000 * 60 * 60 * 24 * 30);

  if (monthsSinceFiling < 12) {
    return 'Provisional Period - Preparing nonprovisional application';
  }
  if (monthsSinceFiling < 24) {
    return 'Examination Pending - Awaiting first Office Action';
  }
  if (monthsSinceFiling < 48) {
    return 'Active Prosecution - Responding to Office Actions';
  }
  if (monthsSinceFiling < 60) {
    return 'Near Grant - Final prosecution stages';
  }

  return 'Post-Grant - Patent maintenance phase';
}

function getNextAction(upcoming: TimelineMilestone[]): PatentTimeline['nextAction'] {
  const nextCritical = upcoming.find(m => m.urgency === 'critical' || m.urgency === 'high');

  if (!nextCritical) {
    const nextAny = upcoming[0];
    if (nextAny) {
      return {
        deadline: nextAny.date,
        daysRemaining: nextAny.daysFromNow,
        action: nextAny.actionRequired,
        urgency: 'low',
      };
    }

    return {
      deadline: 'N/A',
      daysRemaining: 0,
      action: 'No upcoming deadlines',
      urgency: 'low',
    };
  }

  let urgency: 'critical' | 'high' | 'medium' | 'low' = 'low';
  if (nextCritical.daysFromNow <= 30) urgency = 'critical';
  else if (nextCritical.daysFromNow <= 60) urgency = 'high';
  else if (nextCritical.daysFromNow <= 120) urgency = 'medium';

  return {
    deadline: nextCritical.date,
    daysRemaining: nextCritical.daysFromNow,
    action: nextCritical.actionRequired,
    urgency,
  };
}

function calculateCostNextYear(
  upcoming: TimelineMilestone[],
  entityStatus: 'micro' | 'small' | 'large'
): number {
  const oneYearFromNow = 365;
  return upcoming
    .filter(m => m.daysFromNow >= 0 && m.daysFromNow <= oneYearFromNow && m.estimatedCost)
    .reduce((sum, m) => sum + (m.estimatedCost || 0), 0);
}

/**
 * Get just the critical upcoming deadlines
 */
export function getCriticalDeadlines(input: TimelineInput): TimelineMilestone[] {
  const timeline = generateTimeline(input);
  return timeline.upcomingDeadlines.filter(m =>
    m.urgency === 'critical' && m.daysFromNow <= 90
  );
}

/**
 * Check if any critical deadlines are approaching
 */
export function hasUrgentDeadlines(input: TimelineInput): boolean {
  const critical = getCriticalDeadlines(input);
  return critical.some(m => m.daysFromNow <= 30);
}

// ============================================
// EXPORTS
// ============================================

export default {
  generateTimeline,
  getCriticalDeadlines,
  hasUrgentDeadlines,
};
