import OpenAI from "openai";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function generatePatentIdeas(
  industry: string,
  subdomain: string,
  problem: string,
  numIdeas: number
): Promise<any[]> {
  const prompt = `You are an expert patent attorney and innovation consultant. Generate ${numIdeas} novel, defensible patent ideas.

Industry: ${industry}
Subdomain: ${subdomain}
Problem: ${problem}

For each patent idea, provide:
1. A concise title (max 80 characters)
2. The specific problem being addressed with metrics
3. The core innovative solution
4. Market opportunity estimate
5. Three detailed patent claims (method, device, and system)
6. Patentability scores (novelty 1-10, defensibility 1-10, market value like "$5M" or "$20M")
7. Three key prior art gaps
8. ROI estimate
9. Three potential risks
10. Three specific next steps

Target novelty scores ≥7/10 for strong patentability.

Return a JSON object with an "ideas" array. Each idea must have this exact structure:
{
  "ideas": [
    {
      "id": "unique-id",
      "title": "Descriptive title",
      "problem": "Current gap with metrics",
      "solution": "Core innovation",
      "marketOpportunity": "Market size and opportunity",
      "claims": {
        "method": "A method comprising: step 1, step 2, step 3",
        "device": "A device comprising: component 1, component 2",
        "system": "A system comprising: element 1, element 2"
      },
      "scores": {
        "novelty": 8,
        "defensibility": 7,
        "marketValue": "$5M"
      },
      "priorArtGaps": ["Gap 1", "Gap 2", "Gap 3"],
      "roi": "40% cost reduction over 2 years",
      "risks": ["Risk 1", "Risk 2", "Risk 3"],
      "nextSteps": ["Step 1", "Step 2", "Step 3"]
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are an expert patent attorney. Respond only with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const parsed = JSON.parse(content);
    const ideas = parsed.ideas || [];
    
    if (!Array.isArray(ideas)) {
      throw new Error("Response does not contain ideas array");
    }

    return ideas.slice(0, numIdeas).map((idea, index) => ({
      ...idea,
      id: idea.id || `patent-${Date.now()}-${index}`,
    }));
  } catch (error) {
    console.error("Error generating patent ideas:", error);
    throw new Error("Failed to generate patent ideas. Please try again.");
  }
}
