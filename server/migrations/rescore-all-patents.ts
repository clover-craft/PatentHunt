/**
 * Rescore All Patents Migration
 *
 * Run this script to calculate CPPS, ROI, and detectability scores
 * for all patent ideas in the database.
 *
 * Usage: npx tsx server/migrations/rescore-all-patents.ts
 */

import { db } from "../db";
import { patents } from "@shared/schema";
import { eq } from "drizzle-orm";

// CPPS Scoring Engine - returns full CPPS structure
function calculateCPPSScores(idea: any): {
  cppsScore: number;
  noveltyScore: number;
  legalScore: number;
  marketScore: number;
  financialScore: number;
  regulatoryLoad: number;
  trlMultiplier: number;
  recommendation: string;
  recommendationColor: string;
  industryWeights: any;
  scoringVersion: string;
  scoredAt: string;
} {
  const scores = idea.scores || {};

  // Novelty Score (0-100)
  const novelty = (scores.novelty || 5) * 10;

  // Legal/Defensibility Score (0-100)
  const legal = (scores.defensibility || 5) * 10;

  // Market Score (0-100)
  const marketStr = scores.marketValue || "$0";
  const marketMatch = marketStr.match(/\$?([\d.]+)\s*(B|M|K)?/i);
  let marketMillions = 0;
  if (marketMatch) {
    const num = parseFloat(marketMatch[1]);
    const unit = (marketMatch[2] || "").toUpperCase();
    if (unit === "B") marketMillions = num * 1000;
    else if (unit === "M") marketMillions = num;
    else if (unit === "K") marketMillions = num / 1000;
    else marketMillions = num;
  }
  const marketScore = Math.min(100, (marketMillions / 100) * 100);

  // Financial Score based on MVP cost efficiency (0-100)
  const mvpStr = scores.mvpCost || "$50K";
  const mvpMatch = mvpStr.match(/\$?([\d.]+)\s*(M|K)?/i);
  let mvpThousands = 50;
  if (mvpMatch) {
    const num = parseFloat(mvpMatch[1]);
    const unit = (mvpMatch[2] || "").toUpperCase();
    if (unit === "M") mvpThousands = num * 1000;
    else if (unit === "K") mvpThousands = num;
    else mvpThousands = num;
  }
  // Lower MVP cost = higher financial score
  const financialScore = Math.min(100, Math.max(0, 100 - (mvpThousands / 5)));

  // Regulatory load (0-1, lower is better)
  const regulatoryLoad = 0.2; // Default low regulatory burden

  // TRL multiplier (higher TRL = higher multiplier)
  const trlMultiplier = 0.8; // Default mid-range

  // Industry weights
  const industryWeights = {
    novelty: 0.25,
    legal: 0.25,
    market: 0.20,
    financial: 0.15,
    regulatoryLoadBase: 0.15
  };

  // Calculate composite CPPS score
  const cppsScore = Math.round(
    (novelty * industryWeights.novelty +
     legal * industryWeights.legal +
     marketScore * industryWeights.market +
     financialScore * industryWeights.financial +
     (1 - regulatoryLoad) * 100 * industryWeights.regulatoryLoadBase) *
    trlMultiplier
  );

  // Determine recommendation
  let recommendation: string;
  let recommendationColor: string;

  if (cppsScore >= 80) {
    recommendation = "FILE_IMMEDIATELY";
    recommendationColor = "green";
  } else if (cppsScore >= 65) {
    recommendation = "RECOMMENDED";
    recommendationColor = "blue";
  } else if (cppsScore >= 50) {
    recommendation = "REVISE_FIRST";
    recommendationColor = "yellow";
  } else if (cppsScore >= 35) {
    recommendation = "NOT_RECOMMENDED";
    recommendationColor = "orange";
  } else {
    recommendation = "ABANDON";
    recommendationColor = "red";
  }

  return {
    cppsScore,
    noveltyScore: Math.round(novelty),
    legalScore: Math.round(legal),
    marketScore: Math.round(marketScore),
    financialScore: Math.round(financialScore),
    regulatoryLoad,
    trlMultiplier,
    recommendation,
    recommendationColor,
    industryWeights,
    scoringVersion: "2.0",
    scoredAt: new Date().toISOString()
  };
}

// Get tier from CPPS score
function getTier(cpps: number): string {
  if (cpps >= 90) return "Elite";
  if (cpps >= 80) return "Excellent";
  if (cpps >= 70) return "Very Good";
  if (cpps >= 60) return "Good";
  if (cpps >= 50) return "Moderate";
  if (cpps >= 40) return "Fair";
  return "Poor";
}

async function rescoreAllPatents() {
  console.log("🚀 Starting rescore of all patents...\n");

  const allPatents = await db.select().from(patents);
  console.log(`📊 Found ${allPatents.length} patents to process\n`);

  let totalIdeas = 0;
  let scored = 0;
  let errors = 0;

  const tierCounts: Record<string, number> = {
    "Elite": 0,
    "Excellent": 0,
    "Very Good": 0,
    "Good": 0,
    "Moderate": 0,
    "Fair": 0,
    "Poor": 0
  };

  const recommendationCounts: Record<string, number> = {
    "FILE_IMMEDIATELY": 0,
    "RECOMMENDED": 0,
    "REVISE_FIRST": 0,
    "NOT_RECOMMENDED": 0,
    "ABANDON": 0
  };

  for (const patent of allPatents) {
    try {
      const ideas = patent.ideas as any[];
      if (!ideas || !Array.isArray(ideas)) continue;

      let updated = false;

      for (const idea of ideas) {
        totalIdeas++;

        // Calculate full CPPS scores structure
        const cppsScores = calculateCPPSScores(idea);

        // Update idea with cppsScores (this is what Dashboard expects)
        idea.cppsScores = cppsScores;

        tierCounts[getTier(cppsScores.cppsScore)]++;
        recommendationCounts[cppsScores.recommendation]++;
        scored++;
        updated = true;
      }

      if (updated) {
        await db.update(patents)
          .set({ ideas: ideas })
          .where(eq(patents.id, patent.id));
      }

      // Progress indicator
      if (scored % 500 === 0) {
        console.log(`  Processed ${scored} ideas...`);
      }

    } catch (err) {
      errors++;
      console.error(`  Error processing patent ${patent.id}:`, err);
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log("✅ RESCORE COMPLETE");
  console.log("=".repeat(50));
  console.log(`\nTotal Patents: ${allPatents.length}`);
  console.log(`Total Ideas: ${totalIdeas}`);
  console.log(`Successfully Scored: ${scored}`);
  console.log(`Errors: ${errors}`);

  console.log("\n📈 Distribution by Tier:");
  console.log("-".repeat(30));
  for (const [tier, count] of Object.entries(tierCounts)) {
    const pct = scored > 0 ? ((count / scored) * 100).toFixed(1) : "0.0";
    const bar = "█".repeat(Math.round((count / Math.max(scored, 1)) * 20));
    console.log(`  ${tier.padEnd(12)} ${count.toString().padStart(5)} (${pct.padStart(5)}%) ${bar}`);
  }

  console.log("\n📊 Distribution by Recommendation:");
  console.log("-".repeat(30));
  for (const [rec, count] of Object.entries(recommendationCounts)) {
    const pct = scored > 0 ? ((count / scored) * 100).toFixed(1) : "0.0";
    console.log(`  ${rec.padEnd(18)} ${count.toString().padStart(5)} (${pct.padStart(5)}%)`);
  }

  const goldenPatents = recommendationCounts["FILE_IMMEDIATELY"];
  const fileWorthy = goldenPatents + recommendationCounts["RECOMMENDED"];

  console.log("\n🏆 Summary:");
  console.log(`  Golden Patents (FILE_IMMEDIATELY): ${goldenPatents}`);
  console.log(`  File-Worthy (RECOMMENDED+): ${fileWorthy}`);

  console.log("\n✅ Done!");
  process.exit(0);
}

rescoreAllPatents().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
