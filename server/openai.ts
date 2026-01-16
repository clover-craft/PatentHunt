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
    - detectability: 1-10 (CRITICAL for monetization - how easily can we catch infringers?)
    - detectabilityRationale: Brief explanation of why this detectability score
    - monetizationPath: "license" | "assign" | "enforce" | "defensive" (primary strategy)
    - potentialLicensees: Array of 3-5 company names who would license this

15. Detectability Score (1-10) - CRITICAL for patent monetization:
    - 10: Fully scriptable detection (public APIs, visible SaaS features)
    - 9: Easily observable online (public websites, app store behavior)
    - 8: Observable with basic tools (browser devtools, network traffic)
    - 7: Requires account access (B2B SaaS after login, free trials)
    - 6: Requires specific conditions (certain use cases only)
    - 5: Manual inspection needed (hardware teardown, decompilation)
    - 4: Insider knowledge helpful (need expertise to detect)
    - 3: Behind corporate firewall (internal enterprise tools)
    - 2: Deeply hidden (backend algorithms only)
    - 1: Essentially undetectable (trade secret territory)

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
        "detectability": 8,
        "marketValue": "$5M",
        "monetizationPotential": "$500K-$2M"
      },
      "cppsInputData": {
        "trlLevel": 4,
        "regulatoryPathway": "none",
        "competitiveDensity": "moderate",
        "priorArtSimilarity": 25,
        "tamTier": "1b-10b",
        "detectability": 8,
        "detectabilityRationale": "Infringement visible via public API behavior and web UI features",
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

    const parsed = JSON.parse(content);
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
      const roiInput: ROIScoreInput = {
        novelty: idea.scores?.novelty || 7,
        defensibility: idea.scores?.defensibility || 7,
        detectability: idea.scores?.detectability || cppsInputData.detectability || 5,
        speedToClaim: idea.scores?.speedToClaim,
        mvpCost: idea.mvpCost,
        provisionalPatentCost: idea.provisionalPatentCost,
        marketValue: idea.scores?.marketValue,
        mvpTimeframe: idea.mvpTimeframe,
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
  const prompt = `You are an expert patent attorney drafting a USPTO provisional patent application. Generate COMPLETE USPTO-COMPLIANT content.

INVENTION TITLE: ${title}
FIELD: ${industry} - ${subdomain}
PROBLEM: ${problem}
SOLUTION: ${solution}
MARKET OPPORTUNITY: ${marketOpportunity}
PRIOR ART GAPS: ${priorArtGaps.join(", ")}

CLAIMS PROVIDED:
Method: ${claims.method}
Device: ${claims.device}
System: ${claims.system || "N/A"}

Generate USPTO provisional application content following this EXACT structure:

{
  "fieldOfInvention": "1 paragraph describing the technical field and domain",
  "background": {
    "currentState": "1 paragraph describing current state of technology",
    "problems": ["Problem 1 from existing tech", "Problem 2", "Problem 3", "Problem 4"],
    "limitations": ["Limitation 1 of prior art", "Limitation 2", "Limitation 3"],
    "need": "1 paragraph describing the need for this invention"
  },
  "briefSummary": "3 paragraphs summarizing the invention, its key features, and advantages",
  "drawingDescriptions": [
    {"figNumber": 1, "description": "System architecture overview showing..."},
    {"figNumber": 2, "description": "Process flowchart illustrating..."},
    {"figNumber": 3, "description": "Component 1 diagram depicting..."},
    {"figNumber": 4, "description": "Component 2 diagram showing..."},
    {"figNumber": 5, "description": "Component 3 detailed view..."},
    {"figNumber": 6, "description": "Component combination and interaction..."},
    {"figNumber": 7, "description": "Threshold selection mechanism..."},
    {"figNumber": 8, "description": "Selective process implementation..."},
    {"figNumber": 9, "description": "Example outputs and results..."},
    {"figNumber": 10, "description": "Performance comparison chart..."}
  ],
  "detailedDescription": [
    {"section": "Overview", "content": "Detailed technical description with reference to FIG. 1..."},
    {"section": "System Architecture", "content": "Description referencing FIG. 2 and FIG. 3..."},
    {"section": "Core Components", "content": "Technical details with equations if applicable, referencing FIG. 4-6..."},
    {"section": "Processing Method", "content": "Step-by-step process description referencing FIG. 7-8..."},
    {"section": "Implementation Details", "content": "Specific implementation with technical parameters..."},
    {"section": "Performance Analysis", "content": "Results and metrics referencing FIG. 9-10..."},
    {"section": "Variations", "content": "Alternative embodiments and configurations..."},
    {"section": "Advantages", "content": "Summary of technical and commercial advantages..."}
  ],
  "claims": [
    "1. A method comprising: (a) ${claims.method.split(':')[1]?.trim() || 'first step'}; (b) analyzing...; (c) determining...; (d) applying...; (e) generating...; (f) validating...; (g) outputting...; (h) storing results.",
    "2. The method of claim 1, wherein the analyzing step comprises evaluating multiple parameters simultaneously.",
    "3. The method of claim 1, wherein the determining step uses adaptive thresholds based on input characteristics.",
    "4. The method of claim 1, further comprising iterative refinement of results.",
    "5. The method of claim 1, wherein the method is performed in real-time with latency under 100ms.",
    "6. The method of claim 1, wherein the outputting includes detailed metadata and confidence scores.",
    "7. A system comprising: (a) ${claims.device.split(':')[1]?.trim() || 'first component'}; (b) a processing module; (c) an analysis engine; (d) a data storage unit; (e) an interface component; (f) a validation module; (g) an output generator; (h) a control system.",
    "8. The system of claim 7, wherein the processing module operates with parallel processing capabilities.",
    "9. The system of claim 7, wherein the system includes machine learning models for adaptive optimization."
  ],
  "abstract": "Single paragraph 80-120 words (MUST NOT exceed 150 words per USPTO 37 CFR 1.72(b)) describing the invention, problem solved, key technical approach, and main advantages. NO equations, NO claim language, NO legal jargon."
}

REQUIREMENTS:
- Field of Invention: 1 concise paragraph
- Background: 4 problems, 3 limitations, substantive descriptions
- Brief Summary: Exactly 3 paragraphs
- Drawings: Exactly 10 figure descriptions, technically detailed
- Detailed Description: 8 sections, reference specific figures
- Claims: 9 total (Claims 1 and 7 are independent, 2-6 depend on 1, 8-9 depend on 7)
- Abstract: 80-120 words MAX (USPTO limit is 150), NO equations, plain language
- All content must be technically accurate and USPTO-compliant`;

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
