/**
 * Semantic Similarity Search
 *
 * Uses OpenAI embeddings to find conceptually similar patents
 * based on vector similarity rather than keyword matching.
 */

import OpenAI from "openai";
import { type PriorArtResult } from "./search-engine";
import { type GooglePatentResult } from "./google-patents";

// Embedding cache to avoid repeated API calls
const embeddingCache = new Map<string, number[]>();

/**
 * Generate embedding for text using OpenAI
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  // Check cache first
  const cacheKey = text.substring(0, 500); // Use first 500 chars as cache key
  if (embeddingCache.has(cacheKey)) {
    return embeddingCache.get(cacheKey)!;
  }

  const openai = new OpenAI();

  try {
    // Truncate text to fit token limit (8192 tokens for text-embedding-3-small)
    const truncatedText = text.substring(0, 8000);

    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: truncatedText,
      encoding_format: "float",
    });

    const embedding = response.data[0].embedding;

    // Cache the result
    embeddingCache.set(cacheKey, embedding);

    return embedding;
  } catch (error) {
    console.error('[SemanticSearch] Failed to generate embedding:', error);
    throw error;
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same length');
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }

  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (magnitudeA * magnitudeB);
}

/**
 * Similarity thresholds and their meanings
 */
export const SIMILARITY_THRESHOLDS = {
  IDENTICAL: 0.90,      // Likely anticipating prior art
  HIGHLY_SIMILAR: 0.80, // Modify claims recommended
  RELATED: 0.65,        // Cite in IDS
  TANGENTIAL: 0.50,     // Background reference
} as const;

/**
 * Get similarity type from score
 */
export function getSimilarityTypeFromScore(
  score: number
): PriorArtResult['similarityType'] {
  if (score >= SIMILARITY_THRESHOLDS.IDENTICAL) return 'identical';
  if (score >= SIMILARITY_THRESHOLDS.HIGHLY_SIMILAR) return 'highly_similar';
  if (score >= SIMILARITY_THRESHOLDS.RELATED) return 'related';
  return 'tangential';
}

/**
 * Find semantically similar patents from a candidate set
 */
export async function findSemanticallySimilar(
  ideaEmbedding: number[],
  candidatePatents: PriorArtResult[],
  threshold: number = 0.65
): Promise<PriorArtResult[]> {
  console.log(`[SemanticSearch] Analyzing ${candidatePatents.length} candidates`);

  const results: PriorArtResult[] = [];

  // Process patents in batches to avoid rate limits
  const BATCH_SIZE = 10;
  for (let i = 0; i < candidatePatents.length; i += BATCH_SIZE) {
    const batch = candidatePatents.slice(i, i + BATCH_SIZE);

    const batchResults = await Promise.all(
      batch.map(async (patent) => {
        try {
          // Generate embedding for patent text
          const patentText = `${patent.title} ${patent.abstract}`;
          const patentEmbedding = await generateEmbedding(patentText);

          // Calculate similarity
          const similarity = cosineSimilarity(ideaEmbedding, patentEmbedding);

          if (similarity >= threshold) {
            return {
              ...patent,
              relevanceScore: Math.round(similarity * 100),
              similarityType: getSimilarityTypeFromScore(similarity),
              source: 'semantic' as const,
            };
          }
          return null;
        } catch (error) {
          console.warn(`[SemanticSearch] Failed for patent ${patent.id}:`, error);
          return null;
        }
      })
    );

    results.push(...batchResults.filter((r): r is PriorArtResult => r !== null));

    // Small delay between batches to avoid rate limits
    if (i + BATCH_SIZE < candidatePatents.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  // Sort by similarity score
  results.sort((a, b) => b.relevanceScore - a.relevanceScore);

  console.log(`[SemanticSearch] Found ${results.length} similar patents above threshold ${threshold}`);

  return results;
}

/**
 * Batch generate embeddings for multiple texts
 */
export async function generateEmbeddingsBatch(
  texts: string[]
): Promise<number[][]> {
  const openai = new OpenAI();

  try {
    const truncatedTexts = texts.map(t => t.substring(0, 8000));

    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: truncatedTexts,
      encoding_format: "float",
    });

    return response.data.map(d => d.embedding);
  } catch (error) {
    console.error('[SemanticSearch] Batch embedding failed:', error);
    throw error;
  }
}

/**
 * Find the most semantically distinct features of an idea
 * compared to prior art
 */
export async function findDistinctFeatures(
  idea: { title: string; abstract: string; claims: string[] },
  priorArt: PriorArtResult[]
): Promise<string[]> {
  const openai = new OpenAI();

  if (priorArt.length === 0) {
    return ['No prior art found for comparison'];
  }

  // Summarize prior art for comparison
  const priorArtSummary = priorArt
    .slice(0, 5)
    .map(p => `- ${p.title}: ${p.abstract.substring(0, 200)}`)
    .join('\n');

  const prompt = `Analyze the following patent idea and compare it to prior art. Identify 3-5 SPECIFIC technical features that distinguish this idea from the prior art.

PATENT IDEA:
Title: ${idea.title}
Abstract: ${idea.abstract}
Key Claims: ${idea.claims.join('; ')}

PRIOR ART:
${priorArtSummary}

List ONLY the distinguishing technical features as bullet points. Be specific about technical aspects, not general claims. Focus on:
1. Novel technical mechanisms or algorithms
2. Unique combinations of known elements
3. Specific improvements over prior art
4. New applications or use cases

Format: Return only a JSON array of strings, each being a distinct feature.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a patent examiner identifying novel features. Return only a JSON array of strings."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content || '[]';
    const jsonMatch = content.match(/\[[\s\S]*\]/);

    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as string[];
    }

    return ['Analysis not available'];
  } catch (error) {
    console.error('[SemanticSearch] Feature analysis failed:', error);
    return ['Feature analysis failed'];
  }
}

/**
 * Calculate semantic cluster for patent grouping
 */
export async function clusterPatentsBySimilarity(
  patents: PriorArtResult[],
  numClusters: number = 5
): Promise<Map<string, PriorArtResult[]>> {
  // Simple clustering based on IPC codes for now
  // In production, use k-means on embeddings

  const clusters = new Map<string, PriorArtResult[]>();

  for (const patent of patents) {
    // Use first IPC class as cluster key
    const clusterKey = patent.ipcClasses[0]?.substring(0, 4) || 'OTHER';

    if (!clusters.has(clusterKey)) {
      clusters.set(clusterKey, []);
    }
    clusters.get(clusterKey)!.push(patent);
  }

  // Limit to top N clusters by size
  const sortedClusters = Array.from(clusters.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, numClusters);

  return new Map(sortedClusters);
}

/**
 * Calculate pairwise similarity matrix for visualization
 */
export async function calculateSimilarityMatrix(
  patents: PriorArtResult[]
): Promise<number[][]> {
  const embeddings: number[][] = [];

  // Generate embeddings for all patents
  for (const patent of patents.slice(0, 20)) { // Limit to 20 for performance
    const text = `${patent.title} ${patent.abstract}`;
    const embedding = await generateEmbedding(text);
    embeddings.push(embedding);
  }

  // Calculate pairwise similarities
  const matrix: number[][] = [];
  for (let i = 0; i < embeddings.length; i++) {
    const row: number[] = [];
    for (let j = 0; j < embeddings.length; j++) {
      row.push(cosineSimilarity(embeddings[i], embeddings[j]));
    }
    matrix.push(row);
  }

  return matrix;
}

export default {
  generateEmbedding,
  cosineSimilarity,
  findSemanticallySimilar,
  findDistinctFeatures,
  getSimilarityTypeFromScore,
  SIMILARITY_THRESHOLDS,
};
