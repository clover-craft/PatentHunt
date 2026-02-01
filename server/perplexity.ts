import fetch from "node-fetch";

const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;
const PERPLEXITY_API_URL = "https://api.perplexity.ai/chat/completions";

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
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 2000,
        temperature: 0.3,
        return_images: false,
        return_related_questions: false,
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
