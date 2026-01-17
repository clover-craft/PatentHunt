/**
 * Merge Duplicate Industries Migration
 *
 * Finds and merges similar or duplicate industries, updating all patent references.
 *
 * Usage: npx tsx server/migrations/merge-duplicate-industries.ts
 */

import { db } from "../db";
import { industries, patents } from "@shared/schema";
import { eq, ilike, or } from "drizzle-orm";

// Define industry merges: [keep, ...duplicatesToMerge]
const INDUSTRY_MERGES: { keep: string; mergeInto: string[]; newName?: string }[] = [
  {
    keep: "Agricultural Technology",
    mergeInto: ["Agriculture", "Agriculture / Food", "Food and Agriculture", "AgriTech", "Farming Technology"],
    newName: "Agriculture & Food Technology"
  },
  {
    keep: "Food Science & Technology",
    mergeInto: ["Food Tech", "Food Industry", "Food Processing"],
  },
  {
    keep: "Artificial Intelligence & Machine Learning",
    mergeInto: ["AI", "Machine Learning", "AI/ML", "Artificial Intelligence"],
  },
  {
    keep: "Healthcare & Medical Devices",
    mergeInto: ["Healthcare", "Medical", "Medical Technology", "Health Tech", "HealthTech"],
  },
  {
    keep: "Biotechnology & Pharmaceuticals",
    mergeInto: ["Biotech", "Pharma", "Pharmaceuticals", "Life Sciences"],
  },
  {
    keep: "Computer Science & Software",
    mergeInto: ["Software", "Software Engineering", "Computer Science", "IT", "Information Technology"],
  },
  {
    keep: "Renewable Energy",
    mergeInto: ["Clean Energy", "Green Energy", "Solar", "Wind Energy", "Sustainable Energy"],
  },
  {
    keep: "Financial Technology",
    mergeInto: ["FinTech", "Finance Technology", "Banking Technology"],
  },
  {
    keep: "Robotics & Automation",
    mergeInto: ["Robotics", "Automation", "Industrial Robotics"],
  },
  {
    keep: "Automotive & Transportation",
    mergeInto: ["Automotive", "Transportation", "Vehicles", "Auto Tech"],
  },
  {
    keep: "Environmental Technology",
    mergeInto: ["Environmental", "CleanTech", "Green Tech", "Sustainability"],
  },
];

async function mergeDuplicateIndustries() {
  console.log("🚀 Starting industry merge migration...\n");

  // Get all industries from database
  const allIndustries = await db.select().from(industries);
  console.log(`📊 Found ${allIndustries.length} industries in database\n`);

  // List all industries
  console.log("Current Industries:");
  console.log("-".repeat(50));
  allIndustries.forEach(ind => {
    console.log(`  - ${ind.name} (${ind.slug})`);
  });
  console.log("");

  let mergedCount = 0;
  let updatedPatents = 0;

  for (const merge of INDUSTRY_MERGES) {
    // Find the industry to keep
    const keepIndustry = allIndustries.find(
      i => i.name.toLowerCase() === merge.keep.toLowerCase()
    );

    if (!keepIndustry) {
      console.log(`⚠️  Keep industry not found: "${merge.keep}"`);
      continue;
    }

    // Find duplicates to merge
    for (const dupName of merge.mergeInto) {
      const dupIndustry = allIndustries.find(
        i => i.name.toLowerCase() === dupName.toLowerCase() && i.id !== keepIndustry.id
      );

      if (dupIndustry) {
        console.log(`\n🔄 Merging "${dupIndustry.name}" into "${keepIndustry.name}"`);

        // Update all patents that reference the duplicate industry
        // Patents store industry as a string in request.industry
        const patentsToUpdate = await db.select().from(patents);

        for (const patent of patentsToUpdate) {
          const request = patent.request as any;
          if (request?.industry?.toLowerCase() === dupIndustry.name.toLowerCase() ||
              request?.industry?.toLowerCase() === dupName.toLowerCase()) {

            // Update the patent's industry reference
            const updatedRequest = {
              ...request,
              industry: keepIndustry.name
            };

            await db.update(patents)
              .set({ request: updatedRequest })
              .where(eq(patents.id, patent.id));

            updatedPatents++;
          }
        }

        // Delete the duplicate industry
        await db.delete(industries).where(eq(industries.id, dupIndustry.id));
        console.log(`   ✅ Deleted duplicate industry: ${dupIndustry.name}`);
        mergedCount++;
      }
    }

    // Rename the kept industry if specified
    if (merge.newName && keepIndustry.name !== merge.newName) {
      await db.update(industries)
        .set({ name: merge.newName })
        .where(eq(industries.id, keepIndustry.id));
      console.log(`   📝 Renamed "${keepIndustry.name}" to "${merge.newName}"`);
    }
  }

  // Also find any industries with very similar names (fuzzy match)
  console.log("\n\n🔍 Checking for similar industry names...");
  const remainingIndustries = await db.select().from(industries);

  const similarPairs: [string, string][] = [];
  for (let i = 0; i < remainingIndustries.length; i++) {
    for (let j = i + 1; j < remainingIndustries.length; j++) {
      const name1 = remainingIndustries[i].name.toLowerCase();
      const name2 = remainingIndustries[j].name.toLowerCase();

      // Check for similarity
      if (name1.includes(name2) || name2.includes(name1) ||
          levenshteinSimilarity(name1, name2) > 0.7) {
        similarPairs.push([remainingIndustries[i].name, remainingIndustries[j].name]);
      }
    }
  }

  if (similarPairs.length > 0) {
    console.log("\n⚠️  Potentially similar industries found (review manually):");
    similarPairs.forEach(([a, b]) => {
      console.log(`   - "${a}" ↔ "${b}"`);
    });
  }

  console.log("\n" + "=".repeat(50));
  console.log("✅ MERGE COMPLETE");
  console.log("=".repeat(50));
  console.log(`\nIndustries merged: ${mergedCount}`);
  console.log(`Patents updated: ${updatedPatents}`);

  // Show final industry list
  const finalIndustries = await db.select().from(industries);
  console.log(`\nFinal industry count: ${finalIndustries.length}`);
  console.log("\nFinal Industries:");
  console.log("-".repeat(50));
  finalIndustries.forEach(ind => {
    console.log(`  - ${ind.name}`);
  });

  console.log("\n✅ Done!");
  process.exit(0);
}

// Simple Levenshtein similarity (0-1)
function levenshteinSimilarity(a: string, b: string): number {
  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;

  if (longer.length === 0) return 1.0;

  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

mergeDuplicateIndustries().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
