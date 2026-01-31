import { GoogleGenAI } from "@google/genai";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import type { PatentIdea, NextStep } from "@shared/schema";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY!,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL!,
  },
});

interface DeepResearchInput {
  patentId: string;
  ideaId: string;
  idea: PatentIdea;
  industry: string;
  subdomain: string;
  userId?: string;
}

export async function generateDeepResearch(input: DeepResearchInput): Promise<string> {
  const { patentId, ideaId, idea, industry, subdomain, userId } = input;
  const startTime = Date.now();

  const existingResearch = await storage.getDeepResearchByPatentIdea(patentId, ideaId);
  if (existingResearch && existingResearch.status === "completed") {
    return existingResearch.id;
  }

  const research = await storage.createDeepResearch({
    patentId,
    ideaId,
    userId: userId || null,
    status: "processing",
  });

  try {
    const prompt = buildDeepResearchPrompt(idea, industry, subdomain);
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    const responseText = response.text || "";
    const parsedResponse = parseDeepResearchResponse(responseText);
    const nextSteps = generateNextSteps(idea, parsedResponse);
    
    const processingTime = Date.now() - startTime;

    await storage.updateDeepResearch(research.id, {
      status: "completed",
      executiveSummary: parsedResponse.executiveSummary,
      marketAnalysis: parsedResponse.marketAnalysis,
      competitiveLandscape: parsedResponse.competitiveLandscape,
      technicalFeasibility: parsedResponse.technicalFeasibility,
      ipStrategy: parsedResponse.ipStrategy,
      implementationRoadmap: parsedResponse.implementationRoadmap,
      riskAssessment: parsedResponse.riskAssessment,
      recommendations: parsedResponse.recommendations,
      nextSteps,
      modelUsed: "gemini-2.5-flash",
      processingTimeMs: processingTime,
    });

    return research.id;
  } catch (error) {
    console.error("Error generating deep research:", error);
    await storage.updateDeepResearch(research.id, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });
    throw error;
  }
}

function buildDeepResearchPrompt(idea: PatentIdea, industry: string, subdomain: string): string {
  return `You are a senior patent strategy consultant and technology analyst. Conduct a comprehensive deep-dive research analysis for the following patent idea.

## Patent Idea Details
**Industry:** ${industry}
**Subdomain:** ${subdomain}
**Title:** ${idea.title}
**Problem:** ${idea.problem}
**Solution:** ${idea.solution}
**Market Opportunity:** ${idea.marketOpportunity}
**Claims:** ${JSON.stringify(idea.claims)}
**Prior Art Gaps:** ${idea.priorArtGaps?.join(", ") || "N/A"}
**Risks:** ${idea.risks?.join(", ") || "N/A"}

## Analysis Scores
- Novelty: ${idea.scores?.novelty || "N/A"}/10
- Defensibility: ${idea.scores?.defensibility || "N/A"}/10
- Speed to Claim: ${idea.scores?.speedToClaim || "N/A"}/10
- Detectability: ${idea.scores?.detectability || "N/A"}/10
- Market Value: ${idea.scores?.marketValue || "N/A"}

Please provide a detailed analysis in the following format. Use markdown formatting within each section.

---EXECUTIVE_SUMMARY---
Provide a 2-3 paragraph executive summary of the patent opportunity, its market potential, and strategic value.

---MARKET_ANALYSIS---
Analyze the target market for this innovation:
- Market size and growth projections
- Target customer segments
- Adoption drivers and barriers
- Revenue potential and pricing strategy considerations

---COMPETITIVE_LANDSCAPE---
Map the competitive environment:
- Key competitors and their positions
- Existing patents in this space
- Potential licensing opportunities
- Barriers to entry for competitors

---TECHNICAL_FEASIBILITY---
Assess the technical aspects:
- Technology readiness level
- Required expertise and resources
- Development timeline estimates
- Technical risks and mitigation strategies

---IP_STRATEGY---
Recommend intellectual property strategy:
- Patent claim scope recommendations
- International filing considerations
- Trade secret vs. patent tradeoffs
- Portfolio building opportunities

---IMPLEMENTATION_ROADMAP---
Provide a phased implementation plan:
- Phase 1: Proof of concept (timeline, resources)
- Phase 2: MVP development (timeline, resources)
- Phase 3: Market launch (timeline, resources)
- Key milestones and decision points

---RISK_ASSESSMENT---
Identify and analyze risks:
- Technical risks
- Market risks
- Competitive risks
- Regulatory and legal risks
- Mitigation strategies for each

---RECOMMENDATIONS---
Provide strategic recommendations:
- Overall recommendation (proceed/modify/abandon)
- Priority actions to take immediately
- Long-term strategic considerations
- Key success factors
`;
}

interface ParsedResearchResponse {
  executiveSummary: string;
  marketAnalysis: string;
  competitiveLandscape: string;
  technicalFeasibility: string;
  ipStrategy: string;
  implementationRoadmap: string;
  riskAssessment: string;
  recommendations: string;
}

function parseDeepResearchResponse(response: string): ParsedResearchResponse {
  const sections: ParsedResearchResponse = {
    executiveSummary: "",
    marketAnalysis: "",
    competitiveLandscape: "",
    technicalFeasibility: "",
    ipStrategy: "",
    implementationRoadmap: "",
    riskAssessment: "",
    recommendations: "",
  };

  const sectionMap: { [key: string]: keyof ParsedResearchResponse } = {
    "EXECUTIVE_SUMMARY": "executiveSummary",
    "MARKET_ANALYSIS": "marketAnalysis",
    "COMPETITIVE_LANDSCAPE": "competitiveLandscape",
    "TECHNICAL_FEASIBILITY": "technicalFeasibility",
    "IP_STRATEGY": "ipStrategy",
    "IMPLEMENTATION_ROADMAP": "implementationRoadmap",
    "RISK_ASSESSMENT": "riskAssessment",
    "RECOMMENDATIONS": "recommendations",
  };

  for (const [marker, key] of Object.entries(sectionMap)) {
    const regex = new RegExp(`---${marker}---([\\s\\S]*?)(?=---[A-Z_]+---|$)`);
    const match = response.match(regex);
    if (match && match[1]) {
      sections[key] = match[1].trim();
    }
  }

  if (!sections.executiveSummary && response) {
    sections.executiveSummary = response.substring(0, 1000);
  }

  return sections;
}

function generateNextSteps(idea: PatentIdea, research: ParsedResearchResponse): NextStep[] {
  const steps: NextStep[] = [];
  const noveltyScore = idea.scores?.novelty || 5;
  const defensibilityScore = idea.scores?.defensibility || 5;

  steps.push({
    id: randomUUID(),
    title: "Conduct Prior Art Search",
    description: "Perform a comprehensive prior art search to validate novelty claims and identify potential conflicts.",
    priority: noveltyScore < 7 ? "high" : "medium",
    category: "research",
    completed: false,
  });

  steps.push({
    id: randomUUID(),
    title: "Request Expert Review",
    description: "Have a subject matter expert review the technical claims and implementation feasibility.",
    priority: "high",
    category: "technical",
    completed: false,
  });

  if (defensibilityScore >= 7) {
    steps.push({
      id: randomUUID(),
      title: "Draft Provisional Patent Application",
      description: "Prepare a provisional patent application to secure priority date.",
      priority: "high",
      category: "legal",
      completed: false,
    });
  }

  steps.push({
    id: randomUUID(),
    title: "Identify Potential Licensees",
    description: "Research and list potential companies that could benefit from licensing this technology.",
    priority: "medium",
    category: "business",
    completed: false,
  });

  steps.push({
    id: randomUUID(),
    title: "Develop MVP Roadmap",
    description: "Create a detailed roadmap for developing a minimum viable product to demonstrate the innovation.",
    priority: "medium",
    category: "technical",
    completed: false,
  });

  steps.push({
    id: randomUUID(),
    title: "Analyze Competitive Filing Activity",
    description: "Monitor recent patent filings from competitors in this technology area.",
    priority: "low",
    category: "research",
    completed: false,
  });

  return steps;
}

export async function getDeepResearchStatus(researchId: string) {
  return storage.getDeepResearchById(researchId);
}
