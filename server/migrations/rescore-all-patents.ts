/**
 * Rescore All Patents Migration
 *
 * Run this script to calculate CPPS, ROI, and detectability scores
 * for all patent ideas in the database.
 *
 * Usage: npx tsx server/migrations/rescore-all-patents.ts
 */

import { db } from "../db";
import { savedPatents } from "@shared/schema";
import { eq } from "drizzle-orm";

// CPPS Scoring Engine
function calculateCPPS(idea: any): number {
  let score = 0;
  const scores = idea.scores || {};

  // Novelty (0-25 points)
  const novelty = scores.novelty || 0;
  score += (novelty / 10) * 25;

  // Defensibility (0-25 points)
  const defensibility = scores.defensibility || 0;
  score += (defensibility / 10) * 25;

  // Market Value (0-20 points)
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
  const marketScore = Math.min(10, marketMillions / 10);
  score += (marketScore / 10) * 20;

  // Technical Feasibility (0-15 points)
  const feasibility = scores.technicalFeasibility || 5;
  score += (feasibility / 10) * 15;

  // Speed to Market (0-15 points)
  const speed = scores.speedToClaim || 5;
  score += (speed / 10) * 15;

  return Math.round(score * 10) / 10;
}

// ROI Scoring Engine
function calculateROI(idea: any): number {
  const scores = idea.scores || {};

  // Parse market value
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

  // Parse MVP cost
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

  // ROI = (Market Potential / MVP Cost) normalized to 0-100
  const rawROI = (marketMillions * 1000) / Math.max(mvpThousands, 1);
  const roiScore = Math.min(100, Math.log10(rawROI + 1) * 25);

  return Math.round(roiScore * 10) / 10;
}

// Detectability Scoring Engine
function calculateDetectability(idea: any): number {
  const title = (idea.title || "").toLowerCase();
  const description = (idea.description || "").toLowerCase();
  const combined = title + " " + description;

  let score = 5; // Base score

  // Hardware/physical indicators (+2)
  if (/hardware|device|sensor|physical|machine|equipment|apparatus/i.test(combined)) {
    score += 2;
  }

  // Software/cloud indicators (-1 for pure software)
  if (/software|algorithm|cloud|saas|api|platform/i.test(combined) &&
      !/hardware|device|sensor/i.test(combined)) {
    score -= 1;
  }

  // Network/communication (+1)
  if (/network|wireless|bluetooth|wifi|cellular|iot/i.test(combined)) {
    score += 1;
  }

  // User interface (+1)
  if (/interface|display|screen|ui|ux|user experience/i.test(combined)) {
    score += 1;
  }

  // Manufacturing/process (+1)
  if (/manufactur|process|method|system|assembly/i.test(combined)) {
    score += 1;
  }

  return Math.min(10, Math.max(1, Math.round(score)));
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

  const allPatents = await db.select().from(savedPatents);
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

  for (const patent of allPatents) {
    try {
      const ideas = patent.ideas as any[];
      if (!ideas || !Array.isArray(ideas)) continue;

      let updated = false;

      for (const idea of ideas) {
        totalIdeas++;

        // Calculate scores
        const cpps = calculateCPPS(idea);
        const roi = calculateROI(idea);
        const detectability = calculateDetectability(idea);
        const tier = getTier(cpps);

        // Update idea with scores
        if (!idea.scores) idea.scores = {};
        idea.scores.cpps = cpps;
        idea.scores.roi = roi;
        idea.scores.detectability = detectability;
        idea.scores.tier = tier;

        tierCounts[tier]++;
        scored++;
        updated = true;
      }

      if (updated) {
        await db.update(savedPatents)
          .set({ ideas: ideas })
          .where(eq(savedPatents.id, patent.id));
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
    const pct = ((count / scored) * 100).toFixed(1);
    const bar = "█".repeat(Math.round(count / scored * 20));
    console.log(`  ${tier.padEnd(12)} ${count.toString().padStart(5)} (${pct.padStart(5)}%) ${bar}`);
  }

  const goldenPatents = tierCounts["Elite"] + tierCounts["Excellent"];
  const fileWorthy = goldenPatents + tierCounts["Very Good"] + tierCounts["Good"];

  console.log("\n🏆 Summary:");
  console.log(`  Golden Patents (80+): ${goldenPatents}`);
  console.log(`  File-Worthy (60+): ${fileWorthy}`);
  console.log(`  Average CPPS: ~${Math.round((tierCounts["Elite"] * 95 + tierCounts["Excellent"] * 85 + tierCounts["Very Good"] * 75 + tierCounts["Good"] * 65 + tierCounts["Moderate"] * 55 + tierCounts["Fair"] * 45 + tierCounts["Poor"] * 30) / scored)}`);

  console.log("\n✅ Done!");
  process.exit(0);
}

rescoreAllPatents().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
