# PatentHunt ROI Scoring System v2.0
## Implementation Guide

---

## Overview

This update adds an 8-criteria ROI-focused scoring system with **Detectability** as the highest-weighted criterion (20%). The goal: identify patents that are cheap to file/build but highly monetizable through licensing.

### Key Changes

| Component | File | Status |
|-----------|------|--------|
| ROI Scoring Engine | `server/scoring/roi-scoring-engine.ts` | NEW |
| Schema Updates | `shared/schema.ts` | UPDATE |
| OpenAI Prompts | `server/openai.ts` | UPDATE |
| Dashboard Display | `client/src/pages/Dashboard.tsx` | UPDATE |
| Migration Script | `server/migrations/retrofit-roi-scores.ts` | NEW |

---

## Implementation Steps

### Step 1: Add the ROI Scoring Engine

Copy `roi-scoring-engine.ts` to your project:

```bash
cp roi-scoring-engine.ts /path/to/patenthunt/server/scoring/
```

This file provides:
- `calculateROIScore()` - Main scoring function
- `isGoldenPatent()` - Check for ideal patent profile
- Parsing utilities for costs, market values, timeframes

### Step 2: Update Schema

Open `shared/schema.ts` and make these changes:

**2a. Update `patentScoresSchema` (around line 657):**

```typescript
export const patentScoresSchema = z.object({
  novelty: z.number().min(0).max(10),
  defensibility: z.number().min(0).max(10),
  speedToClaim: z.number().min(0).max(10).optional(),
  detectability: z.number().min(1).max(10).optional(), // NEW
  marketValue: z.string(),
  monetizationPotential: z.string().optional(), // NEW
});
```

**2b. Update `cppsInputDataSchema` (around line 687):**

```typescript
export const cppsInputDataSchema = z.object({
  trlLevel: z.number().min(1).max(9),
  regulatoryPathway: z.enum(['none', 'fcc', 'epa', 'fda-510k', 'fda-denovo', 'fda-pma', 'itar']),
  competitiveDensity: z.enum(['crowded', 'moderate', 'whitespace']),
  priorArtSimilarity: z.number().min(0).max(100),
  tamTier: z.enum(['under100m', '100m-1b', '1b-10b', 'over10b']),
  trackOneFiling: z.boolean().optional(),
  entityStatus: z.enum(['micro', 'small', 'large']).optional(),
  detectability: z.number().min(1).max(10).optional(), // NEW
  detectabilityRationale: z.string().optional(), // NEW
  monetizationPath: z.enum(['license', 'assign', 'enforce', 'defensive']).optional(), // NEW
  potentialLicensees: z.array(z.string()).optional(), // NEW
});
```

**2c. Add `roiScoreSchema` (after `cppsScoreSchema`):**

```typescript
export const roiScoreSchema = z.object({
  roiScore: z.number().min(0).max(100),
  scores: z.object({
    novelty: z.number(),
    defensibility: z.number(),
    detectability: z.number(),
    speedToMarket: z.number(),
    developmentCost: z.number(),
    filingCost: z.number(),
    marketSize: z.number(),
    monetizationPotential: z.number(),
  }),
  contributions: z.object({
    novelty: z.number(),
    defensibility: z.number(),
    detectability: z.number(),
    speedToMarket: z.number(),
    developmentCost: z.number(),
    filingCost: z.number(),
    marketSize: z.number(),
    monetizationPotential: z.number(),
  }),
  tier: z.enum(['elite', 'excellent', 'very_good', 'good', 'moderate', 'poor']),
  recommendation: z.enum(['FILE_IMMEDIATELY', 'HIGH_PRIORITY', 'RECOMMENDED', 'REVIEW_FIRST', 'NEEDS_WORK', 'SKIP']),
  recommendationColor: z.enum(['green', 'yellow-green', 'yellow', 'orange', 'red']),
  isFileWorthy: z.boolean(),
  isGoldenPatent: z.boolean().optional(),
  goldenPatentMet: z.array(z.string()).optional(),
  goldenPatentNotMet: z.array(z.string()).optional(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  scoringVersion: z.string(),
  scoredAt: z.string(),
});

export type ROIScore = z.infer<typeof roiScoreSchema>;
```

**2d. Update `patentIdeaSchema` (around line 777):**

Add the `roiScores` field:

```typescript
export const patentIdeaSchema = z.object({
  // ... existing fields ...
  cppsInputData: cppsInputDataSchema.optional(),
  cppsScores: cppsScoreSchema.optional(),
  roiScores: roiScoreSchema.optional(), // NEW
});
```

### Step 3: Update OpenAI Prompts

Open `server/openai.ts` and make these changes:

**3a. Add import at top:**

```typescript
import { calculateROIScore, isGoldenPatent, type ROIScoreInput } from "./scoring/roi-scoring-engine";
```

**3b. Update the prompt in `generatePatentIdeas`:**

Replace the prompt with the version from `openai-updates.ts`. Key additions:
- Detectability scale (1-10) with detailed guidance
- `scores.detectability` field in JSON output
- `cppsInputData.detectability` and `detectabilityRationale`
- `cppsInputData.monetizationPath` and `potentialLicensees`

**3c. Update post-processing:**

After getting AI response, calculate ROI scores:

```typescript
// After CPPS calculation:
const roiInput: ROIScoreInput = {
  novelty: idea.scores?.novelty || 7,
  defensibility: idea.scores?.defensibility || 7,
  detectability: idea.scores?.detectability || 5,
  speedToClaim: idea.scores?.speedToClaim,
  mvpCost: idea.mvpCost,
  provisionalPatentCost: idea.provisionalPatentCost,
  marketValue: idea.scores?.marketValue,
  mvpTimeframe: idea.mvpTimeframe,
};

const roiScores = calculateROIScore(roiInput);
const goldenCheck = isGoldenPatent(roiScores);

return {
  ...idea,
  cppsInputData,
  cppsScores,
  roiScores: {
    ...roiScores,
    isGoldenPatent: goldenCheck.isGolden,
    goldenPatentMet: goldenCheck.met,
    goldenPatentNotMet: goldenCheck.notMet,
  },
};
```

### Step 4: Update Dashboard

See `dashboard-updates.tsx` for complete changes. Key additions:

1. **ROIScoreDisplay component** - Shows 8-criteria breakdown
2. **FilingBadge component** - Shows 70+ threshold status
3. **Updated sorting** - Uses ROI score instead of composite
4. **70+ filter toggle** - Show only file-worthy patents
5. **Detectability column** - Visible in patent list

### Step 5: Run Migration

Retrofit existing patents with ROI scores:

```bash
cd /path/to/patenthunt
npx tsx server/migrations/retrofit-roi-scores.ts
```

This will:
- Add default detectability (5) to all existing patents
- Calculate ROI scores for all ideas
- Identify any Golden Patents in your portfolio
- Log summary of changes

---

## The 8 Criteria

| Criterion | Weight | What It Measures | Score Interpretation |
|-----------|--------|------------------|---------------------|
| **Detectability** | **20%** | Can we catch infringers? | 10 = scriptable, 1 = undetectable |
| Novelty | 15% | Uniqueness vs prior art | 10 = completely new, 1 = obvious |
| Defensibility | 15% | Claim strength | 10 = ironclad, 1 = easy to design around |
| Monetization | 15% | Licensing/sale value | Based on $ potential |
| Speed to Market | 10% | Time to file | Based on weeks |
| Development Cost | 10% | MVP cost (inverted) | Lower cost = higher score |
| Market Size | 10% | TAM | Based on $ millions |
| Filing Cost | 5% | USPTO fees (inverted) | Lower cost = higher score |

---

## Score Tiers

| Score | Tier | Recommendation | UI Color |
|-------|------|----------------|----------|
| 90-100 | Elite | FILE_IMMEDIATELY | 🟢 Green |
| 80-89 | Excellent | HIGH_PRIORITY | 🟢 Green |
| 70-79 | Very Good | RECOMMENDED | 🟢 Yellow-Green |
| 60-69 | Good | REVIEW_FIRST | 🟡 Yellow |
| 50-59 | Moderate | NEEDS_WORK | 🟠 Orange |
| 0-49 | Poor | SKIP | 🔴 Red |

**Filing Threshold: 70+** = Recommended for filing

---

## Golden Patent Profile

A "Golden Patent" meets ALL criteria:
- Novelty ≥ 7
- Defensibility ≥ 7
- **Detectability ≥ 9** (non-negotiable)
- Speed score ≥ 7 (< 8 weeks)
- Dev cost score ≥ 6 (< $100K)
- Filing cost score ≥ 8 (< $8K)
- Market score ≥ 3 (> $50M)
- Monetization score ≥ 6 (> $500K)

---

## Detectability Scale Reference

| Score | Level | How Infringement Is Detected |
|-------|-------|------------------------------|
| 10 | Fully Scriptable | Public API, visible web UI, SaaS features |
| 9 | Easily Observable | Public website, app store screenshots |
| 8 | Basic Tools | Browser dev tools, network traffic |
| 7 | Account Access | B2B after login, free trial |
| 6 | Specific Conditions | Certain use cases only |
| 5 | Manual Inspection | Hardware teardown, decompilation |
| 4 | Insider Knowledge | Need expertise to detect |
| 3 | Behind Firewall | Internal enterprise tools |
| 2 | Deeply Hidden | Backend algorithms only |
| 1 | Undetectable | Trade secret territory |

---

## Testing

After implementation, verify:

1. **New patents** generate with detectability scores
2. **ROI scores** calculate correctly (check formula)
3. **Dashboard** displays scores and badges
4. **70+ filter** works correctly
5. **Sorting by ROI** ranks correctly
6. **Migration** ran without errors

### Test Case

Generate a patent and verify:
```json
{
  "scores": {
    "novelty": 8,
    "defensibility": 7,
    "detectability": 9,
    "marketValue": "$50M"
  },
  "roiScores": {
    "roiScore": 78,
    "isFileWorthy": true,
    "tier": "very_good"
  }
}
```

---

## Troubleshooting

**Issue: ROI scores not appearing**
- Check that `calculateROIScore` is imported correctly
- Verify the schema update includes `roiScores` field
- Check server logs for errors

**Issue: Migration fails**
- Ensure database connection is configured
- Check for malformed ideas arrays in existing patents
- Run with `DEBUG=true` for verbose logging

**Issue: Detectability always 5**
- Verify OpenAI prompt includes detectability guidance
- Check that AI response includes `scores.detectability`
- May need to update model to gpt-4o for best results

---

## Files Included

```
patenthunt-scoring/
├── server/
│   ├── scoring/
│   │   └── roi-scoring-engine.ts      # Core scoring logic
│   └── migrations/
│       └── retrofit-roi-scores.ts      # Migration script
├── shared/
│   └── schema-updates.ts               # Schema changes
├── client/
│   └── dashboard-updates.tsx           # UI components
├── openai-updates.ts                   # Prompt changes
└── IMPLEMENTATION_GUIDE.md             # This file
```

---

## Next Steps After Implementation

1. ✅ Run migration on existing patents
2. ✅ Test new patent generation
3. ✅ Verify dashboard displays correctly
4. 🔄 Train team on new scoring system
5. 🔄 Review patents with detectability < 5 (may not be worth filing)
6. 🔄 Identify Golden Patents for priority filing

---

## Support

If you encounter issues:
1. Check server logs for errors
2. Verify schema changes are complete
3. Test with a single patent generation
4. Review migration script output

For questions about the scoring algorithm, see the comments in `roi-scoring-engine.ts`.
