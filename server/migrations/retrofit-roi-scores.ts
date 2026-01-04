/**
 * ROI Retrofit Migration Script v2.0
 *
 * This script retrofits all existing patent ideas with:
 * 1. ROI text estimates (if missing)
 * 2. roiScores object with 8-criteria scoring
 * 3. detectability scores (default 5 for legacy patents)
 *
 * Usage:
 *   npx tsx server/migrations/retrofit-roi-scores.ts
 */

import { db } from "../db";
import { patents } from "@shared/schema";
import { eq } from "drizzle-orm";
import { calculateROIScore, isGoldenPatent, type ROIScoreInput, type ROIScoreResult } from "../scoring/roi-scoring-engine";

interface PatentIdea {
  id: string;
  title: string;
  scores: {
    novelty: number;
    defensibility: number;
    marketValue: string;
    speedToClaim?: number;
    detectability?: number;
  };
  roi?: string;
  mvpCost?: string;
  mvpTimeframe?: string;
  provisionalPatentCost?: string;
  cppsInputData?: {
    detectability?: number;
  };
  roiScores?: ROIScoreResult;
}

interface MigrationResult {
  patentId: string;
  industry: string;
  ideasProcessed: number;
  ideasSkipped: number;
  goldenPatents: number;
  fileWorthy: number;
  success: boolean;
  error?: string;
}

/**
 * Generate ROI text estimate based on patent data (for legacy roi field)
 */
function generateROIEstimate(idea: PatentIdea, industry: string): string {
  const marketValue = parseMarketValue(idea.scores?.marketValue || "$1M");
  const novelty = idea.scores?.novelty || 5;
  const defensibility = idea.scores?.defensibility || 5;
  const mvpCost = parseMvpCost(idea.mvpCost || "$50K");

  const scoreMultiplier = ((novelty + defensibility) / 20) * 1.5 + 0.5;
  const monthlyRevenuePotential = (marketValue * 0.01) / 12;
  const paybackMonths = Math.round(mvpCost / monthlyRevenuePotential);
  const threeYearRevenue = monthlyRevenuePotential * 36 * scoreMultiplier;
  const roiPercent = Math.round(((threeYearRevenue - mvpCost) / mvpCost) * 100);

  const roiTemplates = getROITemplates(industry, roiPercent, paybackMonths);
  return roiTemplates[Math.floor(Math.random() * roiTemplates.length)];
}

function parseMarketValue(marketValue: string): number {
  const cleaned = marketValue.replace(/[^0-9.BMK]/gi, '');
  let value = parseFloat(cleaned) || 5;

  if (marketValue.toLowerCase().includes('b')) {
    value *= 1_000_000_000;
  } else if (marketValue.toLowerCase().includes('m')) {
    value *= 1_000_000;
  } else if (marketValue.toLowerCase().includes('k')) {
    value *= 1_000;
  } else {
    value *= 1_000_000;
  }

  return value;
}

function parseMvpCost(mvpCost: string): number {
  const matches = mvpCost.match(/\$?(\d+)K?/gi);
  if (!matches || matches.length === 0) return 50000;

  const values = matches.map(m => {
    const num = parseFloat(m.replace(/[^0-9.]/g, ''));
    return m.toLowerCase().includes('k') || num < 1000 ? num * 1000 : num;
  });

  return values.reduce((a, b) => a + b, 0) / values.length;
}

function getROITemplates(industry: string, roiPercent: number, paybackMonths: number): string[] {
  const lower = industry.toLowerCase();
  const roiRange = roiPercent > 500 ? "5-10x" : roiPercent > 200 ? "3-5x" : "2-3x";
  const paybackRange = paybackMonths <= 12 ? "12-18 months" :
                       paybackMonths <= 24 ? "18-24 months" : "24-36 months";

  if (lower.includes('medical') || lower.includes('healthcare')) {
    return [
      `${roiRange} ROI potential through reduced clinical costs and improved patient outcomes over ${paybackRange}`,
      `Projected ${Math.round(roiPercent/10)*10}% cost savings in clinical workflows with ${paybackRange} payback period`,
    ];
  }

  if (lower.includes('fintech') || lower.includes('financial')) {
    return [
      `${roiRange} return through transaction cost reduction and fraud prevention over ${paybackRange}`,
      `Projected ${Math.round(roiPercent/10)*10}% operational savings with ${paybackRange} breakeven`,
    ];
  }

  if (lower.includes('ai') || lower.includes('software') || lower.includes('tech')) {
    return [
      `${roiRange} ROI through automation and reduced manual processing over ${paybackRange}`,
      `${Math.round(roiPercent/10)*10}% efficiency gains via AI-driven optimization`,
    ];
  }

  return [
    `${roiRange} ROI potential through operational efficiency over ${paybackRange}`,
    `Projected ${Math.round(roiPercent/10)*10}% cost reduction with ${paybackRange} payback period`,
  ];
}

async function retrofitROIScores(): Promise<void> {
  console.log("========================================");
  console.log("ROI Retrofit Migration v2.0");
  console.log("(8-Criteria Scoring + Golden Patent Detection)");
  console.log(`Started: ${new Date().toISOString()}`);
  console.log("========================================\n");

  try {
    const allPatents = await db.select().from(patents);
    console.log(`Found ${allPatents.length} patents to process\n`);

    const results: MigrationResult[] = [];
    let totalIdeasProcessed = 0;
    let totalIdeasSkipped = 0;
    let totalGoldenPatents = 0;
    let totalFileWorthy = 0;
    let successCount = 0;
    let errorCount = 0;

    for (const patent of allPatents) {
      const result: MigrationResult = {
        patentId: patent.id,
        industry: patent.industry,
        ideasProcessed: 0,
        ideasSkipped: 0,
        goldenPatents: 0,
        fileWorthy: 0,
        success: false,
      };

      try {
        const ideas = patent.ideas as PatentIdea[];

        if (!Array.isArray(ideas) || ideas.length === 0) {
          console.log(`  ⚠️ Patent ${patent.id}: No ideas found, skipping`);
          result.success = true;
          results.push(result);
          continue;
        }

        // Check if already has current version roiScores
        const hasCurrentScores = ideas.some(idea =>
          idea.roiScores?.scoringVersion === '2.0.0'
        );

        if (hasCurrentScores) {
          console.log(`  ✓ Patent ${patent.id}: Already has v2.0 ROI scores, skipping`);
          result.success = true;
          result.ideasSkipped = ideas.length;
          results.push(result);
          continue;
        }

        let needsUpdate = false;
        const updatedIdeas = ideas.map((idea) => {
          // Skip if already has current roiScores version
          if (idea.roiScores?.scoringVersion === '2.0.0') {
            result.ideasSkipped++;
            totalIdeasSkipped++;
            return idea;
          }

          // Generate ROI text if missing
          let roi = idea.roi;
          if (!roi || roi.trim().length === 0) {
            roi = generateROIEstimate(idea, patent.industry);
          }

          // Get detectability (from scores, cppsInputData, or default to 5)
          const detectability =
            idea.scores?.detectability ||
            idea.cppsInputData?.detectability ||
            5;

          // Build ROI score input
          const roiInput: ROIScoreInput = {
            novelty: idea.scores?.novelty || 5,
            defensibility: idea.scores?.defensibility || 5,
            detectability,
            speedToClaim: idea.scores?.speedToClaim,
            mvpCost: idea.mvpCost,
            provisionalPatentCost: idea.provisionalPatentCost,
            marketValue: idea.scores?.marketValue,
            mvpTimeframe: idea.mvpTimeframe,
          };

          // Calculate ROI scores
          const roiScores = calculateROIScore(roiInput);
          const goldenCheck = isGoldenPatent(roiScores);

          if (goldenCheck.isGolden) {
            result.goldenPatents++;
            totalGoldenPatents++;
          }

          if (roiScores.isFileWorthy) {
            result.fileWorthy++;
            totalFileWorthy++;
          }

          needsUpdate = true;
          result.ideasProcessed++;
          totalIdeasProcessed++;

          return {
            ...idea,
            roi,
            scores: {
              ...idea.scores,
              detectability,
            },
            roiScores: {
              ...roiScores,
              isGoldenPatent: goldenCheck.isGolden,
              goldenPatentMet: goldenCheck.met,
              goldenPatentNotMet: goldenCheck.notMet,
            },
          };
        });

        if (needsUpdate) {
          await db
            .update(patents)
            .set({ ideas: updatedIdeas })
            .where(eq(patents.id, patent.id));
        }

        result.success = true;
        successCount++;

        if (result.ideasProcessed > 0) {
          const avgRoi = updatedIdeas
            .filter(i => i.roiScores?.roiScore !== undefined)
            .reduce((sum, i) => sum + (i.roiScores?.roiScore || 0), 0) / result.ideasProcessed;

          console.log(
            `  ✓ Patent ${patent.id}: ${result.ideasProcessed} ideas scored ` +
            `(avg ROI: ${avgRoi.toFixed(0)}, file-worthy: ${result.fileWorthy}, golden: ${result.goldenPatents})`
          );
        } else {
          console.log(`  ✓ Patent ${patent.id}: All ${result.ideasSkipped} ideas already have v2.0 scores`);
        }

      } catch (error) {
        result.error = error instanceof Error ? error.message : String(error);
        errorCount++;
        console.error(`  ✗ Patent ${patent.id}: ${result.error}`);
      }

      results.push(result);
    }

    // Print summary
    console.log("\n========================================");
    console.log("Migration Complete");
    console.log("========================================");
    console.log(`Total patents processed: ${allPatents.length}`);
    console.log(`Successful: ${successCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log(`Ideas retrofitted: ${totalIdeasProcessed}`);
    console.log(`Ideas skipped (already had scores): ${totalIdeasSkipped}`);
    console.log(`\nScoring Results:`);
    console.log(`  File-worthy (70+): ${totalFileWorthy} ideas`);
    console.log(`  Golden Patents: ${totalGoldenPatents} ideas`);
    console.log(`Completed: ${new Date().toISOString()}`);
    console.log("========================================\n");

    if (errorCount > 0) {
      console.log("\nErrors encountered:");
      results
        .filter(r => !r.success)
        .forEach(r => console.log(`  - ${r.patentId}: ${r.error}`));
    }

  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    process.exit(1);
  }
}

// Run migration
retrofitROIScores()
  .then(() => {
    console.log("Migration script completed successfully.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Migration script failed:", error);
    process.exit(1);
  });
