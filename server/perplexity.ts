import fetch from "node-fetch";
import { storage } from "./storage";
import type { PatentIdea } from "@shared/schema";

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;
const PERPLEXITY_API_URL = "https://api.perplexity.ai/chat/completions";

// Backfill progress tracking
interface BackfillProgress {
  status: "idle" | "running" | "completed" | "failed";
  totalPatents: number;
  totalIdeas: number;
  processedIdeas: number;
  currentPatent: string;
  currentIdea: string;
  startedAt: Date | null;
  completedAt: Date | null;
  error: string | null;
  batchSize: number;
  delayMs: number;
}

let backfillProgress: BackfillProgress = {
  status: "idle",
  totalPatents: 0,
  totalIdeas: 0,
  processedIdeas: 0,
  currentPatent: "",
  currentIdea: "",
  startedAt: null,
  completedAt: null,
  error: null,
  batchSize: 10,
  delayMs: 2000,
};

export function getBackfillProgress(): BackfillProgress {
  return { ...backfillProgress };
}

// Helper to delay between API calls
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface SolutionElaboration {
  elaboration: string;
  clinicalContext: string;
  methodology: string;
  phase1Timeline: string;
  citations: string[];
}

export async function elaborateSolution(
  problem: string,
  solution: string,
  industry: string
): Promise<SolutionElaboration> {
  if (!PERPLEXITY_API_KEY) {
    throw new Error("PERPLEXITY_API_KEY is not configured");
  }

  const systemPrompt = `You are a biotech and clinical research expert. Provide detailed, factual analysis of innovative solutions with real-world clinical context. Be precise and include citations where possible.`;

  const userPrompt = `Analyze the following innovation in the ${industry} industry:

PROBLEM: ${problem}

PROPOSED SOLUTION: ${solution}

Please provide a comprehensive analysis with the following sections:

1. METHODOLOGY: Explain exactly how this solution would be conducted, including the specific scientific/technical approach, required resources, and implementation steps.

2. CLINICAL CONTEXT: Provide the clinical background, current standard of care, unmet medical needs this addresses, and how this fits into the existing treatment landscape.

3. PHASE 1 TIMELINE: Estimate how long it would take to reach Phase 1 (or equivalent first milestone), including:
   - Preclinical development timeline
   - Regulatory pathway considerations  
   - Key milestones and dependencies
   - Realistic timeline estimate with justification

4. ELABORATED SOLUTION: Provide an expanded, detailed version of the proposed solution with additional technical specifics.

Format your response as JSON with these exact keys:
{
  "methodology": "detailed methodology explanation",
  "clinicalContext": "clinical background and context",
  "phase1Timeline": "timeline to Phase 1 with milestones",
  "elaboration": "expanded detailed solution description"
}`;

  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sonar",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content || "";
    const citations = data.citations || [];

    // Parse the JSON response
    let parsed: any;
    try {
      // Extract JSON from the response (it might be wrapped in markdown code blocks)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: treat the entire response as the elaboration
        parsed = {
          methodology: "See detailed analysis below.",
          clinicalContext: "See detailed analysis below.",
          phase1Timeline: "See detailed analysis below.",
          elaboration: content,
        };
      }
    } catch (parseError) {
      console.error("Failed to parse Perplexity response as JSON:", parseError);
      parsed = {
        methodology: "See detailed analysis below.",
        clinicalContext: "See detailed analysis below.",
        phase1Timeline: "See detailed analysis below.",
        elaboration: content,
      };
    }

    return {
      elaboration: parsed.elaboration || content,
      clinicalContext: parsed.clinicalContext || "",
      methodology: parsed.methodology || "",
      phase1Timeline: parsed.phase1Timeline || "",
      citations: citations,
    };
  } catch (error) {
    console.error("Error calling Perplexity API:", error);
    throw error;
  }
}

// Backfill solution elaborations for existing patents
export async function runBackfillElaborations(
  batchSize: number = 10,
  delayMs: number = 2000,
  maxPatents?: number,
  topPerIndustry: number = 5
): Promise<{ success: boolean; message: string }> {
  // Prevent multiple concurrent backfill runs
  if (backfillProgress.status === "running") {
    return {
      success: false,
      message: "Backfill is already running. Check progress with GET /api/admin/backfill-progress",
    };
  }

  if (!PERPLEXITY_API_KEY) {
    return {
      success: false,
      message: "PERPLEXITY_API_KEY is not configured",
    };
  }

  // Reset progress
  backfillProgress = {
    status: "running",
    totalPatents: 0,
    totalIdeas: 0,
    processedIdeas: 0,
    currentPatent: "",
    currentIdea: "",
    startedAt: new Date(),
    completedAt: null,
    error: null,
    batchSize,
    delayMs,
  };

  // Run backfill in background
  processBackfill(batchSize, delayMs, maxPatents, topPerIndustry).catch((error) => {
    console.error("Backfill error:", error);
    backfillProgress.status = "failed";
    backfillProgress.error = error.message;
    backfillProgress.completedAt = new Date();
  });

  return {
    success: true,
    message: `Backfill started. Processing top ${topPerIndustry} patents per industry in batches of ${batchSize}. Check progress with GET /api/admin/backfill-progress`,
  };
}

async function processBackfill(
  batchSize: number,
  delayMs: number,
  maxPatents?: number,
  topPerIndustry: number = 5
): Promise<void> {
  try {
    console.log("[Backfill] Starting solution elaboration backfill...");
    console.log(`[Backfill] Processing top ${topPerIndustry} patents per industry`);

    // Get all patents
    const allPatents = await storage.getAllPatents();
    console.log(`[Backfill] Found ${allPatents.length} total patents`);

    // Group patents by industry and sort by composite score
    const patentsByIndustry: Map<string, typeof allPatents> = new Map();
    
    for (const patent of allPatents) {
      const industry = patent.request?.industry || "Technology";
      if (!patentsByIndustry.has(industry)) {
        patentsByIndustry.set(industry, []);
      }
      patentsByIndustry.get(industry)!.push(patent);
    }

    // Sort each industry's patents by composite score (highest first) and take top N
    const topPatentsPerIndustry: typeof allPatents = [];
    
    const industries = Array.from(patentsByIndustry.entries());
    for (const [industry, patents] of industries) {
      // Sort by average score of ideas (descending) - use novelty + defensibility as proxy
      const sorted = patents.sort((a: typeof allPatents[0], b: typeof allPatents[0]) => {
        const aScore = a.ideas.reduce((sum: number, idea: PatentIdea) => {
          const novelty = idea.scores?.novelty || 0;
          const defensibility = idea.scores?.defensibility || 0;
          return sum + novelty + defensibility;
        }, 0) / (a.ideas.length || 1);
        const bScore = b.ideas.reduce((sum: number, idea: PatentIdea) => {
          const novelty = idea.scores?.novelty || 0;
          const defensibility = idea.scores?.defensibility || 0;
          return sum + novelty + defensibility;
        }, 0) / (b.ideas.length || 1);
        return bScore - aScore;
      });
      
      // Take top N per industry
      const top = sorted.slice(0, topPerIndustry);
      console.log(`[Backfill] Industry "${industry}": ${patents.length} total, taking top ${top.length}`);
      topPatentsPerIndustry.push(...top);
    }

    // Filter patents that have ideas without elaboration
    const patentsNeedingElaboration: Array<{
      patentId: string;
      industry: string;
      ideas: PatentIdea[];
    }> = [];

    for (const patent of topPatentsPerIndustry) {
      const ideasWithoutElaboration = patent.ideas.filter(
        (idea) => !idea.solutionElaboration
      );

      if (ideasWithoutElaboration.length > 0) {
        patentsNeedingElaboration.push({
          patentId: patent.id,
          industry: patent.request?.industry || "Technology",
          ideas: ideasWithoutElaboration,
        });
      }
    }

    // Apply maxPatents limit if specified (on top of the per-industry limit)
    const patentsToProcess = maxPatents
      ? patentsNeedingElaboration.slice(0, maxPatents)
      : patentsNeedingElaboration;

    const totalIdeas = patentsToProcess.reduce(
      (sum, p) => sum + p.ideas.length,
      0
    );

    backfillProgress.totalPatents = patentsToProcess.length;
    backfillProgress.totalIdeas = totalIdeas;

    console.log(
      `[Backfill] Processing ${patentsToProcess.length} patents with ${totalIdeas} ideas needing elaboration`
    );

    if (patentsToProcess.length === 0) {
      backfillProgress.status = "completed";
      backfillProgress.completedAt = new Date();
      console.log("[Backfill] No patents need elaboration. Done!");
      return;
    }

    let processedIdeas = 0;
    let batchCount = 0;

    for (const patent of patentsToProcess) {
      backfillProgress.currentPatent = patent.patentId;

      for (const idea of patent.ideas) {
        backfillProgress.currentIdea = idea.title || idea.id;

        try {
          console.log(
            `[Backfill] Processing idea: ${idea.title} (patent: ${patent.patentId})`
          );

          // Call Perplexity API
          const elaboration = await elaborateSolution(
            idea.problem || "",
            idea.solution || "",
            patent.industry
          );

          // Update the idea with elaboration
          await storage.updatePatentIdea(patent.patentId, idea.id, {
            solutionElaboration: elaboration,
          });

          processedIdeas++;
          backfillProgress.processedIdeas = processedIdeas;
          batchCount++;

          console.log(
            `[Backfill] Completed ${processedIdeas}/${totalIdeas}: ${idea.title}`
          );

          // Apply rate limiting delay after each batch
          if (batchCount >= batchSize) {
            console.log(
              `[Backfill] Batch complete. Waiting ${delayMs}ms before next batch...`
            );
            await delay(delayMs);
            batchCount = 0;
          } else {
            // Small delay between individual API calls
            await delay(500);
          }
        } catch (error: any) {
          console.error(
            `[Backfill] Error processing idea ${idea.id}:`,
            error.message
          );
          // Continue with next idea even if one fails
        }
      }
    }

    backfillProgress.status = "completed";
    backfillProgress.completedAt = new Date();
    console.log(
      `[Backfill] Completed! Processed ${processedIdeas}/${totalIdeas} ideas`
    );
  } catch (error: any) {
    console.error("[Backfill] Fatal error:", error);
    backfillProgress.status = "failed";
    backfillProgress.error = error.message;
    backfillProgress.completedAt = new Date();
    throw error;
  }
}

// Stop the backfill process
export function stopBackfill(): { success: boolean; message: string } {
  if (backfillProgress.status !== "running") {
    return {
      success: false,
      message: "No backfill is currently running",
    };
  }

  backfillProgress.status = "completed";
  backfillProgress.completedAt = new Date();
  backfillProgress.error = "Stopped by user";

  return {
    success: true,
    message: `Backfill stopped. Processed ${backfillProgress.processedIdeas}/${backfillProgress.totalIdeas} ideas`,
  };
}
