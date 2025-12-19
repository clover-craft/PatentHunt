/**
 * CPPS Retrofit Migration Script
 *
 * This script retrofits all existing patent ideas with CPPS scores.
 * Run once after deploying CPPS scoring system.
 *
 * Usage:
 *   npx tsx server/migrations/retrofit-cpps-scores.ts
 *
 * Or add to package.json scripts:
 *   "retrofit-cpps": "tsx server/migrations/retrofit-cpps-scores.ts"
 */

import { db } from "../db";
import { patents } from "@shared/schema";
import { calculateQuickCPPS, SCORING_VERSION, type CPPSResult } from "../scoring/cpps-engine";

interface LegacyPatentIdea {
  id: string;
  title: string;
  scores: {
    novelty: number;
    defensibility: number;
    marketValue: string;
    speedToClaim?: number;
  };
  cppsScores?: CPPSResult;
}

interface MigrationResult {
  patentId: string;
  industry: string;
  ideasProcessed: number;
  success: boolean;
  error?: string;
}

async function retrofitCPPSScores(): Promise<void> {
  console.log("========================================");
  console.log("CPPS Retrofit Migration");
  console.log(`Scoring Version: ${SCORING_VERSION}`);
  console.log(`Started: ${new Date().toISOString()}`);
  console.log("========================================\n");

  try {
    // Fetch all patents from database
    const allPatents = await db.select().from(patents);
    console.log(`Found ${allPatents.length} patents to process\n`);

    const results: MigrationResult[] = [];
    let totalIdeasProcessed = 0;
    let successCount = 0;
    let errorCount = 0;

    for (const patent of allPatents) {
      const result: MigrationResult = {
        patentId: patent.id,
        industry: patent.industry,
        ideasProcessed: 0,
        success: false,
      };

      try {
        // Parse ideas JSON
        const ideas = patent.ideas as LegacyPatentIdea[];

        if (!Array.isArray(ideas) || ideas.length === 0) {
          console.log(`  ⚠️ Patent ${patent.id}: No ideas found, skipping`);
          result.success = true;
          results.push(result);
          continue;
        }

        // Check if already has CPPS scores
        const hasExistingScores = ideas.some(idea => idea.cppsScores?.scoringVersion === SCORING_VERSION);
        if (hasExistingScores) {
          console.log(`  ✓ Patent ${patent.id}: Already has ${SCORING_VERSION} scores, skipping`);
          result.success = true;
          result.ideasProcessed = ideas.length;
          results.push(result);
          continue;
        }

        // Process each idea
        const updatedIdeas = ideas.map((idea) => {
          // Skip if already has CPPS scores with current version
          if (idea.cppsScores?.scoringVersion === SCORING_VERSION) {
            return idea;
          }

          // Calculate CPPS scores from legacy data
          const cppsScores = calculateQuickCPPS(
            {
              novelty: idea.scores?.novelty || 5,
              defensibility: idea.scores?.defensibility || 5,
              marketValue: idea.scores?.marketValue || "$1M",
            },
            patent.industry
          );

          result.ideasProcessed++;
          totalIdeasProcessed++;

          return {
            ...idea,
            cppsInputData: {
              trlLevel: Math.min(9, Math.max(1, Math.round((idea.scores?.defensibility || 5) * 0.9))),
              regulatoryPathway: inferRegulatoryPathway(patent.industry),
              competitiveDensity: "moderate" as const,
              priorArtSimilarity: 100 - (idea.scores?.novelty || 5) * 10,
              tamTier: inferTamTier(idea.scores?.marketValue || "$1M"),
            },
            cppsScores,
          };
        });

        // Update patent in database
        await db
          .update(patents)
          .set({ ideas: updatedIdeas })
          .where(require("drizzle-orm").eq(patents.id, patent.id));

        result.success = true;
        successCount++;
        console.log(
          `  ✓ Patent ${patent.id}: Updated ${result.ideasProcessed} ideas ` +
          `(avg CPPS: ${calculateAvgCPPS(updatedIdeas).toFixed(1)})`
        );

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
    console.log(`Total ideas retrofitted: ${totalIdeasProcessed}`);
    console.log(`Completed: ${new Date().toISOString()}`);
    console.log("========================================\n");

    // Write detailed log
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

/**
 * Infer regulatory pathway from industry
 */
function inferRegulatoryPathway(industry: string): 'none' | 'fcc' | 'epa' | 'fda-510k' | 'fda-denovo' | 'fda-pma' | 'itar' {
  const lower = industry.toLowerCase();

  if (lower.includes('medical') || lower.includes('healthcare')) {
    return 'fda-510k';
  }
  if (lower.includes('biotech') || lower.includes('pharma')) {
    return 'fda-pma';
  }
  if (lower.includes('communications') || lower.includes('wireless') || lower.includes('radio')) {
    return 'fcc';
  }
  if (lower.includes('defense') || lower.includes('aerospace') || lower.includes('military')) {
    return 'itar';
  }
  if (lower.includes('chemical') || lower.includes('materials')) {
    return 'epa';
  }

  return 'none';
}

/**
 * Infer TAM tier from market value string
 */
function inferTamTier(marketValue: string): 'under100m' | '100m-1b' | '1b-10b' | 'over10b' {
  const valueStr = marketValue.replace(/[^0-9.]/g, '');
  const value = parseFloat(valueStr) || 5;

  // Assume market value is in millions
  if (value < 1) return 'under100m';
  if (value < 100) return '100m-1b';
  if (value < 1000) return '1b-10b';
  return 'over10b';
}

/**
 * Calculate average CPPS score for a set of ideas
 */
function calculateAvgCPPS(ideas: any[]): number {
  const scores = ideas
    .filter(i => i.cppsScores?.cppsScore !== undefined)
    .map(i => i.cppsScores.cppsScore);

  if (scores.length === 0) return 0;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

// Run migration
retrofitCPPSScores()
  .then(() => {
    console.log("Migration script completed successfully.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Migration script failed:", error);
    process.exit(1);
  });
