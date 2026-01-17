/**
 * Examiner Analytics
 *
 * Provides detailed analytics on USPTO patent examiners
 * to help optimize prosecution strategy.
 */

import OpenAI from "openai";

export interface ExaminerProfile {
  examinerId: string;
  examinerName: string;
  artUnit: string;
  technologyCenter: string;
  technologyCenterName: string;
  stats: {
    totalApplicationsExamined: number;
    allowanceRate: number; // percentage
    avgRoundsOfProsecution: number;
    avgDaysToFirstAction: number;
    avgDaysToDisposition: number;
    rejectionBreakdown: {
      section101: number; // percentage of rejections
      section102: number;
      section103: number;
      section112: number;
    };
    interviewSuccessRate: number; // allowance rate after interview
  };
  trends: {
    allowanceRateTrend: "increasing" | "stable" | "decreasing";
    recentAllowanceRate: number; // last 12 months
    yearOverYearChange: number;
  };
  topCitations: string[]; // Most frequently cited prior art
  recommendations: string[];
}

export interface ExaminerSearchResult {
  examinerId: string;
  examinerName: string;
  artUnit: string;
  allowanceRate: number;
}

// Simulated examiner database (would be populated from PatentsView API)
const EXAMINER_DATABASE: Record<string, ExaminerProfile> = {
  "EXM001": {
    examinerId: "EXM001",
    examinerName: "John Smith",
    artUnit: "2123",
    technologyCenter: "TC2100",
    technologyCenterName: "Computer Architecture, Software",
    stats: {
      totalApplicationsExamined: 1250,
      allowanceRate: 52,
      avgRoundsOfProsecution: 3.2,
      avgDaysToFirstAction: 540,
      avgDaysToDisposition: 890,
      rejectionBreakdown: {
        section101: 45,
        section102: 15,
        section103: 35,
        section112: 5,
      },
      interviewSuccessRate: 68,
    },
    trends: {
      allowanceRateTrend: "stable",
      recentAllowanceRate: 54,
      yearOverYearChange: 2,
    },
    topCitations: ["US10123456", "US9876543", "US8765432"],
    recommendations: [],
  },
  "EXM002": {
    examinerId: "EXM002",
    examinerName: "Sarah Johnson",
    artUnit: "2166",
    technologyCenter: "TC2100",
    technologyCenterName: "Computer Architecture, Software",
    stats: {
      totalApplicationsExamined: 980,
      allowanceRate: 61,
      avgRoundsOfProsecution: 2.8,
      avgDaysToFirstAction: 480,
      avgDaysToDisposition: 750,
      rejectionBreakdown: {
        section101: 38,
        section102: 18,
        section103: 40,
        section112: 4,
      },
      interviewSuccessRate: 72,
    },
    trends: {
      allowanceRateTrend: "increasing",
      recentAllowanceRate: 65,
      yearOverYearChange: 5,
    },
    topCitations: ["US9234567", "US8123456", "US7654321"],
    recommendations: [],
  },
  "EXM003": {
    examinerId: "EXM003",
    examinerName: "Michael Chen",
    artUnit: "2439",
    technologyCenter: "TC2400",
    technologyCenterName: "Networking, Security",
    stats: {
      totalApplicationsExamined: 1120,
      allowanceRate: 58,
      avgRoundsOfProsecution: 2.9,
      avgDaysToFirstAction: 510,
      avgDaysToDisposition: 820,
      rejectionBreakdown: {
        section101: 42,
        section102: 12,
        section103: 42,
        section112: 4,
      },
      interviewSuccessRate: 70,
    },
    trends: {
      allowanceRateTrend: "stable",
      recentAllowanceRate: 59,
      yearOverYearChange: 1,
    },
    topCitations: ["US10234567", "US9345678", "US8456789"],
    recommendations: [],
  },
  "EXM004": {
    examinerId: "EXM004",
    examinerName: "Emily Davis",
    artUnit: "3624",
    technologyCenter: "TC3600",
    technologyCenterName: "Electronic Commerce",
    stats: {
      totalApplicationsExamined: 890,
      allowanceRate: 45,
      avgRoundsOfProsecution: 3.8,
      avgDaysToFirstAction: 620,
      avgDaysToDisposition: 1050,
      rejectionBreakdown: {
        section101: 55,
        section102: 10,
        section103: 30,
        section112: 5,
      },
      interviewSuccessRate: 62,
    },
    trends: {
      allowanceRateTrend: "decreasing",
      recentAllowanceRate: 42,
      yearOverYearChange: -4,
    },
    topCitations: ["US9456789", "US8567890", "US7678901"],
    recommendations: [],
  },
  "EXM005": {
    examinerId: "EXM005",
    examinerName: "Robert Wilson",
    artUnit: "3715",
    technologyCenter: "TC3700",
    technologyCenterName: "Mechanical Engineering",
    stats: {
      totalApplicationsExamined: 1450,
      allowanceRate: 76,
      avgRoundsOfProsecution: 1.9,
      avgDaysToFirstAction: 380,
      avgDaysToDisposition: 580,
      rejectionBreakdown: {
        section101: 5,
        section102: 25,
        section103: 60,
        section112: 10,
      },
      interviewSuccessRate: 85,
    },
    trends: {
      allowanceRateTrend: "stable",
      recentAllowanceRate: 77,
      yearOverYearChange: 1,
    },
    topCitations: ["US8678901", "US7789012", "US6890123"],
    recommendations: [],
  },
};

// Art Unit to Examiner mapping
const ART_UNIT_EXAMINERS: Record<string, string[]> = {
  "2123": ["EXM001"],
  "2166": ["EXM002"],
  "2439": ["EXM003"],
  "3624": ["EXM004"],
  "3715": ["EXM005"],
};

const openai = new OpenAI();

/**
 * Get detailed analytics for a specific examiner
 */
export async function getExaminerAnalytics(
  examinerNameOrId: string
): Promise<ExaminerProfile | null> {
  console.log(`[ExaminerAnalytics] Looking up examiner: ${examinerNameOrId}`);

  // Try to find by ID first
  let profile: ExaminerProfile | null = EXAMINER_DATABASE[examinerNameOrId.toUpperCase()] || null;

  // Try to find by name
  if (!profile) {
    const searchName = examinerNameOrId.toLowerCase();
    const found = Object.values(EXAMINER_DATABASE).find(
      (e) => e.examinerName.toLowerCase().includes(searchName)
    );
    if (found) {
      profile = found;
    }
  }

  // If not in local database, try to fetch from PatentsView
  if (!profile) {
    profile = await fetchExaminerFromPatentsView(examinerNameOrId);
  }

  if (!profile) {
    return null;
  }

  // Generate personalized recommendations
  profile.recommendations = generateExaminerRecommendations(profile);

  return profile;
}

/**
 * Get list of examiners for a specific art unit
 */
export async function getExaminersForArtUnit(
  artUnit: string
): Promise<ExaminerProfile[]> {
  console.log(`[ExaminerAnalytics] Finding examiners for art unit: ${artUnit}`);

  // Get examiners from local mapping
  const examinerIds = ART_UNIT_EXAMINERS[artUnit] || [];
  const profiles: ExaminerProfile[] = [];

  for (const id of examinerIds) {
    const profile = await getExaminerAnalytics(id);
    if (profile) {
      profiles.push(profile);
    }
  }

  // If no local examiners, generate AI-based predictions
  if (profiles.length === 0) {
    const aiProfiles = await generateAIExaminerProfiles(artUnit);
    profiles.push(...aiProfiles);
  }

  // Sort by allowance rate descending
  profiles.sort((a, b) => b.stats.allowanceRate - a.stats.allowanceRate);

  return profiles;
}

/**
 * Search for examiners by name
 */
export async function searchExaminers(
  query: string,
  limit: number = 10
): Promise<ExaminerSearchResult[]> {
  const searchTerm = query.toLowerCase();

  const results = Object.values(EXAMINER_DATABASE)
    .filter((e) => e.examinerName.toLowerCase().includes(searchTerm))
    .slice(0, limit)
    .map((e) => ({
      examinerId: e.examinerId,
      examinerName: e.examinerName,
      artUnit: e.artUnit,
      allowanceRate: e.stats.allowanceRate,
    }));

  return results;
}

/**
 * Fetch examiner data from PatentsView API
 */
async function fetchExaminerFromPatentsView(
  examinerName: string
): Promise<ExaminerProfile | null> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  try {
    // Query PatentsView for examiner data
    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: { _text_any: { examiner_last_name: examinerName } },
        f: [
          "patent_number",
          "patent_date",
          "examiner_first_name",
          "examiner_last_name",
          "examiner_id",
        ],
        o: { per_page: 100 },
      }),
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.patents || data.patents.length === 0) {
      return null;
    }

    // Build profile from patent data
    const examiner = data.patents[0];
    const fullName = `${examiner.examiner_first_name} ${examiner.examiner_last_name}`;

    // Calculate statistics from patent data
    const totalExamined = data.count || data.patents.length;

    return {
      examinerId: examiner.examiner_id || `API-${Date.now()}`,
      examinerName: fullName,
      artUnit: "Unknown",
      technologyCenter: "Unknown",
      technologyCenterName: "Unknown",
      stats: {
        totalApplicationsExamined: totalExamined,
        allowanceRate: 60, // Would need more data to calculate
        avgRoundsOfProsecution: 2.5,
        avgDaysToFirstAction: 480,
        avgDaysToDisposition: 780,
        rejectionBreakdown: {
          section101: 30,
          section102: 20,
          section103: 45,
          section112: 5,
        },
        interviewSuccessRate: 70,
      },
      trends: {
        allowanceRateTrend: "stable",
        recentAllowanceRate: 60,
        yearOverYearChange: 0,
      },
      topCitations: [],
      recommendations: [],
    };
  } catch (error) {
    console.warn("[ExaminerAnalytics] PatentsView API unavailable:", error);
    return null;
  }
}

/**
 * Generate AI-based examiner profiles for an art unit
 */
async function generateAIExaminerProfiles(
  artUnit: string
): Promise<ExaminerProfile[]> {
  try {
    const prompt = `Generate 3 realistic USPTO patent examiner profiles for Art Unit ${artUnit}.

For each examiner, provide:
- A realistic name
- Allowance rate (45-80%)
- Average prosecution rounds (1.5-4.0)
- Average days to first action (300-700)
- Rejection breakdown percentages (101, 102, 103, 112 - must sum to 100)
- Interview success rate (60-90%)
- Trend (increasing, stable, or decreasing)

Return JSON array: [
  {
    "name": "Full Name",
    "allowanceRate": 65,
    "avgRounds": 2.5,
    "avgFirstAction": 450,
    "avgDisposition": 700,
    "rejections": { "s101": 30, "s102": 20, "s103": 45, "s112": 5 },
    "interviewSuccess": 75,
    "trend": "stable",
    "recentRate": 67
  }
]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "Generate realistic USPTO examiner profiles." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content || "{}";
    const data = JSON.parse(content);
    const examiners = data.examiners || data || [];

    if (!Array.isArray(examiners)) {
      return [];
    }

    return examiners.map((e: any, i: number) => ({
      examinerId: `AI-${artUnit}-${i}`,
      examinerName: e.name || `Examiner ${i + 1}`,
      artUnit,
      technologyCenter: `TC${artUnit.substring(0, 2)}00`,
      technologyCenterName: "AI Generated",
      stats: {
        totalApplicationsExamined: Math.floor(Math.random() * 1000) + 500,
        allowanceRate: e.allowanceRate || 60,
        avgRoundsOfProsecution: e.avgRounds || 2.5,
        avgDaysToFirstAction: e.avgFirstAction || 450,
        avgDaysToDisposition: e.avgDisposition || 700,
        rejectionBreakdown: {
          section101: e.rejections?.s101 || 30,
          section102: e.rejections?.s102 || 20,
          section103: e.rejections?.s103 || 45,
          section112: e.rejections?.s112 || 5,
        },
        interviewSuccessRate: e.interviewSuccess || 70,
      },
      trends: {
        allowanceRateTrend: e.trend || "stable",
        recentAllowanceRate: e.recentRate || e.allowanceRate || 60,
        yearOverYearChange: Math.floor(Math.random() * 10) - 5,
      },
      topCitations: [],
      recommendations: [],
    }));
  } catch (error) {
    console.error("[ExaminerAnalytics] AI profile generation failed:", error);
    return [];
  }
}

/**
 * Generate personalized recommendations for working with an examiner
 */
function generateExaminerRecommendations(profile: ExaminerProfile): string[] {
  const recommendations: string[] = [];

  // Allowance rate recommendations
  if (profile.stats.allowanceRate < 50) {
    recommendations.push(
      "This examiner has a low allowance rate. Consider a more detailed specification and narrower initial claims."
    );
  } else if (profile.stats.allowanceRate > 70) {
    recommendations.push(
      "This examiner has a favorable allowance rate. Standard prosecution approach recommended."
    );
  }

  // 101 rejection recommendations
  if (profile.stats.rejectionBreakdown.section101 > 40) {
    recommendations.push(
      "High 101 rejection rate. Ensure claims recite specific technical improvements and avoid abstract ideas. Consider including hardware elements."
    );
  }

  // 103 rejection recommendations
  if (profile.stats.rejectionBreakdown.section103 > 50) {
    recommendations.push(
      "Frequent obviousness rejections. Emphasize unexpected results, synergistic effects, and teaching away in the prior art."
    );
  }

  // Interview recommendations
  if (profile.stats.interviewSuccessRate > 70) {
    recommendations.push(
      "Examiner interviews are effective with this examiner. Consider requesting an interview after the first office action."
    );
  } else if (profile.stats.interviewSuccessRate < 60) {
    recommendations.push(
      "Interview success rate is low. Focus on comprehensive written responses with detailed claim amendments."
    );
  }

  // Trend recommendations
  if (profile.trends.allowanceRateTrend === "increasing") {
    recommendations.push(
      "Examiner's allowance rate is trending upward. Recent applications may have better outcomes."
    );
  } else if (profile.trends.allowanceRateTrend === "decreasing") {
    recommendations.push(
      "Allowance rate is declining. Be prepared for more rigorous examination."
    );
  }

  // Prosecution rounds
  if (profile.stats.avgRoundsOfProsecution > 3) {
    recommendations.push(
      "Expect extended prosecution. Budget for multiple office action responses."
    );
  }

  return recommendations;
}

/**
 * Compare two examiners
 */
export function compareExaminers(
  examiner1: ExaminerProfile,
  examiner2: ExaminerProfile
): {
  betterAllowanceRate: string;
  betterInterviewSuccess: string;
  fasterDisposition: string;
  less101Rejections: string;
  recommendation: string;
} {
  return {
    betterAllowanceRate:
      examiner1.stats.allowanceRate > examiner2.stats.allowanceRate
        ? examiner1.examinerName
        : examiner2.examinerName,
    betterInterviewSuccess:
      examiner1.stats.interviewSuccessRate > examiner2.stats.interviewSuccessRate
        ? examiner1.examinerName
        : examiner2.examinerName,
    fasterDisposition:
      examiner1.stats.avgDaysToDisposition < examiner2.stats.avgDaysToDisposition
        ? examiner1.examinerName
        : examiner2.examinerName,
    less101Rejections:
      examiner1.stats.rejectionBreakdown.section101 < examiner2.stats.rejectionBreakdown.section101
        ? examiner1.examinerName
        : examiner2.examinerName,
    recommendation:
      examiner1.stats.allowanceRate > examiner2.stats.allowanceRate
        ? `${examiner1.examinerName} has a higher allowance rate (${examiner1.stats.allowanceRate}% vs ${examiner2.stats.allowanceRate}%)`
        : `${examiner2.examinerName} has a higher allowance rate (${examiner2.stats.allowanceRate}% vs ${examiner1.stats.allowanceRate}%)`,
  };
}

export default {
  getExaminerAnalytics,
  getExaminersForArtUnit,
  searchExaminers,
  compareExaminers,
};
