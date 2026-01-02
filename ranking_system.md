# PatentHunt.AI - Ranking & Scoring System

**Last Updated:** January 2, 2026  
**Version:** 2.2

---

## Overview

PatentHunt.AI uses a multi-dimensional scoring system to evaluate patent strength and prioritize filing decisions. Each patent idea receives scores across several metrics that combine into a composite score.

---

## Score Categories

| Score Range | Category | Description | Recommendation | Color Code |
|-------------|----------|-------------|----------------|------------|
| 80-100 | Highly Recommended | Strong novelty, high defensibility | File immediately | Green |
| 60-79 | Recommended | Good potential with minor risks | File after review | Blue |
| 40-59 | Consider With Modifications | Moderate risk, needs improvement | Revise before filing | Yellow |
| 20-39 | Not Recommended | High risk, weak claims | Do not file | Orange |
| 1-19 | Do Not File | Prior art exists, not defensible | Abandon | Red |

---

## Individual Scoring Metrics

### 1. Novelty Score (0-10)
- **Definition:** Uniqueness compared to existing prior art
- **High Score (8-10):** No close prior art, highly original
- **Medium Score (5-7):** Some related art exists, clear differentiators
- **Low Score (1-4):** Significant overlap with existing patents

### 2. Defensibility Score (0-10)
- **Definition:** Strength of legal protection potential
- **High Score (8-10):** Clear claims, narrow prior art, strong boundaries
- **Medium Score (5-7):** Defensible with modifications
- **Low Score (1-4):** Broad prior art, weak claim structure

### 3. Speed to Claim (weeks)
- **Definition:** Estimated time to file provisional patent
- **Fast (1-4 weeks):** Ready to file, minimal research needed
- **Medium (5-8 weeks):** Some additional work required
- **Slow (9+ weeks):** Significant preparation needed

### 4. Market Value ($)
- **Definition:** Total addressable market opportunity
- **Displayed as:** Dollar amount (e.g., $5M, $50M, $500M)
- **Parsed for calculations:** Supports $1.2M, $5.3B formats

---

## Composite Score Formula

```
Composite = (Novelty x 0.35) + (Defensibility x 0.35) + 
            ((10 - Speed/4) x 0.20) + (MarketTier x 0.10)
```

### Market Tier Mapping
| Market Value | Tier Score |
|--------------|------------|
| $1B+ | 10 |
| $100M-$999M | 8 |
| $10M-$99M | 6 |
| $1M-$9M | 4 |
| <$1M | 2 |

---

## Prior Art Search Scoring

When prior art search is performed, an additional **Patentability Score (1-100)** is generated:

| Score | Assessment |
|-------|------------|
| 100 | Perfect opportunity, no prior art conflicts, highly novel |
| 80-99 | Excellent opportunity, minimal prior art issues |
| 60-79 | Good opportunity, some prior art but clear differentiators |
| 40-59 | Moderate opportunity, significant prior art but possible with modifications |
| 20-39 | Weak opportunity, heavy prior art overlap |
| 1-19 | Do not file, too much prior art overlap |

---

## Display Implementation

### Score Badges
- Scores 7+ displayed in **green** (success)
- Scores 5-6 displayed in **amber** (warning)
- Scores below 5 displayed in **red** (destructive)

### Dashboard Rankings
1. **Within Industry:** Patents ranked by composite score
2. **Top 10 Cross-Industry:** Best patents across all industries
3. **Sortable by:** Newest, Oldest, Score

### PDF Reports
- All 5 scores displayed per patent
- Top patents highlighted
- Score breakdown tables included

---

## Usage in Application

### Patent Card Display
Each patent card shows:
- Novelty score with icon
- Defensibility score with shield icon
- Speed to claim in weeks
- Market value in dollars
- Composite score (calculated)

### Industry Summary Downloads
Users can download:
- All patents in an industry
- Top 10, Top 20, or Top 50 by composite score
- PDF includes complete score breakdown

### Expert Validation
Experts review and validate scores, providing:
- Adjusted market assessments
- Technical feasibility ratings
- Prior art findings
- Implementation recommendations
