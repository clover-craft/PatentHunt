/**
 * AI Detectability Migration Script
 *
 * This script retrofits all existing patent ideas with AI detectability scores.
 * Detectability measures how easily patent infringement can be detected (1-10 scale).
 *
 * Usage:
 *   npx tsx server/migrations/ai-detectability-migration.ts
 *
 * Or add to package.json scripts:
 *   "migrate-detectability": "tsx server/migrations/ai-detectability-migration.ts"
 */

import { db } from "../db";
import { patents } from "@shared/schema";
import { eq } from "drizzle-orm";

interface PatentScores {
  novelty: number;
  defensibility: number;
  marketValue: string;
  speedToClaim?: number;
  detectability?: number;
  monetizationPotential?: string;
}

interface CPPSInputData {
  trlLevel?: number;
  regulatoryPathway?: string;
  competitiveDensity?: string;
  priorArtSimilarity?: number;
  tamTier?: string;
  detectability?: number;
  detectabilityRationale?: string;
  monetizationPath?: string;
  potentialLicensees?: string[];
}

interface ROIScores {
  novelty: number;
  defensibility: number;
  detectability: number;
  speedToMarket: number;
  developmentCost: number;
  filingCost: number;
  marketSize: number;
  monetizationPotential: number;
}

interface ROIScore {
  roiScore: number;
  scores: ROIScores;
  contributions: ROIScores;
  tier: string;
  recommendation: string;
  recommendationColor: string;
  isFileWorthy: boolean;
  isGoldenPatent?: boolean;
  goldenPatentMet?: string[];
  goldenPatentNotMet?: string[];
  strengths: string[];
  weaknesses: string[];
  scoringVersion: string;
  scoredAt: string;
}

interface PatentIdea {
  id: string;
  title: string;
  scores: PatentScores;
  cppsInputData?: CPPSInputData;
  roiScores?: ROIScore;
  [key: string]: unknown;
}

interface MigrationResult {
  patentId: string;
  industry: string;
  ideasProcessed: number;
  ideasUpdated: number;
  success: boolean;
  error?: string;
}

const MIGRATION_VERSION = "detectability-v1.0";

/**
 * Calculate detectability score based on patent characteristics
 * Scale: 1-10 where:
 *   1-3: Hard to detect (internal processes, algorithms)
 *   4-6: Moderate detection difficulty (hybrid approaches)
 *   7-10: Easy to detect (visible products, hardware, UI)
 */
function calculateDetectabilityScore(
  idea: PatentIdea,
  industry: string
): { score: number; rationale: string } {
  let baseScore = 5;
  const factors: string[] = [];

  // Industry-based adjustments
  const industryDetectability: Record<string, { modifier: number; reason: string }> = {
    "Consumer Electronics": { modifier: 2, reason: "Physical products easily examined" },
    "Medical Devices": { modifier: 2, reason: "FDA-regulated visible devices" },
    "Automotive": { modifier: 1.5, reason: "Vehicle features observable" },
    "Telecommunications": { modifier: 1, reason: "Network protocols partially visible" },
    "Aerospace & Defense": { modifier: 0.5, reason: "Classified/internal systems" },
    "Software & IT": { modifier: -0.5, reason: "Algorithms harder to detect" },
    "Pharmaceuticals": { modifier: -1, reason: "Chemical processes internal" },
    "Finance & Insurance": { modifier: -1.5, reason: "Internal business methods" },
    "Oil & Gas": { modifier: -0.5, reason: "Industrial processes less visible" },
    "Healthcare": { modifier: 0.5, reason: "Mix of devices and processes" },
    "Manufacturing": { modifier: 1, reason: "Products and equipment visible" },
    "Renewable Energy": { modifier: 1.5, reason: "Hardware installations visible" },
    "Food and Agriculture": { modifier: 0.5, reason: "Mix of equipment and methods" },
    "Construction": { modifier: 1, reason: "Structures and methods observable" },
    "Retail": { modifier: 0, reason: "Mix of visible and backend systems" },
    "Transportation & Logistics": { modifier: 0.5, reason: "Vehicles and tracking visible" },
    "Entertainment & Media": { modifier: 0, reason: "Content and delivery mixed" },
    "Education": { modifier: -0.5, reason: "Methods harder to detect" },
    "Real Estate": { modifier: 0, reason: "Mixed visibility" },
    "Hospitality": { modifier: 0, reason: "Service methods less visible" },
  };

  const industryMod = industryDetectability[industry] || { modifier: 0, reason: "Standard detection difficulty" };
  baseScore += industryMod.modifier;
  factors.push(industryMod.reason);

  // Title-based analysis for detectability hints
  const title = idea.title.toLowerCase();
  
  // Hardware/device keywords increase detectability
  if (title.includes("device") || title.includes("apparatus") || title.includes("machine")) {
    baseScore += 1;
    factors.push("Physical device mentioned");
  }
  
  if (title.includes("sensor") || title.includes("detector") || title.includes("display")) {
    baseScore += 1;
    factors.push("Visible hardware component");
  }
  
  // Software/algorithm keywords decrease detectability
  if (title.includes("algorithm") || title.includes("method") || title.includes("process")) {
    baseScore -= 0.5;
    factors.push("Method/algorithm based");
  }
  
  if (title.includes("ai") || title.includes("machine learning") || title.includes("neural")) {
    baseScore -= 1;
    factors.push("AI/ML implementation harder to reverse-engineer");
  }
  
  // System-level keywords
  if (title.includes("system") || title.includes("platform") || title.includes("network")) {
    // Neutral - depends on implementation
    factors.push("System-level implementation");
  }
  
  // UI/UX keywords increase detectability
  if (title.includes("interface") || title.includes("ui") || title.includes("display") || title.includes("visual")) {
    baseScore += 1;
    factors.push("User interface visible to users");
  }

  // Defensibility correlation - higher defensibility often means clearer claims
  if (idea.scores?.defensibility >= 8) {
    baseScore += 0.5;
    factors.push("High defensibility suggests clear claim boundaries");
  } else if (idea.scores?.defensibility <= 4) {
    baseScore -= 0.5;
    factors.push("Lower defensibility may indicate detection challenges");
  }

  // Clamp to valid range
  const finalScore = Math.max(1, Math.min(10, Math.round(baseScore)));
  
  const rationale = `Detectability ${finalScore}/10: ${factors.slice(0, 3).join("; ")}`;

  return { score: finalScore, rationale };
}

async function migrateDetectability(): Promise<void> {
  console.log("========================================");
  console.log("AI Detectability Migration");
  console.log(`Migration Version: ${MIGRATION_VERSION}`);
  console.log(`Started: ${new Date().toISOString()}`);
  console.log("========================================\n");

  try {
    const allPatents = await db.select().from(patents);
    console.log(`Found ${allPatents.length} patents to process\n`);

    const results: MigrationResult[] = [];
    let totalIdeasProcessed = 0;
    let totalIdeasUpdated = 0;
    let successCount = 0;
    let errorCount = 0;

    for (const patent of allPatents) {
      const result: MigrationResult = {
        patentId: patent.id,
        industry: patent.industry,
        ideasProcessed: 0,
        ideasUpdated: 0,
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

        let hasUpdates = false;
        const updatedIdeas = ideas.map((idea) => {
          result.ideasProcessed++;
          totalIdeasProcessed++;

          // Check if already has detectability score
          const hasDetectabilityInScores = idea.scores?.detectability !== undefined;
          const hasDetectabilityInCPPS = idea.cppsInputData?.detectability !== undefined;
          const hasDetectabilityInROI = idea.roiScores?.scores?.detectability !== undefined;

          // Skip if already has detectability everywhere
          if (hasDetectabilityInScores && hasDetectabilityInCPPS) {
            return idea;
          }

          // Calculate detectability
          const { score, rationale } = calculateDetectabilityScore(idea, patent.industry);
          
          hasUpdates = true;
          result.ideasUpdated++;
          totalIdeasUpdated++;

          // Update scores
          const updatedScores: PatentScores = {
            ...idea.scores,
            detectability: score,
          };

          // Update cppsInputData if exists
          const updatedCppsInputData: CPPSInputData | undefined = idea.cppsInputData
            ? {
                ...idea.cppsInputData,
                detectability: score,
                detectabilityRationale: rationale,
              }
            : {
                detectability: score,
                detectabilityRationale: rationale,
              };

          // Update roiScores if exists
          let updatedRoiScores = idea.roiScores;
          if (idea.roiScores && !hasDetectabilityInROI) {
            updatedRoiScores = {
              ...idea.roiScores,
              scores: {
                ...idea.roiScores.scores,
                detectability: score,
              },
              contributions: {
                ...idea.roiScores.contributions,
                detectability: score * 0.1, // 10% weight contribution
              },
            };
          }

          return {
            ...idea,
            scores: updatedScores,
            cppsInputData: updatedCppsInputData,
            roiScores: updatedRoiScores,
          };
        });

        // Only update if there were changes
        if (hasUpdates) {
          await db
            .update(patents)
            .set({ ideas: updatedIdeas })
            .where(eq(patents.id, patent.id));

          console.log(
            `  ✓ Patent ${patent.id} (${patent.industry}): Updated ${result.ideasUpdated}/${result.ideasProcessed} ideas`
          );
        } else {
          console.log(
            `  ○ Patent ${patent.id} (${patent.industry}): Already has detectability scores, skipping`
          );
        }

        result.success = true;
        successCount++;
      } catch (err) {
        result.error = err instanceof Error ? err.message : String(err);
        errorCount++;
        console.error(`  ✗ Patent ${patent.id}: ${result.error}`);
      }

      results.push(result);
    }

    // Summary
    console.log("\n========================================");
    console.log("Migration Complete");
    console.log("========================================");
    console.log(`Total Patents: ${allPatents.length}`);
    console.log(`Successful: ${successCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log(`Total Ideas Processed: ${totalIdeasProcessed}`);
    console.log(`Total Ideas Updated: ${totalIdeasUpdated}`);
    console.log(`Finished: ${new Date().toISOString()}`);
    console.log("========================================\n");

    // Exit with error if any failures
    if (errorCount > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
}

// Run migration
migrateDetectability();
