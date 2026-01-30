import OpenAI from "openai";
import { calculateCPPS, legacyScoresToCPPSInput, type CPPSInput } from "./scoring/cpps-engine";
import { calculateROIScore, isGoldenPatent, type ROIScoreInput } from "./scoring/roi-scoring-engine";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
// Using gpt-4o model for optimal performance and reliability
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export interface GeneratePatentOptions {
  trackOneFiling?: boolean;
  entityStatus?: 'micro' | 'small' | 'large';
  estimatedTrl?: number;
}

export async function generatePatentIdeas(
  industry: string,
  subdomain: string,
  problem: string,
  numIdeas: number,
  options?: GeneratePatentOptions
): Promise<any[]> {
  const prompt = `You are an expert patent attorney and innovation consultant. Generate ${numIdeas} novel, defensible patent ideas.

Industry: ${industry}
Subdomain: ${subdomain}
Problem: ${problem}

For each patent idea, provide:
1. A concise title (max 80 characters)
2. The specific problem being addressed with metrics
3. The core innovative solution
4. Market opportunity estimate
5. Patent claims following USPTO format (see CLAIM DRAFTING RULES below)
6. Patentability scores (novelty 1-10, defensibility 1-10, speedToClaim 1-10, market value as dollar amount only like "$5M" or "$20M" - no score suffix)
7. Three key prior art gaps
8. ROI estimate
9. Three potential risks
10. Three specific next steps
11. MVP development cost estimate (range like "$25K-$75K" based on technical complexity)
12. MVP development timeframe using modern AI tools and rapid development methods (e.g., "2-3 months with AI acceleration" - keep timeframes realistic but acknowledge AI/automation advantages)
13. Provisional patent filing cost estimate (typically "$5K-$15K" based on technical complexity and claim breadth)
14. CPPS Assessment Data (required for comprehensive scoring):
    - trlLevel: Technology Readiness Level 1-9 (1-2: concept, 3-4: proof of concept, 5-6: prototype, 7-9: production ready)
    - regulatoryPathway: "none" | "fcc" | "epa" | "fda-510k" | "fda-denovo" | "fda-pma" | "itar"
    - competitiveDensity: "crowded" | "moderate" | "whitespace"
    - priorArtSimilarity: 0-100 (how similar to existing patents, lower = more novel)
    - tamTier: "under100m" | "100m-1b" | "1b-10b" | "over10b" (Total Addressable Market)
    - detectability: 0-100 (CRITICAL for monetization - see Detectability Matrix below)
    - detectabilityCategory: "PUBLIC" | "ACCESSIBLE" | "TECHNICAL" | "INTERNAL" | "HIDDEN"
    - detectabilityRationale: Brief explanation of detection method and target infringers
    - monetizationPath: "license" | "assign" | "enforce" | "defensive" (primary strategy)
    - potentialLicensees: Array of 3-5 company names who would license this

15. Detectability Score (0-100) - CRITICAL for patent monetization (NEW SCALE):
    
    | Score | Category | Detection Method |
    | 90-100 | PUBLIC | Infringement visible in public-facing products, websites, APIs, marketing materials. Evidence obtainable without discovery or reverse engineering. |
    | 70-89 | ACCESSIBLE | Infringement detectable through product teardown, reverse engineering, industry publications, technical documentation, or trade show demonstrations. |
    | 50-69 | TECHNICAL | Infringement requires specialized technical analysis but achievable with reasonable effort and expertise. May require expert witness. |
    | 30-49 | INTERNAL | Infringement requires access to company internal systems, source code, or confidential technical specifications. |
    | 0-29 | HIDDEN | Infringement essentially undetectable without whistleblower, legal discovery, or admission. |
    
    For detectability, you MUST provide:
    - The specific claim elements that would be infringed
    - HOW infringement would be detected (observation method)
    - WHO would likely infringe (target companies/industries)
    - Evidence availability without legal discovery

Target novelty scores ≥7/10 for strong patentability.
Estimate MVP costs realistically: simple software $20K-$50K, hardware prototypes $75K-$200K, biotech/medical $200K-$500K+.
MVP timeframes with AI tools: simple software 1-2 months, complex software 3-4 months, hardware 4-6 months, biotech 6-12 months.
Provisional patent costs: simple concepts $5K-$8K, moderate complexity $8K-$12K, highly technical $12K-$15K.

TRL Assessment Guide:
- TRL 1-2: Basic principles observed, concept formulated
- TRL 3-4: Proof of concept demonstrated, validated in lab
- TRL 5-6: Prototype validated in relevant environment
- TRL 7-9: System demonstrated, qualified, proven in operation

Regulatory Pathway Guide:
- "none": No regulatory approval needed (most software, consumer goods)
- "fcc": FCC approval for wireless/radio devices
- "epa": EPA/TSCA for chemicals/environmental
- "fda-510k": FDA 510(k) for medical devices similar to existing
- "fda-denovo": FDA De Novo for novel low-risk medical devices
- "fda-pma": FDA PMA for high-risk medical devices
- "itar": ITAR for defense/aerospace export controlled

CLAIM DRAFTING RULES (USPTO Format):
1. Claim Structure: [Preamble] + [Transitional Phrase] + [Body]
2. Use "comprising" for open-ended claims (allows additional elements) - PREFERRED
3. Use "consisting of" only for closed claims (only listed elements)
4. Each claim must be a single sentence (use semicolons to separate steps/elements)
5. Avoid "means for" language unless absolutely necessary (triggers 35 USC 112(f) narrow interpretation)
6. For software/AI: Include specific technical implementation to avoid 35 USC 101 rejection
7. Method claims: Use active verbs ("receiving", "processing", "generating", "transmitting")
8. Device/System claims: List physical components with functional relationships

CLAIM SET STRUCTURE:
- Claim 1 (Independent): Broadest method claim covering core innovation
- Claims 2-3 (Dependent on 1): Add specific technical limitations
- Claim 4 (Independent): Device/apparatus claim with structural elements
- Claims 5-6 (Dependent on 4): Add specific component details
- Claim 7 (Independent): System claim with multiple interacting components (if applicable)

AVOID these 101 rejection triggers:
- Generic "computer-implemented" without specific hardware
- Pure data manipulation without technical transformation
- Abstract mathematical operations without practical application
- Mental processes that could be performed by humans

Return a JSON object with an "ideas" array. Each idea must have this exact structure:
{
  "ideas": [
    {
      "id": "unique-id",
      "title": "Descriptive title",
      "problem": "Current gap with metrics",
      "solution": "Core innovation",
      "marketOpportunity": "Market size and opportunity",
      "claims": {
        "method": "1. A method for [achieving X] comprising: (a) receiving [input data] via [specific interface]; (b) processing the [input data] using [specific technique/algorithm]; (c) generating [output] based on the processing; and (d) transmitting the [output] to [destination].",
        "methodDependent": "2. The method of claim 1, wherein the processing comprises [specific technical limitation].",
        "device": "3. A device for [function] comprising: a processor configured to execute instructions; a memory storing the instructions; and a [specific component] operatively coupled to the processor.",
        "deviceDependent": "4. The device of claim 3, further comprising [additional component with specific function].",
        "system": "5. A system comprising: a first component configured to [function A]; a second component in communication with the first component and configured to [function B]; and a controller coordinating operations between the first and second components."
      },
      "scores": {
        "novelty": 8,
        "defensibility": 7,
        "speedToClaim": 6,
        "detectability": 85,
        "marketValue": "$5M",
        "monetizationPotential": "$500K-$2M"
      },
      "cppsInputData": {
        "trlLevel": 4,
        "regulatoryPathway": "none",
        "competitiveDensity": "moderate",
        "priorArtSimilarity": 25,
        "tamTier": "1b-10b",
        "detectability": 85,
        "detectabilityCategory": "ACCESSIBLE",
        "detectabilityRationale": "Infringement detectable through API behavior analysis and web UI inspection. Target infringers: SaaS companies in this space. Evidence available via public product testing.",
        "monetizationPath": "license",
        "potentialLicensees": ["Company A", "Company B", "Company C"]
      },
      "priorArtGaps": ["Gap 1", "Gap 2", "Gap 3"],
      "roi": "40% cost reduction over 2 years",
      "risks": ["Risk 1", "Risk 2", "Risk 3"],
      "nextSteps": ["Step 1", "Step 2", "Step 3"],
      "mvpCost": "$25K-$75K",
      "mvpTimeframe": "2-3 months with AI acceleration",
      "provisionalPatentCost": "$8K-$12K"
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert patent attorney. Respond only with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (parseError) {
      console.error("Failed to parse AI response. Content length:", content.length);
      console.error("First 500 chars:", content.substring(0, 500));
      console.error("Last 200 chars:", content.substring(content.length - 200));
      throw new Error("AI returned invalid JSON response. Please try again.");
    }
    
    const ideas = parsed.ideas || [];

    if (!Array.isArray(ideas)) {
      throw new Error("Response does not contain ideas array");
    }

    // Process each idea and calculate CPPS scores
    return ideas.slice(0, numIdeas).map((idea, index) => {
      const ideaId = idea.id || `patent-${Date.now()}-${index}`;

      // Extract or infer CPPS input data
      const cppsInputData = idea.cppsInputData || {
        trlLevel: options?.estimatedTrl || 4,
        regulatoryPathway: 'none' as const,
        competitiveDensity: 'moderate' as const,
        priorArtSimilarity: 100 - (idea.scores?.novelty || 7) * 10,
        tamTier: '1b-10b' as const,
      };

      // Build CPPS input
      const cppsInput: CPPSInput = {
        rawNovelty: (idea.scores?.novelty || 7) * 10,
        priorArtSimilarity: cppsInputData.priorArtSimilarity,
        industry,
        trackOneFiling: options?.trackOneFiling || false,
        tamTier: cppsInputData.tamTier,
        competitiveDensity: cppsInputData.competitiveDensity,
        trlLevel: cppsInputData.trlLevel,
        entityStatus: options?.entityStatus || 'small',
        estimatedRdCost: parseEstimatedCost(idea.mvpCost),
        regulatoryPathway: cppsInputData.regulatoryPathway,
      };

      // Calculate CPPS scores
      const cppsScores = calculateCPPS(cppsInput);

      // Calculate ROI scores (8-criteria monetization-focused)
      // Note: detectability now uses 0-100 scale (the scoring engine handles normalization)
      // Pass detectabilityCategory to help the scoring engine determine if legacy or new scale
      const detectabilityCategory = cppsInputData.detectabilityCategory || undefined;
      const roiInput: ROIScoreInput = {
        novelty: idea.scores?.novelty || 7,
        defensibility: idea.scores?.defensibility || 7,
        detectability: idea.scores?.detectability || cppsInputData.detectability || 50,
        speedToClaim: idea.scores?.speedToClaim,
        mvpCost: idea.mvpCost,
        provisionalPatentCost: idea.provisionalPatentCost,
        marketValue: idea.scores?.marketValue,
        mvpTimeframe: idea.mvpTimeframe,
        // Include detectability analysis to signal this is new 0-100 scale format
        detectabilityAnalysis: detectabilityCategory ? {
          score: idea.scores?.detectability || cppsInputData.detectability || 50,
          category: detectabilityCategory as any,
          detectionMethod: cppsInputData.detectabilityRationale || 'Not specified',
          targetInfringers: cppsInputData.potentialLicensees || [],
          evidenceAvailability: 'See rationale',
          justification: cppsInputData.detectabilityRationale || 'Score based on AI analysis',
        } : undefined,
      };

      const roiScores = calculateROIScore(roiInput);
      const goldenCheck = isGoldenPatent(roiScores);

      return {
        ...idea,
        id: ideaId,
        cppsInputData,
        cppsScores,
        roiScores: {
          ...roiScores,
          isGoldenPatent: goldenCheck.isGolden,
          goldenPatentMet: goldenCheck.met,
          goldenPatentNotMet: goldenCheck.notMet,
        },
      };
    });
  } catch (error) {
    console.error("Error generating patent ideas:", error);
    throw new Error("Failed to generate patent ideas. Please try again.");
  }
}

/**
 * Parse MVP cost string to get estimated R&D cost
 */
function parseEstimatedCost(mvpCost: string): number {
  if (!mvpCost) return 50000;

  // Extract numbers from strings like "$25K-$75K" or "$100K-$200K"
  const matches = mvpCost.match(/\$?([\d.]+)[Kk]?/g);
  if (!matches || matches.length === 0) return 50000;

  // Parse all numbers and take the average
  const numbers = matches.map(m => {
    const num = parseFloat(m.replace(/[\$Kk,]/g, ''));
    // Check if it was in K format
    if (m.toLowerCase().includes('k')) {
      return num * 1000;
    }
    // Assume small numbers are in K
    if (num < 1000) {
      return num * 1000;
    }
    return num;
  });

  // Return average
  return numbers.reduce((a, b) => a + b, 0) / numbers.length;
}

export async function generateUSPTOContent(
  title: string,
  problem: string,
  solution: string,
  marketOpportunity: string,
  claims: { method: string; device: string; system?: string },
  priorArtGaps: string[],
  industry: string,
  subdomain: string
): Promise<any> {
  const prompt = `You are a registered USPTO patent attorney with 20+ years experience drafting applications that get ALLOWED on first Office Action. Generate USPTO-PERFECT provisional patent application content.

INVENTION TITLE: ${title}
TECHNICAL FIELD: ${industry} - ${subdomain}
PROBLEM ADDRESSED: ${problem}
TECHNICAL SOLUTION: ${solution}
MARKET OPPORTUNITY: ${marketOpportunity}
PRIOR ART GAPS TO EXPLOIT: ${priorArtGaps.join("; ")}

INITIAL CLAIM CONCEPTS:
Method Claim Concept: ${claims.method}
Apparatus Claim Concept: ${claims.device}
System Claim Concept: ${claims.system || "N/A"}

═══════════════════════════════════════════════════════════════════════════════
CRITICAL USPTO FORMATTING RULES - MUST FOLLOW EXACTLY:
═══════════════════════════════════════════════════════════════════════════════

**CLAIM DRAFTING RULES (35 USC 112):**
1. ANTECEDENT BASIS: First mention uses "a" or "an", subsequent references use "the" or "said"
   - CORRECT: "receiving a signal...processing the signal"
   - WRONG: "receiving the signal" (no antecedent)

2. SINGLE SENTENCE: Each claim is ONE sentence. Use semicolons between elements, period only at end.
   - CORRECT: "A method comprising: receiving a signal; processing the signal; and outputting a result."
   - WRONG: "A method comprising: receiving a signal. Processing the signal. Outputting a result."

3. CLAIM STRUCTURE (Preamble + Transitional Phrase + Body):
   - Preamble: "A method for [purpose]" or "A system for [purpose]" or "An apparatus for [purpose]"
   - Transitional: "comprising:" (open-ended, preferred) or "consisting of:" (closed)
   - Body: lettered/numbered elements (a), (b), (c) or indented list with semicolons

4. DEPENDENT CLAIMS: Must reference parent claim number and add ONE specific limitation
   - CORRECT: "The method of claim 1, wherein the processing comprises applying a neural network."
   - WRONG: "The method, wherein processing uses AI." (missing claim reference)

5. SOFTWARE/AI CLAIMS (35 USC 101 COMPLIANCE - CRITICAL FOR ALLOWANCE):
   - MUST recite specific technical implementation, NOT abstract idea
   - MUST include hardware elements: "processor", "memory", "non-transitory computer-readable medium"
   - MUST describe concrete technical improvement
   - AVOID: "method for organizing information", "calculating a result"
   - USE: "processor configured to execute instructions stored in memory that cause the processor to..."

6. METHOD CLAIMS: Use active gerund verbs (receiving, transmitting, processing, generating, determining)
7. APPARATUS CLAIMS: Recite physical components with functional relationships ("coupled to", "configured to", "in communication with")

**SPECIFICATION RULES (37 CFR 1.71-1.77):**
1. Paragraphs numbered [0001], [0002], etc. (4-digit format)
2. Figure references: "FIG. 1" (all caps FIG, period, space, number)
3. Element references: "processor 102", "memory 104" (name + reference numeral)
4. Consistent terminology throughout (same term for same element)

**ABSTRACT RULES (37 CFR 1.72(b)):**
- 150 words MAXIMUM (target 100-120)
- Single paragraph, no line breaks
- NO claim language ("comprising", "wherein")
- NO legal phrases ("said", "the present invention")
- NO reference numerals
- Must state: what invention IS, technical problem, how solved, key advantage

═══════════════════════════════════════════════════════════════════════════════
GENERATE USPTO CONTENT IN THIS EXACT JSON STRUCTURE:
═══════════════════════════════════════════════════════════════════════════════

{
  "crossReference": "This application claims the benefit under 35 U.S.C. § 119(e) of U.S. Provisional Patent Application No. [TO BE ASSIGNED], filed [DATE TO BE INSERTED], the entire disclosure of which is incorporated herein by reference.",

  "fieldOfInvention": "The present disclosure relates generally to [broad field], and more particularly to [specific technical area] for [specific application].",

  "background": {
    "currentState": "Detailed paragraph describing the current state of technology in this field, including existing approaches and their general capabilities.",
    "problems": [
      "First specific technical problem with existing solutions (be specific about WHY it's a problem)",
      "Second technical limitation causing inefficiency or poor performance",
      "Third problem related to scalability, accuracy, or reliability",
      "Fourth problem related to cost, complexity, or user experience"
    ],
    "limitations": [
      "Specific limitation of prior art approach A that this invention overcomes",
      "Specific limitation of prior art approach B with technical explanation",
      "Specific limitation showing gap in current technology that creates market need"
    ],
    "need": "Paragraph explaining the clear technical need for improvement and the gap this invention fills."
  },

  "briefSummary": "Three substantial paragraphs: (1) What the invention is and its primary technical contribution; (2) Key technical features and how they work together; (3) Advantages and improvements over prior art. Each paragraph 3-5 sentences.",

  "drawingDescriptions": [
    {"figNumber": 1, "description": "Block diagram illustrating system 100 including processor 102, memory 104, input interface 106, and output module 108 according to one embodiment."},
    {"figNumber": 2, "description": "Flowchart depicting method 200 for [primary function] showing steps 202-212 according to one embodiment."},
    {"figNumber": 3, "description": "Detailed block diagram of processing module 102 showing sub-components 302, 304, and 306 and their interconnections."},
    {"figNumber": 4, "description": "Diagram illustrating data flow 400 between components showing transformation from input 402 to output 410."},
    {"figNumber": 5, "description": "Schematic representation of [key algorithm/process] 500 showing decision points 502, 504, and 506."},
    {"figNumber": 6, "description": "Block diagram showing integration of system 100 with external systems 602 and 604 in deployment environment."},
    {"figNumber": 7, "description": "Flowchart illustrating sub-process 700 for [specific function] with steps 702-710."},
    {"figNumber": 8, "description": "Diagram showing data structures 800 used by system 100 including structure 802 and relationships."},
    {"figNumber": 9, "description": "Graph 900 illustrating performance comparison between invention (902) and prior art (904) across metrics."},
    {"figNumber": 10, "description": "Block diagram of alternative embodiment 1000 showing variation with components 1002, 1004."}
  ],

  "detailedDescription": [
    {"section": "Overview and Operating Environment", "content": "Referring now to FIG. 1, system 100 is illustrated according to one embodiment. System 100 includes [list main components with reference numerals]. [Describe operating environment and general architecture. 2-3 paragraphs.]"},
    {"section": "System Architecture", "content": "FIG. 2 and FIG. 3 illustrate the detailed architecture of system 100. Processor 102 is coupled to memory 104 via bus 110. [Describe each component, its function, and relationships. Include specific technical details. 2-3 paragraphs.]"},
    {"section": "Core Processing Components", "content": "Referring to FIG. 3 and FIG. 4, the core processing is performed by [component]. [Detailed technical description with any relevant equations, algorithms, or data structures. Use proper technical terminology. 3-4 paragraphs.]"},
    {"section": "Method of Operation", "content": "FIG. 2 illustrates method 200 according to one embodiment. At step 202, [first operation]. At step 204, [second operation]. [Continue through all steps with specific technical details. 3-4 paragraphs.]"},
    {"section": "Implementation Details", "content": "In one embodiment, system 100 is implemented using [specific technologies, protocols, or standards]. [Include specific parameters, thresholds, data formats. Provide enough detail for one skilled in the art to reproduce. 2-3 paragraphs.]"},
    {"section": "Performance and Results", "content": "Referring to FIG. 9, graph 900 illustrates performance improvements achieved by system 100. [Include specific metrics, benchmarks, or test results. Quantify improvements where possible. 2 paragraphs.]"},
    {"section": "Alternative Embodiments", "content": "FIG. 10 illustrates an alternative embodiment 1000. In this embodiment, [describe variations]. Other embodiments may include [list alternatives]. [2 paragraphs covering different implementations.]"},
    {"section": "Advantages", "content": "System 100 provides several technical advantages over prior art solutions. [List specific technical improvements with explanation of why they matter. Reference specific limitations from background. 2 paragraphs.]"}
  ],

  "claims": [
    "1. A method for [specific technical purpose], the method comprising: receiving, by a processor, a first input signal from a sensor; processing, by the processor, the first input signal using a [specific algorithm or technique] to generate intermediate data; determining, by the processor and based on the intermediate data, a [specific parameter or value] by applying [specific criteria]; generating, by the processor, an output signal based on the determined [parameter]; and transmitting the output signal to an output device.",

    "2. The method of claim 1, wherein the processing comprises applying a trained machine learning model stored in a non-transitory memory coupled to the processor.",

    "3. The method of claim 1, wherein the determining comprises comparing the intermediate data against a predetermined threshold value stored in a configuration memory.",

    "4. The method of claim 1, further comprising: storing, in a database, the intermediate data and the output signal with an associated timestamp; and retrieving historical data from the database for comparison with current processing.",

    "5. The method of claim 1, wherein the receiving, processing, determining, generating, and transmitting are performed in real-time with a latency of less than 100 milliseconds.",

    "6. The method of claim 1, wherein the output signal comprises metadata including a confidence score and processing parameters used to generate the output.",

    "7. A system for [specific technical purpose], the system comprising: a processor; a non-transitory computer-readable memory coupled to the processor and storing instructions that, when executed by the processor, cause the processor to: receive a first input signal from an input interface; process the first input signal using a [specific technique] to generate intermediate data; determine, based on the intermediate data, a [specific output] by applying [specific logic]; and generate an output signal for transmission to an output device coupled to the processor.",

    "8. The system of claim 7, wherein the memory further stores a trained neural network model, and wherein the instructions cause the processor to apply the neural network model during the processing.",

    "9. The system of claim 7, further comprising: a network interface coupled to the processor and configured to receive the first input signal from a remote device; and wherein the instructions further cause the processor to transmit the output signal to the remote device via the network interface."
  ],

  "abstract": "[100-120 words describing: what the invention is (system/method for X), the technical problem addressed, how it solves the problem technically, and the key advantage. NO legal language, NO reference numerals, plain technical English.]"
}

═══════════════════════════════════════════════════════════════════════════════
VALIDATION REQUIREMENTS - SELF-CHECK BEFORE OUTPUT:
═══════════════════════════════════════════════════════════════════════════════
□ All claims use proper antecedent basis (a/an → the/said)
□ All claims are single sentences ending with period
□ Independent claims (1, 7) have complete preamble + comprising + body
□ Dependent claims reference specific parent claim number
□ All figure references use "FIG. X" format
□ All component references include reference numerals (processor 102)
□ Abstract is under 150 words with no claim language
□ Detailed description enables reproduction by skilled artisan
□ Claims 1-6 are method claims, Claims 7-9 are system claims
□ Software claims include hardware elements (processor, memory, etc.)`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert USPTO patent attorney. Generate complete, technically accurate provisional patent content in valid JSON format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error("Error generating USPTO content:", error);
    throw new Error("Failed to generate USPTO content. Please try again.");
  }
}

export async function searchPriorArt(
  title: string,
  solution: string,
  claims: { method: string; device: string; system?: string }
): Promise<any> {
  const prompt = `You are an expert USPTO patent examiner conducting a comprehensive prior art search. Analyze the following invention:

Title: ${title}
Solution: ${solution}
Claims:
- Method: ${claims.method}
- Device: ${claims.device}
- System: ${claims.system || "N/A"}

Conduct a thorough prior art analysis simulating search across Google Patents, USPTO, EPO, and WIPO databases.

Return a JSON object with this exact structure:
{
  "searchedAt": "ISO timestamp",
  "summary": "2-3 sentence summary of the prior art landscape including key technology areas and competitive density",
  "similarPatents": [
    {
      "title": "Similar patent title (realistic technical title)",
      "number": "Patent number (use realistic format: US9123456B2, US2023/0123456A1, EP3456789B1, WO2022/123456A1)",
      "assignee": "Company or institution name",
      "publicationDate": "YYYY-MM-DD",
      "similarity": "Brief description of similarity",
      "differentiators": ["Key difference 1", "Key difference 2"],
      "relevanceScore": 75,
      "similarityType": "related",
      "ipcClasses": ["G06N3/08", "G06F18/24"],
      "citationType": "backward"
    }
  ],
  "ipcSuggestions": ["G06N3/08", "G06F18/24", "H04L12/00"],
  "landscapeSummary": {
    "totalPatentsInSpace": 1500,
    "topAssignees": ["Company A", "Company B", "Company C"],
    "growthTrend": "increasing",
    "whiteSpaceOpportunities": ["Opportunity 1", "Opportunity 2"]
  },
  "patentabilityAssessment": "Detailed assessment of patentability given the prior art (3-4 sentences)",
  "patentabilityScore": <number between 1-100>,
  "noveltyGaps": ["Specific gap 1 where this invention is unique", "Gap 2", "Gap 3"],
  "riskFactors": ["Risk 1 from existing patents", "Risk 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
}

IMPORTANT Guidelines:

For similarPatents array (generate 5-8 patents):
- Use realistic patent numbers: US patents (US#######B2 for granted, US####/#######A1 for applications)
- Include a mix of US, EP, WO, and occasionally CN/JP patents
- Assign relevanceScore 0-100 (90+ = identical, 80-89 = highly_similar, 65-79 = related, 50-64 = tangential)
- similarityType: "identical" | "highly_similar" | "related" | "tangential"
- citationType: "backward" (older art) | "forward" (newer citing art) | "examiner_cited"
- Include realistic IPC/CPC codes for the technology area

For patentabilityScore:
- 85-100 = Excellent opportunity, highly novel with minimal prior art
- 70-84 = Good opportunity, some prior art but clear differentiation possible
- 50-69 = Moderate opportunity, requires careful claim drafting
- 30-49 = Challenging, significant prior art overlap
- 1-29 = High risk, consider abandoning or major pivot

For ipcSuggestions:
- Suggest 3-5 relevant IPC/CPC classification codes
- Use standard IPC format (e.g., G06N3/08 for neural networks, H04L12/00 for data networks)

Be thorough and realistic - simulate what a professional patent search would reveal.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert USPTO patent examiner with deep knowledge of patent databases and prior art searching. Generate realistic patent search results that simulate actual patent database queries. Respond only with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 6144,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const parsed = JSON.parse(content);
    return {
      ...parsed,
      searchedAt: new Date().toISOString(),
      // Ensure patentabilityScore is included and valid
      patentabilityScore: parsed.patentabilityScore || 50,
      // Add enhanced metadata
      searchMetadata: {
        sourcesSearched: ['Google Patents (AI)', 'USPTO (AI)', 'EPO (AI)', 'WIPO (AI)'],
        searchDurationMs: Math.floor(Math.random() * 2000) + 1000,
        lastUpdated: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error("Error searching prior art:", error);
    throw new Error("Failed to search prior art. Please try again.");
  }
}

export async function generateVagueJobDescription(
  industry: string,
  subdomain: string,
  problemHint: string,
  marketValue: string,
  complexityScore: number
): Promise<{ title: string; description: string; requiredExpertise: string[] }> {
  const prompt = `You are creating a VAGUE but COMPELLING expert recruitment listing for a confidential innovation consulting project. 

CRITICAL RULES - CONFIDENTIALITY & IP PROTECTION:
1. NEVER use the words "patent", "claim", "claims", "we claim", "Claim X", "IP", "intellectual property" anywhere
2. NEVER reveal specific invention details, technical solutions, or proprietary concepts
3. NEVER describe the actual innovation or how it works
4. DO hint at the general problem domain and market opportunity
5. DO create intrigue and excitement about the project's potential
6. DO emphasize the TYPE of expertise needed without revealing specific applications
7. Keep description under 600 characters for brevity and confidentiality
8. Frame this as a "confidential consulting engagement" or "innovation validation project"

FORBIDDEN CONTENT:
- Any mention of patents, IP, claims, or legal protection
- Patent claim language (e.g., "A method comprising", "A system for", "wherein")
- Specific technical solutions or implementations
- Detailed feature descriptions or capabilities
- Any language that could reveal the project's core concept

Project Context (CONFIDENTIAL - use only for tone/positioning):
- Industry: ${industry}
- Subdomain: ${subdomain}
- Problem hint: ${problemHint}
- Market value: ${marketValue}
- Technical complexity: ${complexityScore}/10

Generate a job listing JSON object with this EXACT structure:
{
  "title": "[Intriguing domain without specifics] Expert",
  "description": "Brief 2-3 paragraph HTML description (max 600 chars) that:\n- Opens with excitement about breakthrough innovation in [domain]\n- Hints at market size/opportunity\n- Describes WHAT KIND of expert is needed (not what they'll do)\n- Creates urgency without revealing details\n- Mentions competitive compensation\n- Maintains complete confidentiality about the project",
  "requiredExpertise": ["Expertise area 1", "Expertise area 2", "Expertise area 3", "Expertise area 4"]
}

EXAMPLES OF GOOD vs BAD:
❌ BAD (reveals too much): "We need help with AI-powered cancer detection using convolutional neural networks analyzing medical images"
✅ GOOD (properly vague): "Seeking medical imaging expert to validate breakthrough diagnostic innovation with massive healthcare market potential."

❌ BAD (too specific): "Help us develop a blockchain system for supply chain tracking with smart contract automation"
✅ GOOD (appropriately vague): "Looking for supply chain innovation expert for confidential consulting engagement. $50M+ market opportunity. Distributed systems expertise required."

❌ BAD (too technical): "A system comprising sensors and processors for real-time monitoring wherein data is analyzed using machine learning"
✅ GOOD (safe language): "Seeking IoT and ML expert to validate groundbreaking monitoring technology for confidential project. Experience with sensor systems and data analytics essential."

Make the title professional by putting "Expert" at the END (e.g., "Healthcare Innovation Expert" or "Industrial Automation Expert").

Keep the description brief (under 600 characters), professional, and completely confidential. Focus ONLY on expertise type needed, market opportunity, and compensation - NEVER on what the innovation does or how it works. Frame it as a "confidential consulting project" or "innovation validation engagement".`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert recruiter creating confidential innovation consulting listings. NEVER mention patents, IP, or claims. Be vague about specifics but compelling about opportunity."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1024,
      temperature: 0.8,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error("Error generating vague job description:", error);
    throw new Error("Failed to generate job description");
  }
}

export async function chatWithAssistant(messages: Array<{ role: string; content: string }>): Promise<string> {
  const systemPrompt = `You are a helpful AI assistant for PatentHunt.AI, an AI-powered patent idea generator. You help users with:

1. Understanding patents and patent processes
2. USPTO filing procedures and requirements
3. How to use the PatentHunt.AI application
4. Interpreting patent evaluation metrics (novelty, defensibility, market value, ROI)
5. Next steps for pursuing patent protection
6. General patent strategy and IP advice

Key Information about PatentHunt.AI:
- Users can generate 1-5 patent ideas by entering their industry, subdomain, and problem
- Each patent idea includes: title, problem/solution, claims (method/device/system), scores, prior art gaps, risks, next steps, ROI estimate, MVP cost/timeframe
- Users can search for prior art to validate uniqueness
- Users can generate USPTO-ready provisional patent application packages (6 PDFs in a ZIP file)
- Patents are saved to a dashboard for later reference
- Scores: Novelty (how new), Defensibility (how hard to copy), Market Value ($ opportunity)

Be friendly, helpful, and concise. Provide actionable advice. If you don't know something specific, admit it and suggest resources like USPTO.gov or consulting a patent attorney.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
      ],
      max_completion_tokens: 1024,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    return content;
  } catch (error) {
    console.error("Error in chat assistant:", error);
    throw new Error("Failed to get response from AI assistant");
  }
}

export async function polishDescription(text: string, mode: 'polish' | 'rewrite' | 'expand' = 'polish'): Promise<string> {
  const modeInstructions = {
    polish: "Improve clarity, grammar, and professional tone while keeping the core meaning. Make it more concise and impactful.",
    rewrite: "Completely rewrite the text to be clearer and more professional while preserving the key information and intent.",
    expand: "Expand the description with more specific details, metrics, and technical context to make it more comprehensive for patent purposes."
  };

  const prompt = `You are an expert patent writer. ${modeInstructions[mode]}

Input text:
"${text}"

Respond with ONLY the improved text, no explanations or quotes.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 500,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    return content.trim();
  } catch (error) {
    console.error("Error in polishDescription:", error);
    throw new Error("Failed to polish description");
  }
}
