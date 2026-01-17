/**
 * Prior Art Search Engine
 *
 * Multi-source, citation-chain, semantic similarity search
 * with real patent database integration.
 */

import { searchGooglePatents, type GooglePatentResult } from "./google-patents";
import { findSemanticallySimilar, generateEmbedding } from "./semantic-search";
import { buildCitationChain, type CitationChain } from "./citation-analysis";
import { suggestClassifications, type ClassificationSuggestion } from "./classification";

// Core interfaces
export interface PriorArtResult {
  id: string;
  patentNumber?: string;
  title: string;
  abstract: string;
  publicationDate: string;
  inventors?: string[];
  assignee?: string;
  source: 'google_patents' | 'uspto' | 'semantic' | 'ai_generated';
  relevanceScore: number; // 0-100
  similarityType: 'identical' | 'highly_similar' | 'related' | 'tangential';
  matchedClaims: string[]; // Which claims this affects
  citationType?: 'backward' | 'forward' | 'examiner_cited';
  ipcClasses: string[];
  cpcClasses: string[];
  url: string;
  thumbnailUrl?: string;
}

export interface LandscapeAnalysis {
  totalPatentsInSpace: number;
  topAssignees: { name: string; count: number }[];
  yearDistribution: { year: number; count: number }[];
  geographicCoverage: { country: string; count: number }[];
  technologyClusters: { cluster: string; patents: number }[];
}

export interface NoveltyAssessment {
  overallNoveltyScore: number; // 0-100
  noveltyGaps: string[]; // What makes this different
  riskFactors: string[]; // Closest prior art concerns
  recommendation: 'proceed' | 'modify_claims' | 'narrow_scope' | 'abandon';
}

export interface SearchMetadata {
  sourcesSearched: string[];
  totalResultsFound: number;
  searchDurationMs: number;
  lastUpdated: string;
}

export interface PriorArtSearchResponse {
  query: {
    title: string;
    abstract: string;
    claims: string[];
    ipcSuggestions: string[];
  };
  results: PriorArtResult[];
  landscapeAnalysis: LandscapeAnalysis;
  noveltyAssessment: NoveltyAssessment;
  searchMetadata: SearchMetadata;
}

export interface PriorArtSearchParams {
  searchDepth: 'quick' | 'standard' | 'comprehensive';
  includeExpired: boolean;
  dateRange: { from: string; to: string };
  geographies: string[]; // ['US', 'EP', 'WO', 'CN', 'JP']
  excludeAssignees: string[]; // Filter out own company's patents
  focusOnClaims: number[]; // Which claim numbers to prioritize
}

export interface PatentIdea {
  id: string;
  title: string;
  problem: string;
  solution: string;
  claims: {
    method?: string;
    device?: string;
    system?: string;
  };
  priorArtGaps?: string[];
}

/**
 * Main search orchestrator
 */
export async function searchPriorArt(
  idea: PatentIdea,
  industry: string,
  params: PriorArtSearchParams
): Promise<PriorArtSearchResponse> {
  const startTime = Date.now();
  const sourcesSearched: string[] = [];
  const allResults: PriorArtResult[] = [];

  // Build search query
  const abstract = `${idea.problem} ${idea.solution}`;
  const claims = [
    idea.claims.method,
    idea.claims.device,
    idea.claims.system,
  ].filter(Boolean) as string[];

  // Get IPC/CPC suggestions
  const classifications = suggestClassifications(idea.title, abstract, industry);
  const ipcSuggestions = classifications.ipc;

  console.log(`[PriorArt] Starting ${params.searchDepth} search for: ${idea.title}`);
  console.log(`[PriorArt] Suggested classifications: ${ipcSuggestions.join(', ')}`);

  try {
    // QUICK: AI-only analysis (always run)
    sourcesSearched.push('ai_analysis');
    const aiResults = await generateAIPriorArtAnalysis(idea, industry);
    allResults.push(...aiResults);

    // STANDARD: Add Google Patents keyword search
    if (params.searchDepth === 'standard' || params.searchDepth === 'comprehensive') {
      sourcesSearched.push('google_patents');
      const googleResults = await searchGooglePatents({
        keywords: extractKeywords(idea.title, abstract),
        ipcCodes: ipcSuggestions,
        dateFrom: params.dateRange.from,
        dateTo: params.dateRange.to,
        countries: params.geographies,
        excludeAssignees: params.excludeAssignees,
        limit: params.searchDepth === 'comprehensive' ? 100 : 50,
      });

      const mappedGoogleResults = googleResults.map(r => mapGooglePatentResult(r, idea, claims));
      allResults.push(...mappedGoogleResults);
    }

    // COMPREHENSIVE: Add semantic search + citation chain
    if (params.searchDepth === 'comprehensive') {
      // Semantic similarity search
      sourcesSearched.push('semantic_similarity');
      const embedding = await generateEmbedding(`${idea.title} ${abstract} ${claims.join(' ')}`);
      const semanticResults = await findSemanticallySimilar(
        embedding,
        allResults.filter(r => r.source === 'google_patents'),
        0.65
      );

      // Update results with semantic scores
      for (const semResult of semanticResults) {
        const existing = allResults.find(r => r.id === semResult.id);
        if (existing) {
          existing.relevanceScore = Math.max(existing.relevanceScore, semResult.relevanceScore);
          existing.similarityType = semResult.similarityType;
        }
      }

      // Citation chain analysis for top results
      sourcesSearched.push('citation_chain');
      const topResults = allResults
        .filter(r => r.patentNumber && r.relevanceScore > 70)
        .slice(0, 5);

      for (const result of topResults) {
        if (result.patentNumber) {
          try {
            const citations = await buildCitationChain(result.patentNumber, 1);
            const citationResults = mapCitationChainResults(citations, claims);
            allResults.push(...citationResults);
          } catch (error) {
            console.warn(`[PriorArt] Citation chain failed for ${result.patentNumber}:`, error);
          }
        }
      }
    }

    // Deduplicate results
    const uniqueResults = deduplicateResults(allResults);

    // Sort by relevance
    uniqueResults.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Generate landscape analysis
    const landscapeAnalysis = generateLandscapeAnalysis(uniqueResults);

    // Generate novelty assessment
    const noveltyAssessment = generateNoveltyAssessment(uniqueResults, idea, claims);

    const searchDurationMs = Date.now() - startTime;
    console.log(`[PriorArt] Search completed in ${searchDurationMs}ms, found ${uniqueResults.length} results`);

    return {
      query: {
        title: idea.title,
        abstract,
        claims,
        ipcSuggestions,
      },
      results: uniqueResults.slice(0, 50), // Limit to top 50
      landscapeAnalysis,
      noveltyAssessment,
      searchMetadata: {
        sourcesSearched,
        totalResultsFound: uniqueResults.length,
        searchDurationMs,
        lastUpdated: new Date().toISOString(),
      },
    };

  } catch (error) {
    console.error('[PriorArt] Search failed:', error);
    throw error;
  }
}

/**
 * Extract keywords from title and abstract for search
 */
function extractKeywords(title: string, abstract: string): string[] {
  const text = `${title} ${abstract}`.toLowerCase();

  // Remove common stop words
  const stopWords = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'this',
    'that', 'these', 'those', 'it', 'its', 'which', 'who', 'whom',
    'what', 'where', 'when', 'why', 'how', 'all', 'each', 'every',
    'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
    'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
    'just', 'also', 'now', 'using', 'used', 'use', 'method', 'system',
    'device', 'apparatus', 'comprising', 'includes', 'including',
  ]);

  // Tokenize and filter
  const words = text
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !stopWords.has(word));

  // Count frequency
  const frequency: Record<string, number> = {};
  for (const word of words) {
    frequency[word] = (frequency[word] || 0) + 1;
  }

  // Return top keywords by frequency
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word]) => word);
}

/**
 * Generate AI-based prior art analysis
 */
async function generateAIPriorArtAnalysis(
  idea: PatentIdea,
  industry: string
): Promise<PriorArtResult[]> {
  // This uses OpenAI to generate likely prior art references
  // In production, this would call the OpenAI API

  const results: PriorArtResult[] = [];

  // For now, return empty - the actual AI analysis will be added
  // when integrated with the full search flow

  return results;
}

/**
 * Map Google Patents result to PriorArtResult format
 */
function mapGooglePatentResult(
  gResult: GooglePatentResult,
  idea: PatentIdea,
  claims: string[]
): PriorArtResult {
  const relevanceScore = calculateRelevanceScore(gResult, idea);
  const similarityType = getSimilarityType(relevanceScore);
  const matchedClaims = findMatchedClaims(gResult, claims);

  return {
    id: gResult.publicationNumber,
    patentNumber: gResult.publicationNumber,
    title: gResult.title,
    abstract: gResult.abstract,
    publicationDate: gResult.publicationDate,
    inventors: gResult.inventors,
    assignee: gResult.assignee,
    source: 'google_patents',
    relevanceScore,
    similarityType,
    matchedClaims,
    ipcClasses: gResult.ipcCodes,
    cpcClasses: gResult.cpcCodes,
    url: `https://patents.google.com/patent/${gResult.publicationNumber}`,
    thumbnailUrl: gResult.thumbnailUrl,
  };
}

/**
 * Calculate relevance score based on keyword and classification matching
 */
function calculateRelevanceScore(gResult: GooglePatentResult, idea: PatentIdea): number {
  let score = 50; // Base score

  const ideaText = `${idea.title} ${idea.problem} ${idea.solution}`.toLowerCase();
  const patentText = `${gResult.title} ${gResult.abstract}`.toLowerCase();

  // Keyword overlap
  const ideaWords = new Set(ideaText.split(/\s+/).filter(w => w.length > 4));
  const patentWords = new Set(patentText.split(/\s+/).filter(w => w.length > 4));

  let overlap = 0;
  for (const word of Array.from(ideaWords)) {
    if (patentWords.has(word)) overlap++;
  }

  const overlapRatio = overlap / Math.max(ideaWords.size, 1);
  score += overlapRatio * 30; // Up to +30 for keyword overlap

  // Recency bonus (more recent = more relevant for prior art)
  const pubYear = parseInt(gResult.publicationDate.substring(0, 4));
  const currentYear = new Date().getFullYear();
  if (pubYear >= currentYear - 3) score += 10;
  else if (pubYear >= currentYear - 5) score += 5;

  // Title similarity (higher weight)
  const titleOverlap = calculateTitleSimilarity(idea.title, gResult.title);
  score += titleOverlap * 15;

  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Calculate title similarity
 */
function calculateTitleSimilarity(title1: string, title2: string): number {
  const words1 = new Set(title1.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  const words2 = new Set(title2.toLowerCase().split(/\s+/).filter(w => w.length > 3));

  let overlap = 0;
  for (const word of Array.from(words1)) {
    if (words2.has(word)) overlap++;
  }

  return overlap / Math.max(words1.size, words2.size, 1);
}

/**
 * Determine similarity type based on relevance score
 */
function getSimilarityType(score: number): PriorArtResult['similarityType'] {
  if (score >= 90) return 'identical';
  if (score >= 75) return 'highly_similar';
  if (score >= 55) return 'related';
  return 'tangential';
}

/**
 * Find which claims are affected by prior art
 */
function findMatchedClaims(gResult: GooglePatentResult, claims: string[]): string[] {
  const matched: string[] = [];
  const patentText = `${gResult.title} ${gResult.abstract}`.toLowerCase();

  for (let i = 0; i < claims.length; i++) {
    const claim = claims[i];
    if (!claim) continue;

    const claimWords = claim.toLowerCase().split(/\s+/).filter(w => w.length > 4);
    let matchCount = 0;

    for (const word of claimWords) {
      if (patentText.includes(word)) matchCount++;
    }

    if (matchCount / claimWords.length > 0.3) {
      matched.push(`Claim ${i + 1}`);
    }
  }

  return matched;
}

/**
 * Map citation chain results to PriorArtResult format
 */
function mapCitationChainResults(
  chain: CitationChain,
  claims: string[]
): PriorArtResult[] {
  const results: PriorArtResult[] = [];

  // Add backward citations
  for (const citation of chain.backwardCitations) {
    results.push({
      ...citation,
      citationType: 'backward',
      relevanceScore: Math.max(citation.relevanceScore - 10, 30), // Slightly lower relevance
    });
  }

  // Add forward citations
  for (const citation of chain.forwardCitations) {
    results.push({
      ...citation,
      citationType: 'forward',
      relevanceScore: Math.max(citation.relevanceScore - 15, 25),
    });
  }

  // Add examiner citations (highest weight)
  for (const citation of chain.examinerCitations) {
    results.push({
      ...citation,
      citationType: 'examiner_cited',
      relevanceScore: Math.min(citation.relevanceScore + 15, 100), // Boost examiner citations
    });
  }

  return results;
}

/**
 * Deduplicate results by patent number/ID
 */
function deduplicateResults(results: PriorArtResult[]): PriorArtResult[] {
  const seen = new Map<string, PriorArtResult>();

  for (const result of results) {
    const key = result.patentNumber || result.id;
    const existing = seen.get(key);

    if (!existing || result.relevanceScore > existing.relevanceScore) {
      seen.set(key, result);
    }
  }

  return Array.from(seen.values());
}

/**
 * Generate landscape analysis from search results
 */
function generateLandscapeAnalysis(results: PriorArtResult[]): LandscapeAnalysis {
  // Count assignees
  const assigneeCounts: Record<string, number> = {};
  for (const result of results) {
    if (result.assignee) {
      const normalized = normalizeAssigneeName(result.assignee);
      assigneeCounts[normalized] = (assigneeCounts[normalized] || 0) + 1;
    }
  }

  // Year distribution
  const yearCounts: Record<number, number> = {};
  for (const result of results) {
    const year = parseInt(result.publicationDate.substring(0, 4));
    if (!isNaN(year)) {
      yearCounts[year] = (yearCounts[year] || 0) + 1;
    }
  }

  // Geographic coverage (from patent number prefix)
  const countryCounts: Record<string, number> = {};
  for (const result of results) {
    if (result.patentNumber) {
      const country = extractCountryFromPatentNumber(result.patentNumber);
      countryCounts[country] = (countryCounts[country] || 0) + 1;
    }
  }

  // Technology clusters (from IPC classes)
  const clusterCounts: Record<string, number> = {};
  for (const result of results) {
    for (const ipc of result.ipcClasses.slice(0, 2)) {
      const cluster = ipc.substring(0, 4); // First 4 chars of IPC
      clusterCounts[cluster] = (clusterCounts[cluster] || 0) + 1;
    }
  }

  return {
    totalPatentsInSpace: results.length,
    topAssignees: Object.entries(assigneeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, count })),
    yearDistribution: Object.entries(yearCounts)
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([year, count]) => ({ year: parseInt(year), count })),
    geographicCoverage: Object.entries(countryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([country, count]) => ({ country, count })),
    technologyClusters: Object.entries(clusterCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([cluster, patents]) => ({ cluster, patents })),
  };
}

/**
 * Normalize assignee name for counting
 */
function normalizeAssigneeName(name: string): string {
  return name
    .toUpperCase()
    .replace(/,?\s*(INC|LLC|LTD|CORP|CO|CORPORATION|INCORPORATED|LIMITED)\.?$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract country code from patent number
 */
function extractCountryFromPatentNumber(patentNumber: string): string {
  const match = patentNumber.match(/^([A-Z]{2})/);
  return match ? match[1] : 'OTHER';
}

/**
 * Generate novelty assessment based on search results
 */
function generateNoveltyAssessment(
  results: PriorArtResult[],
  idea: PatentIdea,
  claims: string[]
): NoveltyAssessment {
  // Calculate overall novelty score
  const identicalCount = results.filter(r => r.similarityType === 'identical').length;
  const highlySimilarCount = results.filter(r => r.similarityType === 'highly_similar').length;
  const relatedCount = results.filter(r => r.similarityType === 'related').length;

  let noveltyScore = 85; // Start optimistic
  noveltyScore -= identicalCount * 30;
  noveltyScore -= highlySimilarCount * 15;
  noveltyScore -= relatedCount * 5;
  noveltyScore = Math.max(5, Math.min(95, noveltyScore));

  // Identify novelty gaps (what makes this different)
  const noveltyGaps: string[] = [];
  if (idea.priorArtGaps && idea.priorArtGaps.length > 0) {
    noveltyGaps.push(...idea.priorArtGaps);
  }
  if (identicalCount === 0) {
    noveltyGaps.push("No identical prior art found in searched databases");
  }
  if (highlySimilarCount <= 2) {
    noveltyGaps.push("Limited highly similar references suggest novel approach");
  }

  // Identify risk factors
  const riskFactors: string[] = [];
  const topResults = results.slice(0, 5);
  for (const result of topResults) {
    if (result.similarityType === 'identical' || result.similarityType === 'highly_similar') {
      riskFactors.push(
        `${result.patentNumber || result.title.substring(0, 30)} (${result.relevanceScore}% similar) - ${result.matchedClaims.join(', ') || 'general overlap'}`
      );
    }
    if (result.citationType === 'examiner_cited') {
      riskFactors.push(
        `Examiner-cited: ${result.patentNumber || result.title.substring(0, 30)} - likely to be cited again`
      );
    }
  }

  // Determine recommendation
  let recommendation: NoveltyAssessment['recommendation'];
  if (noveltyScore >= 75 && identicalCount === 0) {
    recommendation = 'proceed';
  } else if (noveltyScore >= 55 && identicalCount === 0) {
    recommendation = 'modify_claims';
  } else if (noveltyScore >= 35) {
    recommendation = 'narrow_scope';
  } else {
    recommendation = 'abandon';
  }

  return {
    overallNoveltyScore: noveltyScore,
    noveltyGaps,
    riskFactors,
    recommendation,
  };
}

export default searchPriorArt;
