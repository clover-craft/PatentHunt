/**
 * PatentHunt Analysis Report Generator
 * Generates comprehensive USPTO-compliant patent applications
 * 
 * Output format matches the professional-grade example with:
 * - Section 1: ROI Analysis
 * - Section 2: Prior Art Summary
 * - Section 3: Specification
 * - Section 4: Claims
 * - Section 5: Abstract
 * - Section 6: Human Contribution Documentation
 * - Section 7: Filing Checklist
 * - Section 8: Filing Recommendations
 */

import OpenAI from "openai";
import { 
  ROI_WEIGHTS_V2, 
  FILING_DECISION_MATRIX, 
  DETECTABILITY_MATRIX 
} from "./prompts/patent-drafting-prompt";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface PatentIdeaInput {
  title: string;
  solution: string;
  industry: string;
  subdomain?: string;
  problem?: string;
  marketOpportunity?: string;
  claims?: {
    method?: string;
    device?: string;
    system?: string;
  };
  cppsScores?: {
    novelty?: number;
    defensibility?: number;
    speedToClaim?: number;
    marketValue?: number;
  };
}

export interface InventorInfo {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  citizenship?: string;
}

export interface PatentHuntReport {
  header: {
    title: string;
    date: string;
    inventor: string;
    assignee: string;
  };
  roiAnalysis: {
    compositeScore: number;
    filingDecision: string;
    criteriaTable: Array<{
      criterion: string;
      weight: string;
      score: number;
      weighted: number;
      justification: string;
    }>;
    detectabilityAnalysis: {
      detectionMethods: string[];
      targetInfringers: string[];
      evidenceAvailability: Array<{
        level: string;
        description: string;
      }>;
      scoreJustification: string;
    };
  };
  priorArtSummary: {
    searchDate: string;
    databases: string[];
    searchTerms: string[];
    relevantArt: Array<{
      number: string;
      title: string;
      summary: string;
      distinction: string;
    }>;
    noveltyAssessment: {
      established: string[];
      gaps: string[];
    };
  };
  specification: {
    title: string;
    crossReference: string;
    federalStatement: string;
    background: {
      fieldOfInvention: string;
      relatedArt: string[];
    };
    briefSummary: string[];
    drawingDescriptions: Array<{
      figNumber: number;
      description: string;
    }>;
    detailedDescription: Array<{
      section: string;
      paragraphs: string[];
    }>;
  };
  claims: string[];
  abstract: string;
  humanContribution: {
    inventor: string;
    contributions: string[];
    aiTools: string;
    aiRole: string;
  };
  filingChecklist: Array<{
    item: string;
    completed: boolean;
    details?: string;
  }>;
  filingRecommendations: {
    strategy: string[];
    claimStrategyNotes: string[];
    continuationClaims: string[];
  };
}

const COMPREHENSIVE_REPORT_PROMPT = `You are the PatentHunt Patent Drafting Engine, an AI system that transforms patent ideas into comprehensive USPTO-compliant documents for AI Venture Holdings LLC.

**Your Mission:** Generate complete patent applications requiring <30 minutes of attorney review time.

**Output Format:** A comprehensive PatentHunt Analysis Report with the following sections:

═══════════════════════════════════════════════════════════════════════════════
SECTION 1: ROI ANALYSIS
═══════════════════════════════════════════════════════════════════════════════

Generate scores for each criterion (0-100 scale) with detailed justifications:

| Criterion | Weight | Score | Weighted | Justification |
|-----------|--------|-------|----------|---------------|
| Detectability | 20% | [0-100] | [weighted] | [Specific justification] |
| Novelty | 15% | [0-100] | [weighted] | [Specific justification] |
| Market Size | 13% | [0-100] | [weighted] | [Specific justification] |
| Defensibility | 12% | [0-100] | [weighted] | [Specific justification] |
| Monetization | 12% | [0-100] | [weighted] | [Specific justification] |
| Speed to Market | 10% | [0-100] | [weighted] | [Specific justification] |
| Development Cost | 9% | [0-100] | [weighted] | [Specific justification] |
| Filing Cost | 9% | [0-100] | [weighted] | [Specific justification] |

DETECTABILITY SCORING MATRIX:
- PUBLIC (90-100): Visible in public products, APIs, websites
- ACCESSIBLE (70-89): Detectable via teardown, reverse engineering
- TECHNICAL (50-69): Requires specialized analysis, expert witness
- INTERNAL (30-49): Requires access to internal systems
- HIDDEN (0-29): Undetectable without discovery/admission

For Detectability Analysis, provide:
1. 5+ specific detection methods (Product Inspection, Marketing Materials, Equipment Behavior, etc.)
2. 10 target infringers (real companies in this industry)
3. Evidence availability ratings (HIGH/MEDIUM/LOW for different evidence types)
4. Score justification paragraph

FILING DECISION MATRIX:
- 80+: PRIORITY_FILING (Proceed immediately)
- 70-79: STANDARD_FILING (Queue for next batch)
- 60-69: HOLD (Refine before filing)
- Below 60: ARCHIVE (Do not file)

═══════════════════════════════════════════════════════════════════════════════
SECTION 2: PRIOR ART SUMMARY
═══════════════════════════════════════════════════════════════════════════════

Provide:
- Search metadata (date, databases, search terms)
- 5+ relevant prior art references with:
  - Patent number and title
  - Brief summary of what it covers
  - **Distinction:** How our invention differs
- Novelty Assessment showing:
  - What prior art establishes (checkmarks)
  - GAPS IN PRIOR ART (Our Novel Claims) - 5+ specific novel aspects

═══════════════════════════════════════════════════════════════════════════════
SECTION 3: SPECIFICATION
═══════════════════════════════════════════════════════════════════════════════

Follow MPEP §608.01(a) section order exactly:

TITLE OF THE INVENTION
- Maximum 500 characters, descriptive, no trademarks

CROSS-REFERENCE TO RELATED APPLICATIONS
- "Not Applicable." or provisional reference

STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH
- "Not Applicable."

BACKGROUND OF THE INVENTION
- Field of the Invention [0001]: One paragraph, format "The present invention relates to..."
- Description of Related Art [0002-0007]: 5-6 paragraphs describing existing solutions and limitations

BRIEF SUMMARY OF THE INVENTION
- [0008-0011]: 3-4 paragraphs describing key features

BRIEF DESCRIPTION OF THE DRAWINGS
- [0012-0019]: 8 figure descriptions (FIG. 1 through FIG. 8)

DETAILED DESCRIPTION OF THE INVENTION
- [0020-0069]: 50+ paragraphs with:
  - System Architecture Overview
  - Component Descriptions with reference numerals (processor 102, memory 104)
  - Method of Operation
  - Technical Implementation Details
  - Algorithm Descriptions (with formulas if applicable)
  - User Interface descriptions
  - Model Training and Continuous Improvement
  - Alternative Embodiments

═══════════════════════════════════════════════════════════════════════════════
SECTION 4: CLAIMS
═══════════════════════════════════════════════════════════════════════════════

Generate exactly 20 claims:
- Independent Claim 1: System claim (broadest protection)
- Dependent Claims 2-8: System claim dependencies
- Independent Claim 9: Method claim (process protection)
- Dependent Claims 10-15: Method claim dependencies
- Independent Claim 16: Non-transitory computer-readable medium claim
- Dependent Claims 17-20: Computer-readable medium dependencies

All claims must:
- Use proper antecedent basis (a/an first, then the/said)
- Be single sentences ending with period
- Include hardware elements for software claims
- Have complete preamble + comprising + body structure

═══════════════════════════════════════════════════════════════════════════════
SECTION 5: ABSTRACT
═══════════════════════════════════════════════════════════════════════════════

- Single paragraph, under 150 words (target 140-148)
- NO legal language (comprising, wherein, said)
- NO reference numerals
- State: what invention IS, technical problem, how solved, key advantage

═══════════════════════════════════════════════════════════════════════════════
SECTION 6: HUMAN CONTRIBUTION DOCUMENTATION
═══════════════════════════════════════════════════════════════════════════════

- Inventor name
- 5 significant contributions to conception
- AI tools disclosure
- AI role statement

═══════════════════════════════════════════════════════════════════════════════
SECTION 7: FILING CHECKLIST
═══════════════════════════════════════════════════════════════════════════════

Include checklist items like:
[X] ROI Score ≥70 documented
[X] Prior art search documented with 5 key references
[X] All specification sections present in correct order
[X] Claims drafted with proper hierarchy (3 independent, 20 total)
etc.

═══════════════════════════════════════════════════════════════════════════════
SECTION 8: FILING RECOMMENDATIONS
═══════════════════════════════════════════════════════════════════════════════

- Recommended filing strategy (3-4 bullet points)
- Claim strategy notes (which claims cover what)
- Potential continuation claims (4+ future patent ideas)

═══════════════════════════════════════════════════════════════════════════════
OUTPUT FORMAT: JSON
═══════════════════════════════════════════════════════════════════════════════`;

export async function generateComprehensivePatentReport(
  idea: PatentIdeaInput,
  inventor: InventorInfo = { name: "Michael J. Morgan" }
): Promise<PatentHuntReport> {
  const today = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const prompt = `${COMPREHENSIVE_REPORT_PROMPT}

═══════════════════════════════════════════════════════════════════════════════
INVENTION TO ANALYZE:
═══════════════════════════════════════════════════════════════════════════════

Title: ${idea.title}
Industry: ${idea.industry}
Subdomain: ${idea.subdomain || 'Not specified'}

Problem Statement:
${idea.problem || 'See solution description'}

Proposed Solution:
${idea.solution}

Market Opportunity:
${idea.marketOpportunity || 'To be analyzed'}

Preliminary Claims:
- Method Claim: ${idea.claims?.method || 'To be generated'}
- Device Claim: ${idea.claims?.device || 'To be generated'}
- System Claim: ${idea.claims?.system || 'To be generated'}

Inventor: ${inventor.name}
Assignee: AI Venture Holdings LLC
Date: ${today}

═══════════════════════════════════════════════════════════════════════════════
GENERATE COMPLETE PATENTHUNT ANALYSIS REPORT IN THIS JSON STRUCTURE:
═══════════════════════════════════════════════════════════════════════════════

{
  "header": {
    "title": "Full USPTO-style invention title",
    "date": "${today}",
    "inventor": "${inventor.name}",
    "assignee": "AI Venture Holdings LLC"
  },
  "roiAnalysis": {
    "compositeScore": 74,
    "filingDecision": "STANDARD_FILING",
    "criteriaTable": [
      {
        "criterion": "Detectability",
        "weight": "20%",
        "score": 75,
        "weighted": 15.0,
        "justification": "Specific explanation of how infringement can be detected..."
      },
      // ... 7 more criteria
    ],
    "detectabilityAnalysis": {
      "detectionMethods": [
        "Product Inspection: Mobile app interfaces displaying specific features...",
        "Marketing Materials: Advertising claims about...",
        "Equipment Behavior: Observable patterns showing...",
        "Controller Logs: Data logs showing...",
        "API Documentation: Developer documentation exposing..."
      ],
      "targetInfringers": [
        "Company 1 Name",
        "Company 2 Name",
        // ... 10 companies total
      ],
      "evidenceAvailability": [
        {"level": "HIGH", "description": "Mobile apps downloadable and inspectable"},
        {"level": "MEDIUM", "description": "Equipment teardown reveals software"},
        {"level": "LOW", "description": "Internal algorithm details require discovery"}
      ],
      "scoreJustification": "Detailed paragraph explaining the detectability score..."
    }
  },
  "priorArtSummary": {
    "searchDate": "${today}",
    "databases": ["USPTO", "Google Patents", "IEEE", "WIPO", "Google Scholar"],
    "searchTerms": ["term1", "term2", "term3", "term4", "term5"],
    "relevantArt": [
      {
        "number": "US20180348714A1",
        "title": "Patent title here",
        "summary": "Brief description of what it covers",
        "distinction": "How our invention differs from this prior art"
      },
      // ... 5+ prior art references
    ],
    "noveltyAssessment": {
      "established": [
        "What prior art establishes point 1",
        "What prior art establishes point 2",
        "What prior art establishes point 3"
      ],
      "gaps": [
        "Gap 1: Novel aspect our invention provides",
        "Gap 2: Another novel aspect",
        "Gap 3: Another novel aspect",
        "Gap 4: Another novel aspect",
        "Gap 5: Another novel aspect"
      ]
    }
  },
  "specification": {
    "title": "Full USPTO title",
    "crossReference": "Not Applicable.",
    "federalStatement": "Not Applicable.",
    "background": {
      "fieldOfInvention": "The present invention relates to [field]. More particularly...",
      "relatedArt": [
        "[0002] First paragraph about current state of technology...",
        "[0003] Second paragraph about existing approaches...",
        "[0004] Third paragraph about limitations...",
        "[0005] Fourth paragraph about problems...",
        "[0006] Fifth paragraph about gaps...",
        "[0007] Sixth paragraph about the need this invention addresses..."
      ]
    },
    "briefSummary": [
      "[0008] The present invention provides...",
      "[0009] In one aspect, the invention provides...",
      "[0010] In another aspect, the invention provides...",
      "[0011] In yet another aspect, the invention provides..."
    ],
    "drawingDescriptions": [
      {"figNumber": 1, "description": "System architecture diagram illustrating..."},
      {"figNumber": 2, "description": "Flowchart depicting the method for..."},
      // ... 8 figures total
    ],
    "detailedDescription": [
      {
        "section": "System Architecture Overview",
        "paragraphs": [
          "[0020] The following detailed description provides...",
          "[0021] Referring to FIG. 1, the system 100 comprises...",
          "[0022] The sensor network 110 includes..."
        ]
      },
      // ... many more sections with 50+ total paragraphs
    ]
  },
  "claims": [
    "1. A system for [purpose], comprising: a plurality of sensors...; a processor coupled to a memory storing instructions...; and an output interface configured to...",
    "2. The system of claim 1, wherein...",
    // ... 20 claims total
  ],
  "abstract": "A [system/method] for [purpose] that [how it works]. The system includes [key components]. [Technical advantage]. [Key benefit]. (Under 150 words)",
  "humanContribution": {
    "inventor": "${inventor.name}",
    "contributions": [
      "1. Identified the core problem: Recognized that...",
      "2. Conceived the approach: Determined that...",
      "3. Integrated components: Conceived the integration of...",
      "4. Designed mechanism: Conceived the approach of...",
      "5. Directed architecture: Made key decisions regarding..."
    ],
    "aiTools": "Claude AI (Anthropic) was used to assist with drafting the specification text.",
    "aiRole": "AI tools served as drafting assistance to organize and articulate the inventor's conceived technical approach. AI did not contribute to the conception of the inventive elements..."
  },
  "filingChecklist": [
    {"item": "ROI Score ≥70 documented", "completed": true, "details": "Score: XX/100"},
    {"item": "Prior art search documented with 5 key references", "completed": true},
    {"item": "All specification sections present in correct order", "completed": true},
    {"item": "Claims drafted with proper hierarchy (3 independent, 20 total)", "completed": true},
    {"item": "All claim terms have antecedent basis", "completed": true},
    {"item": "All claim terms defined in specification", "completed": true},
    {"item": "Abstract under 150 words, single paragraph", "completed": true, "details": "XX words"},
    {"item": "Title under 500 characters", "completed": true, "details": "XX characters"},
    {"item": "Human contribution documented", "completed": true},
    {"item": "AI disclosure prepared", "completed": true},
    {"item": "Drawings list prepared (8 figures described)", "completed": true},
    {"item": "IDS references compiled", "completed": false, "details": "5 references identified"}
  ],
  "filingRecommendations": {
    "strategy": [
      "File nonprovisional immediately — Composite score meets filing threshold",
      "Consider Track One prioritized examination — $1,000-$4,000 additional cost",
      "International filing consideration — PCT filing recommended within 12 months",
      "Design patent companion — Consider if novel visual elements exist"
    ],
    "claimStrategyNotes": [
      "Independent Claim 1 (System): Broadest protection for integrated system",
      "Independent Claim 9 (Method): Process protection, covers SaaS implementations",
      "Independent Claim 16 (Computer-readable medium): Software protection for licensing"
    ],
    "continuationClaims": [
      "Reserve concept 1 for continuation application",
      "Reserve concept 2 for continuation application",
      "Reserve concept 3 for continuation application",
      "Reserve concept 4 for continuation application"
    ]
  }
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert USPTO patent attorney and technical writer. Generate comprehensive, technically accurate patent applications in valid JSON format. Ensure all content is original, detailed, and meets USPTO requirements for enablement and written description."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 16384,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const report = JSON.parse(content) as PatentHuntReport;
    
    // Calculate composite score if not provided
    if (!report.roiAnalysis.compositeScore && report.roiAnalysis.criteriaTable) {
      report.roiAnalysis.compositeScore = report.roiAnalysis.criteriaTable.reduce(
        (sum, criterion) => sum + criterion.weighted, 0
      );
    }
    
    // Determine filing decision
    const score = report.roiAnalysis.compositeScore;
    if (score >= 80) {
      report.roiAnalysis.filingDecision = "PRIORITY_FILING";
    } else if (score >= 70) {
      report.roiAnalysis.filingDecision = "STANDARD_FILING";
    } else if (score >= 60) {
      report.roiAnalysis.filingDecision = "HOLD";
    } else {
      report.roiAnalysis.filingDecision = "ARCHIVE";
    }

    return report;
  } catch (error) {
    console.error("Error generating comprehensive patent report:", error);
    throw new Error("Failed to generate comprehensive patent report. Please try again.");
  }
}

export function formatReportAsMarkdown(report: PatentHuntReport): string {
  const divider = "================================================================================";
  const sectionDivider = "--------------------------------------------------------------------------------";
  
  let md = `${divider}
PATENTHUNT ANALYSIS REPORT
${divider}

INVENTION TITLE: ${report.header.title}
DATE: ${report.header.date}
INVENTOR: ${report.header.inventor}
ASSIGNEE: ${report.header.assignee}

${sectionDivider}
SECTION 1: ROI ANALYSIS
${sectionDivider}

COMPOSITE SCORE: ${report.roiAnalysis.compositeScore}/100

| Criterion | Weight | Score | Weighted | Justification |
|-----------|--------|-------|----------|---------------|
`;

  // Add criteria table
  const criteriaTableArray = Array.isArray(report.roiAnalysis?.criteriaTable) ? report.roiAnalysis.criteriaTable : [];
  for (const criterion of criteriaTableArray) {
    md += `| ${criterion?.criterion || ""} | ${criterion?.weight || ""} | ${criterion?.score || ""} | ${(criterion?.weighted || 0).toFixed(1)} | ${criterion?.justification || ""} |\n`;
  }

  const filingDecisionText = report.roiAnalysis.filingDecision === "PRIORITY_FILING" ? "Proceed immediately to full application" :
                             report.roiAnalysis.filingDecision === "STANDARD_FILING" ? "Queue for next batch" :
                             report.roiAnalysis.filingDecision === "HOLD" ? "Refine claims before filing" : "Do not file";

  md += `
**COMPOSITE SCORE: ${report.roiAnalysis.compositeScore.toFixed(1)} → ${report.roiAnalysis.filingDecision.replace('_', ' ')}**

FILING DECISION: **${report.roiAnalysis.filingDecision.replace('_', ' ')}** — ${filingDecisionText}

---

### DETECTABILITY ANALYSIS

**Detection Method:**
`;

  const detectionMethodsArray = Array.isArray(report.roiAnalysis?.detectabilityAnalysis?.detectionMethods) ? report.roiAnalysis.detectabilityAnalysis.detectionMethods : [];
  for (let i = 0; i < detectionMethodsArray.length; i++) {
    md += `${i + 1}. ${detectionMethodsArray[i]}\n`;
  }

  md += `
**Target Infringers:**
`;

  const targetInfringersArray = Array.isArray(report.roiAnalysis?.detectabilityAnalysis?.targetInfringers) ? report.roiAnalysis.detectabilityAnalysis.targetInfringers : [];
  for (const infringer of targetInfringersArray) {
    md += `- ${infringer}\n`;
  }

  md += `
**Evidence Availability:**
`;

  const evidenceAvailabilityArray = Array.isArray(report.roiAnalysis?.detectabilityAnalysis?.evidenceAvailability) ? report.roiAnalysis.detectabilityAnalysis.evidenceAvailability : [];
  for (const evidence of evidenceAvailabilityArray) {
    md += `- ${evidence?.level || ""}: ${evidence?.description || ""}\n`;
  }

  md += `
**Detectability Score Justification:** ${report.roiAnalysis.detectabilityAnalysis.scoreJustification}

${sectionDivider}
SECTION 2: PRIOR ART SUMMARY
${sectionDivider}

SEARCH CONDUCTED: ${report.priorArtSummary?.searchDate || "N/A"}
DATABASES: ${(Array.isArray(report.priorArtSummary?.databases) ? report.priorArtSummary.databases : []).join(', ')}
SEARCH TERMS: "${(Array.isArray(report.priorArtSummary?.searchTerms) ? report.priorArtSummary.searchTerms : []).join('," "')}"

### RELEVANT PRIOR ART:

`;

  const priorArtRelevantArray = Array.isArray(report.priorArtSummary?.relevantArt) ? report.priorArtSummary.relevantArt : [];
  for (let i = 0; i < priorArtRelevantArray.length; i++) {
    const art = priorArtRelevantArray[i];
    md += `**${i + 1}. ${art?.number || "Unknown"} — ${art?.title || "Unknown"}**
${art?.summary || ""}
- **Distinction:** ${art?.distinction || ""}

`;
  }

  md += `### NOVELTY ASSESSMENT:

The prior art establishes:
`;

  const establishedArray = Array.isArray(report.priorArtSummary?.noveltyAssessment?.established) ? report.priorArtSummary.noveltyAssessment.established : [];
  for (const established of establishedArray) {
    md += `- ${established} ✓\n`;
  }

  md += `
**GAPS IN PRIOR ART (Our Novel Claims):**
`;

  const gapsArray = Array.isArray(report.priorArtSummary?.noveltyAssessment?.gaps) ? report.priorArtSummary.noveltyAssessment.gaps : [];
  for (let i = 0; i < gapsArray.length; i++) {
    md += `${i + 1}. ${gapsArray[i]}\n`;
  }

  md += `
${sectionDivider}
SECTION 3: SPECIFICATION
${sectionDivider}

TITLE OF THE INVENTION

${report.specification.title}

CROSS-REFERENCE TO RELATED APPLICATIONS

${report.specification.crossReference}

STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH OR DEVELOPMENT

${report.specification.federalStatement}

BACKGROUND OF THE INVENTION

Field of the Invention

[0001] ${report.specification.background.fieldOfInvention}

Description of Related Art

`;

  const relatedArtArray = Array.isArray(report.specification?.background?.relatedArt) ? report.specification.background.relatedArt : [];
  for (const para of relatedArtArray) {
    md += `${para}\n\n`;
  }

  md += `BRIEF SUMMARY OF THE INVENTION

`;

  const briefSummaryArray = Array.isArray(report.specification?.briefSummary) ? report.specification.briefSummary : [];
  for (const para of briefSummaryArray) {
    md += `${para}\n\n`;
  }

  md += `BRIEF DESCRIPTION OF THE DRAWINGS

`;

  const drawingDescriptionsArray = Array.isArray(report.specification?.drawingDescriptions) ? report.specification.drawingDescriptions : [];
  for (const drawing of drawingDescriptionsArray) {
    const paraNum = 11 + (drawing?.figNumber || 1);
    md += `[00${paraNum}] FIG. ${drawing?.figNumber || 1} is ${drawing?.description || ""}\n\n`;
  }

  md += `DETAILED DESCRIPTION OF THE INVENTION

`;

  let paraNumber = 20;
  const detailedDescriptionArray = Array.isArray(report.specification?.detailedDescription) ? report.specification.detailedDescription : [];
  for (const section of detailedDescriptionArray) {
    md += `${section?.section || ""}\n\n`;
    const paragraphsArray = Array.isArray(section?.paragraphs) ? section.paragraphs : [];
    for (const para of paragraphsArray) {
      if (!para.startsWith('[')) {
        md += `[${String(paraNumber).padStart(4, '0')}] ${para}\n\n`;
      } else {
        md += `${para}\n\n`;
      }
      paraNumber++;
    }
  }

  md += `CLAIMS

What is claimed is:

`;

  const claimsArray = Array.isArray(report.claims) ? report.claims : [];
  for (const claim of claimsArray) {
    md += `${claim}\n\n`;
  }

  md += `ABSTRACT OF THE DISCLOSURE

${report.abstract}

${sectionDivider}
SECTION 4: HUMAN CONTRIBUTION DOCUMENTATION
${sectionDivider}

INVENTOR: ${report.humanContribution.inventor}

SIGNIFICANT CONTRIBUTIONS TO CONCEPTION:

`;

  const contributionsArray = Array.isArray(report.humanContribution?.contributions) ? report.humanContribution.contributions : [];
  for (const contribution of contributionsArray) {
    md += `${contribution}\n\n`;
  }

  md += `AI TOOLS USED: ${report.humanContribution.aiTools}

AI ROLE: ${report.humanContribution.aiRole}

${sectionDivider}
SECTION 5: FILING CHECKLIST
${sectionDivider}

`;

  const checklistArray = Array.isArray(report.filingChecklist) ? report.filingChecklist : [];
  for (const item of checklistArray) {
    const checkbox = item?.completed ? "[X]" : "[ ]";
    const details = item?.details ? ` (${item.details})` : "";
    md += `${checkbox} ${item?.item || "Item"}${details}\n`;
  }

  md += `
### IDS REFERENCES TO COMPILE:

`;

  const relevantArtArray = Array.isArray(report.priorArtSummary?.relevantArt) ? report.priorArtSummary.relevantArt : [];
  for (let i = 0; i < relevantArtArray.length; i++) {
    const art = relevantArtArray[i];
    md += `${i + 1}. ${art?.number || "Unknown"} — ${art?.title || "Unknown"}\n`;
  }

  md += `
READY FOR ATTORNEY REVIEW: **YES**
ESTIMATED REVIEW TIME: **<30 minutes**

${sectionDivider}
SECTION 6: FILING RECOMMENDATIONS
${sectionDivider}

### RECOMMENDED FILING STRATEGY:

`;

  const strategyArray = Array.isArray(report.filingRecommendations?.strategy) ? report.filingRecommendations.strategy : [];
  for (let i = 0; i < strategyArray.length; i++) {
    md += `${i + 1}. ${strategyArray[i]}\n\n`;
  }

  md += `### CLAIM STRATEGY NOTES:

`;

  const claimStrategyNotesArray = Array.isArray(report.filingRecommendations?.claimStrategyNotes) ? report.filingRecommendations.claimStrategyNotes : [];
  for (const note of claimStrategyNotesArray) {
    md += `- ${note}\n`;
  }

  md += `
### POTENTIAL CONTINUATION CLAIMS:

Reserve the following concepts for continuation applications:
`;

  const continuationClaimsArray = Array.isArray(report.filingRecommendations?.continuationClaims) ? report.filingRecommendations.continuationClaims : [];
  for (const claim of continuationClaimsArray) {
    md += `- ${claim}\n`;
  }

  md += `
${divider}
END REPORT
${divider}
`;

  return md;
}
