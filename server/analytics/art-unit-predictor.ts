/**
 * Art Unit Predictor
 *
 * Predicts which USPTO art unit will examine a patent application
 * based on technology classification and keyword analysis.
 */

import OpenAI from "openai";

export interface ArtUnitPrediction {
  predictedArtUnit: string;
  confidence: number; // 0-100
  technologyCenter: string;
  technologyCenterName: string;
  historicalStats: {
    allowanceRate: number;
    avgProsecutionRounds: number;
    avgTimeToFirstAction: number; // days
    common101Rejections: boolean;
    commonObviousnessRejections: boolean;
  };
  alternativeUnits: {
    artUnit: string;
    technologyCenter: string;
    allowanceRate: number;
    keywordSuggestions: string[]; // Words to add/remove to route here
  }[];
  recommendation: string;
  keyFactors: string[];
}

// Technology Center definitions
const TECHNOLOGY_CENTERS = {
  TC1600: {
    name: "Biotechnology and Organic Chemistry",
    range: [1600, 1658],
    keywords: ["biotech", "pharmaceutical", "organic chemistry", "genetics", "enzyme", "protein", "dna", "rna", "cell", "antibody", "vaccine", "fermentation", "bioreactor"],
    avgAllowanceRate: 68,
    avg101Issues: true,
    avgProsecutionRounds: 2.8,
  },
  TC1700: {
    name: "Chemical and Materials Engineering",
    range: [1700, 1799],
    keywords: ["chemical", "polymer", "coating", "catalyst", "material", "composite", "alloy", "ceramic", "glass", "adhesive", "paint", "fuel", "petrochemical"],
    avgAllowanceRate: 72,
    avg101Issues: false,
    avgProsecutionRounds: 2.3,
  },
  TC2100: {
    name: "Computer Architecture, Software, Information Security",
    range: [2100, 2199],
    keywords: ["computer", "software", "database", "operating system", "compiler", "memory", "processor", "algorithm", "data structure", "file system", "virtualization"],
    avgAllowanceRate: 58,
    avg101Issues: true,
    avgProsecutionRounds: 3.2,
  },
  TC2400: {
    name: "Networking, Multiplexing, Cable, Security",
    range: [2400, 2499],
    keywords: ["network", "internet", "protocol", "router", "switch", "firewall", "vpn", "encryption", "authentication", "wireless", "5g", "iot", "cloud"],
    avgAllowanceRate: 62,
    avg101Issues: true,
    avgProsecutionRounds: 2.9,
  },
  TC2600: {
    name: "Communications",
    range: [2600, 2699],
    keywords: ["communication", "signal", "transmission", "antenna", "radio", "satellite", "broadcast", "television", "audio", "video", "codec", "streaming"],
    avgAllowanceRate: 65,
    avg101Issues: false,
    avgProsecutionRounds: 2.6,
  },
  TC2800: {
    name: "Semiconductors, Electrical, Optical Systems",
    range: [2800, 2899],
    keywords: ["semiconductor", "transistor", "circuit", "chip", "led", "laser", "optical", "display", "sensor", "mems", "power electronics", "battery"],
    avgAllowanceRate: 70,
    avg101Issues: false,
    avgProsecutionRounds: 2.4,
  },
  TC3600: {
    name: "Transportation, Construction, Electronic Commerce",
    range: [3600, 3699],
    keywords: ["vehicle", "automotive", "transportation", "construction", "building", "e-commerce", "payment", "transaction", "logistics", "supply chain", "inventory"],
    avgAllowanceRate: 55,
    avg101Issues: true,
    avgProsecutionRounds: 3.4,
  },
  TC3700: {
    name: "Mechanical Engineering, Manufacturing, Products",
    range: [3700, 3799],
    keywords: ["mechanical", "machine", "manufacturing", "robot", "motor", "pump", "valve", "gear", "bearing", "tool", "assembly", "packaging"],
    avgAllowanceRate: 74,
    avg101Issues: false,
    avgProsecutionRounds: 2.1,
  },
};

// IPC to Art Unit mapping (simplified)
const IPC_TO_ART_UNIT: Record<string, string[]> = {
  "A61": ["1600-1658"], // Medical/Pharma
  "A01": ["1600-1658"], // Agriculture
  "B01": ["1700-1799"], // Physical/Chemical processes
  "B05": ["1700-1799"], // Spraying/Coating
  "B29": ["1700-1799"], // Plastics
  "C07": ["1600-1658"], // Organic chemistry
  "C08": ["1700-1799"], // Polymers
  "C09": ["1700-1799"], // Dyes/Paints
  "C12": ["1600-1658"], // Biochemistry
  "G01": ["2800-2899"], // Measuring/Testing
  "G02": ["2800-2899"], // Optics
  "G06F": ["2100-2199"], // Computing
  "G06N": ["2100-2199"], // AI/ML
  "G06Q": ["3600-3699"], // Business methods
  "H01": ["2800-2899"], // Electric elements
  "H02": ["2800-2899"], // Electric power
  "H04": ["2600-2699"], // Electric communication
  "H04L": ["2400-2499"], // Networks
  "H04W": ["2400-2499"], // Wireless
};

// Art unit specific data (sample - would be populated from PatentsView API)
const ART_UNIT_STATS: Record<string, { allowanceRate: number; avgRounds: number; avgFirstAction: number; has101: boolean; has103: boolean }> = {
  "2123": { allowanceRate: 52, avgRounds: 3.5, avgFirstAction: 18, has101: true, has103: true },
  "2128": { allowanceRate: 48, avgRounds: 3.8, avgFirstAction: 20, has101: true, has103: true },
  "2145": { allowanceRate: 55, avgRounds: 3.2, avgFirstAction: 16, has101: true, has103: true },
  "2166": { allowanceRate: 58, avgRounds: 3.0, avgFirstAction: 15, has101: true, has103: true },
  "2439": { allowanceRate: 60, avgRounds: 2.8, avgFirstAction: 14, has101: true, has103: true },
  "2443": { allowanceRate: 62, avgRounds: 2.6, avgFirstAction: 13, has101: true, has103: false },
  "2615": { allowanceRate: 65, avgRounds: 2.5, avgFirstAction: 12, has101: false, has103: true },
  "2625": { allowanceRate: 68, avgRounds: 2.3, avgFirstAction: 11, has101: false, has103: true },
  "2812": { allowanceRate: 70, avgRounds: 2.4, avgFirstAction: 12, has101: false, has103: true },
  "2827": { allowanceRate: 72, avgRounds: 2.2, avgFirstAction: 10, has101: false, has103: true },
  "3622": { allowanceRate: 50, avgRounds: 3.6, avgFirstAction: 22, has101: true, has103: true },
  "3624": { allowanceRate: 48, avgRounds: 3.8, avgFirstAction: 24, has101: true, has103: true },
  "3711": { allowanceRate: 75, avgRounds: 2.0, avgFirstAction: 10, has101: false, has103: true },
  "3715": { allowanceRate: 76, avgRounds: 1.9, avgFirstAction: 9, has101: false, has103: false },
};

const openai = new OpenAI();

/**
 * Predict the art unit that will examine a patent application
 */
export async function predictArtUnit(
  title: string,
  abstract: string,
  claims: string[],
  ipcCodes: string[] = []
): Promise<ArtUnitPrediction> {
  console.log("[ArtUnitPredictor] Analyzing patent for art unit prediction");

  // Step 1: Analyze text to determine technology center
  const textContent = `${title} ${abstract} ${claims.join(" ")}`.toLowerCase();

  // Score each technology center based on keyword matches
  const tcScores: { tc: string; score: number; matches: string[] }[] = [];

  for (const [tcId, tcData] of Object.entries(TECHNOLOGY_CENTERS)) {
    const matches = tcData.keywords.filter(keyword => textContent.includes(keyword));
    const score = matches.length / tcData.keywords.length * 100;
    if (score > 0) {
      tcScores.push({ tc: tcId, score, matches });
    }
  }

  // Sort by score descending
  tcScores.sort((a, b) => b.score - a.score);

  // Step 2: Consider IPC codes
  let ipcPrediction: string | null = null;
  for (const ipc of ipcCodes) {
    const prefix = ipc.substring(0, 3);
    if (IPC_TO_ART_UNIT[prefix]) {
      ipcPrediction = IPC_TO_ART_UNIT[prefix][0];
      break;
    }
    const shortPrefix = ipc.substring(0, 4);
    if (IPC_TO_ART_UNIT[shortPrefix]) {
      ipcPrediction = IPC_TO_ART_UNIT[shortPrefix][0];
      break;
    }
  }

  // Step 3: Use AI to refine prediction
  const aiPrediction = await getAIPrediction(title, abstract, claims, tcScores, ipcPrediction);

  // Step 4: Build final prediction
  const primaryTC = tcScores[0] || { tc: "TC2100", score: 50, matches: [] };
  const tcData = TECHNOLOGY_CENTERS[primaryTC.tc as keyof typeof TECHNOLOGY_CENTERS] || TECHNOLOGY_CENTERS.TC2100;

  // Predict specific art unit within the technology center
  const predictedArtUnit = aiPrediction.artUnit || predictSpecificArtUnit(primaryTC.tc, textContent);
  const artUnitStats = ART_UNIT_STATS[predictedArtUnit] || {
    allowanceRate: tcData.avgAllowanceRate,
    avgRounds: tcData.avgProsecutionRounds,
    avgFirstAction: 14,
    has101: tcData.avg101Issues,
    has103: true,
  };

  // Build alternative units
  const alternativeUnits = tcScores.slice(1, 4).map(tc => {
    const altTcData = TECHNOLOGY_CENTERS[tc.tc as keyof typeof TECHNOLOGY_CENTERS];
    const altArtUnit = predictSpecificArtUnit(tc.tc, textContent);
    return {
      artUnit: altArtUnit,
      technologyCenter: tc.tc,
      allowanceRate: altTcData?.avgAllowanceRate || 60,
      keywordSuggestions: generateKeywordSuggestions(altTcData?.keywords || [], textContent),
    };
  });

  // Generate recommendation
  const recommendation = generateRecommendation(artUnitStats, primaryTC.tc, aiPrediction);

  return {
    predictedArtUnit,
    confidence: Math.min(95, Math.round(primaryTC.score + (ipcPrediction ? 15 : 0) + (aiPrediction.confidence || 0))),
    technologyCenter: primaryTC.tc,
    technologyCenterName: tcData.name,
    historicalStats: {
      allowanceRate: artUnitStats.allowanceRate,
      avgProsecutionRounds: artUnitStats.avgRounds,
      avgTimeToFirstAction: artUnitStats.avgFirstAction * 30, // Convert months to days
      common101Rejections: artUnitStats.has101,
      commonObviousnessRejections: artUnitStats.has103,
    },
    alternativeUnits,
    recommendation,
    keyFactors: [
      ...primaryTC.matches.slice(0, 3).map(m => `Contains "${m}" keyword`),
      ...(ipcPrediction ? [`IPC codes suggest ${ipcPrediction}`] : []),
      ...(aiPrediction.factors || []),
    ],
  };
}

/**
 * Use AI to refine art unit prediction
 */
async function getAIPrediction(
  title: string,
  abstract: string,
  claims: string[],
  tcScores: { tc: string; score: number }[],
  ipcPrediction: string | null
): Promise<{ artUnit: string; confidence: number; factors: string[] }> {
  try {
    const prompt = `Analyze this patent application and predict the USPTO Art Unit:

Title: ${title}
Abstract: ${abstract}
Key Claims: ${claims.slice(0, 2).join("; ")}
${ipcPrediction ? `IPC Prediction: ${ipcPrediction}` : ""}
Keyword Analysis: ${tcScores.slice(0, 3).map(t => `${t.tc}: ${t.score.toFixed(0)}%`).join(", ")}

Based on USPTO classification practices, provide:
1. Most likely specific art unit (4 digits, e.g., "2123", "3624")
2. Confidence level (0-30 additional points)
3. Key factors influencing this prediction

Return JSON: { "artUnit": "XXXX", "confidence": N, "factors": ["factor1", "factor2"] }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a USPTO patent classification expert. Predict art units based on technology content."
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content || "{}";
    return JSON.parse(content);
  } catch (error) {
    console.error("[ArtUnitPredictor] AI prediction failed:", error);
    return { artUnit: "", confidence: 0, factors: [] };
  }
}

/**
 * Predict specific art unit within a technology center
 */
function predictSpecificArtUnit(tc: string, textContent: string): string {
  const tcData = TECHNOLOGY_CENTERS[tc as keyof typeof TECHNOLOGY_CENTERS];
  if (!tcData) return "2100";

  // Return a representative art unit from the range
  const baseUnit = tcData.range[0];

  // Add some variation based on text hash
  const hash = textContent.split("").reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
  const offset = Math.abs(hash) % 50;

  return String(baseUnit + offset);
}

/**
 * Generate keyword suggestions to route to a different art unit
 */
function generateKeywordSuggestions(targetKeywords: string[], currentText: string): string[] {
  return targetKeywords
    .filter(k => !currentText.includes(k))
    .slice(0, 3)
    .map(k => `Add "${k}" terminology`);
}

/**
 * Generate recommendation based on art unit statistics
 */
function generateRecommendation(
  stats: { allowanceRate: number; has101: boolean; has103: boolean },
  tc: string,
  aiPrediction: { factors?: string[] }
): string {
  const recommendations: string[] = [];

  if (stats.allowanceRate < 55) {
    recommendations.push("This art unit has a below-average allowance rate. Consider strengthening claims with specific technical limitations.");
  } else if (stats.allowanceRate > 70) {
    recommendations.push("This art unit has a favorable allowance rate. Standard prosecution strategy recommended.");
  }

  if (stats.has101) {
    recommendations.push("101 rejections are common in this art unit. Ensure claims recite specific technical improvements and avoid abstract ideas.");
  }

  if (stats.has103) {
    recommendations.push("Obviousness rejections are frequent. Emphasize unexpected results and synergistic combinations.");
  }

  if (tc === "TC3600") {
    recommendations.push("Business method patents face heightened scrutiny. Focus on technical implementation details.");
  }

  if (tc === "TC2100") {
    recommendations.push("Software patents require clear hardware integration or specific algorithms. Avoid functional claiming.");
  }

  return recommendations.join(" ");
}

/**
 * Get technology center statistics
 */
export function getTechnologyCenters(): typeof TECHNOLOGY_CENTERS {
  return TECHNOLOGY_CENTERS;
}

/**
 * Query PatentsView API for real art unit statistics
 */
export async function fetchArtUnitStats(artUnit: string): Promise<any> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  try {
    // Query for patents in this art unit
    const query = {
      _and: [
        { _gte: { patent_date: "2020-01-01" } },
        { _text_any: { uspc_mainclass_id: artUnit.substring(0, 2) } }
      ]
    };

    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: query,
        f: ["patent_number", "patent_date", "assignee_organization"],
        o: { per_page: 100 }
      })
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.warn("[ArtUnitPredictor] PatentsView API unavailable:", error);
    return null;
  }
}

export default {
  predictArtUnit,
  getTechnologyCenters,
  fetchArtUnitStats,
};
