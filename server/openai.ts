import OpenAI from "openai";
import type { LinkedInProfileData } from "./linkedin";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
// Using gpt-4o model for optimal performance and reliability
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
6. Patentability scores (novelty 1-10, defensibility 1-10, speedToClaim 1-10, market value as dollar amount only like "$5M" or "$20M" - no score suffix)
7. Three key prior art gaps
8. ROI estimate
9. Three potential risks
10. Three specific next steps
11. MVP development cost estimate (range like "$25K-$75K" based on technical complexity)
12. MVP development timeframe using modern AI tools and rapid development methods (e.g., "2-3 months with AI acceleration" - keep timeframes realistic but acknowledge AI/automation advantages)
13. Provisional patent filing cost estimate (typically "$5K-$15K" based on technical complexity and claim breadth)

Target novelty scores ≥7/10 for strong patentability.
Estimate MVP costs realistically: simple software $20K-$50K, hardware prototypes $75K-$200K, biotech/medical $200K-$500K+.
MVP timeframes with AI tools: simple software 1-2 months, complex software 3-4 months, hardware 4-6 months, biotech 6-12 months.
Provisional patent costs: simple concepts $5K-$8K, moderate complexity $8K-$12K, highly technical $12K-$15K.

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
        "speedToClaim": 6,
        "marketValue": "$5M"
      },
      "priorArtGaps": ["Gap 1", "Gap 2", "Gap 3"],
      "roi": "40% cost reduction over 2 years",
      "risks": ["Risk 1", "Risk 2", "Risk 3"],
      "nextSteps": ["Step 1", "Step 2", "Step 3"],
      "mvpCost": "$25K-$75K",
      "mvpTimeframe": "2-3 months with AI acceleration",
      "provisionalPatentCost": "$8K-$12K"
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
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

export async function generateUSPTOContent(
  title: string,
  problem: string,
  solution: string,
  marketOpportunity: string,
  claims: { method: string; device: string; system?: string },
  priorArtGaps: string[],
  industry: string,
  subdomain: string
): Promise<any> {
  const prompt = `You are an expert patent attorney drafting a USPTO provisional patent application. Generate COMPLETE USPTO-COMPLIANT content.

INVENTION TITLE: ${title}
FIELD: ${industry} - ${subdomain}
PROBLEM: ${problem}
SOLUTION: ${solution}
MARKET OPPORTUNITY: ${marketOpportunity}
PRIOR ART GAPS: ${priorArtGaps.join(", ")}

CLAIMS PROVIDED:
Method: ${claims.method}
Device: ${claims.device}
System: ${claims.system || "N/A"}

Generate USPTO provisional application content following this EXACT structure:

{
  "fieldOfInvention": "1 paragraph describing the technical field and domain",
  "background": {
    "currentState": "1 paragraph describing current state of technology",
    "problems": ["Problem 1 from existing tech", "Problem 2", "Problem 3", "Problem 4"],
    "limitations": ["Limitation 1 of prior art", "Limitation 2", "Limitation 3"],
    "need": "1 paragraph describing the need for this invention"
  },
  "briefSummary": "3 paragraphs summarizing the invention, its key features, and advantages",
  "drawingDescriptions": [
    {"figNumber": 1, "description": "System architecture overview showing..."},
    {"figNumber": 2, "description": "Process flowchart illustrating..."},
    {"figNumber": 3, "description": "Component 1 diagram depicting..."},
    {"figNumber": 4, "description": "Component 2 diagram showing..."},
    {"figNumber": 5, "description": "Component 3 detailed view..."},
    {"figNumber": 6, "description": "Component combination and interaction..."},
    {"figNumber": 7, "description": "Threshold selection mechanism..."},
    {"figNumber": 8, "description": "Selective process implementation..."},
    {"figNumber": 9, "description": "Example outputs and results..."},
    {"figNumber": 10, "description": "Performance comparison chart..."}
  ],
  "detailedDescription": [
    {"section": "Overview", "content": "Detailed technical description with reference to FIG. 1..."},
    {"section": "System Architecture", "content": "Description referencing FIG. 2 and FIG. 3..."},
    {"section": "Core Components", "content": "Technical details with equations if applicable, referencing FIG. 4-6..."},
    {"section": "Processing Method", "content": "Step-by-step process description referencing FIG. 7-8..."},
    {"section": "Implementation Details", "content": "Specific implementation with technical parameters..."},
    {"section": "Performance Analysis", "content": "Results and metrics referencing FIG. 9-10..."},
    {"section": "Variations", "content": "Alternative embodiments and configurations..."},
    {"section": "Advantages", "content": "Summary of technical and commercial advantages..."}
  ],
  "claims": [
    "1. A method comprising: (a) ${claims.method.split(':')[1]?.trim() || 'first step'}; (b) analyzing...; (c) determining...; (d) applying...; (e) generating...; (f) validating...; (g) outputting...; (h) storing results.",
    "2. The method of claim 1, wherein the analyzing step comprises evaluating multiple parameters simultaneously.",
    "3. The method of claim 1, wherein the determining step uses adaptive thresholds based on input characteristics.",
    "4. The method of claim 1, further comprising iterative refinement of results.",
    "5. The method of claim 1, wherein the method is performed in real-time with latency under 100ms.",
    "6. The method of claim 1, wherein the outputting includes detailed metadata and confidence scores.",
    "7. A system comprising: (a) ${claims.device.split(':')[1]?.trim() || 'first component'}; (b) a processing module; (c) an analysis engine; (d) a data storage unit; (e) an interface component; (f) a validation module; (g) an output generator; (h) a control system.",
    "8. The system of claim 7, wherein the processing module operates with parallel processing capabilities.",
    "9. The system of claim 7, wherein the system includes machine learning models for adaptive optimization."
  ],
  "abstract": "Single paragraph 100-150 words describing the invention, problem solved, key technical approach, and main advantages. NO equations or claim language."
}

REQUIREMENTS:
- Field of Invention: 1 concise paragraph
- Background: 4 problems, 3 limitations, substantive descriptions
- Brief Summary: Exactly 3 paragraphs
- Drawings: Exactly 10 figure descriptions, technically detailed
- Detailed Description: 8 sections, reference specific figures
- Claims: 9 total (Claims 1 and 7 are independent, 2-6 depend on 1, 8-9 depend on 7)
- Abstract: 100-150 words, NO equations, plain language
- All content must be technically accurate and USPTO-compliant`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert USPTO patent attorney. Generate complete, technically accurate provisional patent content in valid JSON format."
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

    return JSON.parse(content);
  } catch (error) {
    console.error("Error generating USPTO content:", error);
    throw new Error("Failed to generate USPTO content. Please try again.");
  }
}

export async function searchPriorArt(
  title: string,
  solution: string,
  claims: { method: string; device: string; system?: string }
): Promise<any> {
  const prompt = `You are an expert patent examiner conducting a prior art search. Analyze the following invention for potential prior art:

Title: ${title}
Solution: ${solution}
Claims:
- Method: ${claims.method}
- Device: ${claims.device}
- System: ${claims.system || "N/A"}

Conduct a comprehensive prior art analysis and return a JSON object with this exact structure:
{
  "searchedAt": "ISO timestamp",
  "summary": "2-3 sentence summary of the prior art landscape",
  "similarPatents": [
    {
      "title": "Similar patent title",
      "number": "Patent number if known (or omit)",
      "similarity": "Brief description of similarity",
      "differentiators": ["Key difference 1", "Key difference 2"]
    }
  ],
  "patentabilityAssessment": "Assessment of patentability given the prior art (2-3 sentences)",
  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"]
}

Focus on finding 3-5 most relevant similar patents or technologies. Be thorough but concise.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert patent examiner. Respond only with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 4096,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const parsed = JSON.parse(content);
    return {
      ...parsed,
      searchedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Error searching prior art:", error);
    throw new Error("Failed to search prior art. Please try again.");
  }
}

export async function chatWithAssistant(messages: Array<{ role: string; content: string }>): Promise<string> {
  const systemPrompt = `You are a helpful AI assistant for PatentHunt.ai, an AI-powered patent idea generator. You help users with:

1. Understanding patents and patent processes
2. USPTO filing procedures and requirements
3. How to use the PatentHunt.ai application
4. Interpreting patent evaluation metrics (novelty, defensibility, market value, ROI)
5. Next steps for pursuing patent protection
6. General patent strategy and IP advice

Key Information about PatentHunt.ai:
- Users can generate 1-5 patent ideas by entering their industry, subdomain, and problem
- Each patent idea includes: title, problem/solution, claims (method/device/system), scores, prior art gaps, risks, next steps, ROI estimate, MVP cost/timeframe
- Users can search for prior art to validate uniqueness
- Users can generate USPTO-ready provisional patent application packages (6 PDFs in a ZIP file)
- Patents are saved to a dashboard for later reference
- Scores: Novelty (how new), Defensibility (how hard to copy), Market Value ($ opportunity)

Be friendly, helpful, and concise. Provide actionable advice. If you don't know something specific, admit it and suggest resources like USPTO.gov or consulting a patent attorney.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
      ],
      max_completion_tokens: 1024,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    return content;
  } catch (error) {
    console.error("Error in chat assistant:", error);
    throw new Error("Failed to get response from AI assistant");
  }
}

/**
 * Analyze LinkedIn profile data to extract industry problems and generate patent ideas
 */
export async function analyzeLinkedInProfile(profileData: LinkedInProfileData): Promise<{
  industry: string;
  subdomain: string;
  problem: string;
  analysis: string;
}> {
  const experiences = profileData.experiences
    .map((exp, idx) => `${idx + 1}. ${exp.title} at ${exp.company} (${exp.startDate} - ${exp.endDate || 'Present'})${exp.description ? `\n   ${exp.description}` : ''}`)
    .join('\n');
  
  const educations = profileData.educations
    .map((edu) => `${edu.degree || 'Degree'} in ${edu.fieldOfStudy || 'N/A'} from ${edu.school}`)
    .join('\n');
  
  const skills = profileData.skills.join(', ');
  
  const prompt = `You are an expert patent strategist and innovation consultant. Analyze this LinkedIn profile to identify the most valuable patent opportunities based on this person's career expertise.

PROFILE INFORMATION:
Name: ${profileData.fullName}
Headline: ${profileData.headline}
Location: ${profileData.location || 'N/A'}

ABOUT:
${profileData.about || 'No about section provided'}

WORK EXPERIENCE:
${experiences || 'No work experience listed'}

EDUCATION:
${educations || 'No education listed'}

SKILLS:
${skills || 'No skills listed'}

TASK:
1. Analyze their career trajectory, industry expertise, and domain knowledge
2. Identify the PRIMARY industry they work in (e.g., Healthcare, Fintech, Cybersecurity, AI/ML, etc.)
3. Identify the SPECIFIC subdomain or niche (e.g., Medical Devices, Payment Processing, Network Security, etc.)
4. Identify the TOP 3-5 PROBLEMS this person likely faces or has expertise solving in their industry
5. Choose the SINGLE MOST VALUABLE problem that would make the best patent opportunity

Return your analysis as JSON with this exact structure:
{
  "industry": "Primary industry name",
  "subdomain": "Specific subdomain/niche",
  "problem": "The single most valuable problem to solve (detailed, 2-3 sentences describing the specific pain point with metrics/context)",
  "analysis": "Brief explanation of why this problem was chosen based on their expertise (2-3 sentences)",
  "alternativeProblems": [
    "Alternative problem 1",
    "Alternative problem 2",
    "Alternative problem 3"
  ]
}

Make the problem statement specific and actionable - not generic. Include metrics, pain points, or business impact where possible based on their industry expertise.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const analysis = JSON.parse(content);
    
    return {
      industry: analysis.industry || "Technology",
      subdomain: analysis.subdomain || "General",
      problem: analysis.problem || "Efficiency and automation challenges",
      analysis: analysis.analysis || "Based on career experience",
    };
  } catch (error) {
    console.error("Error analyzing LinkedIn profile:", error);
    throw new Error("Failed to analyze LinkedIn profile");
  }
}

/**
 * Generate complete USPTO documents configuration for a patent idea
 * This creates all the structured data needed for the modular 5-document system
 */
export async function generateUSPTODocumentsConfig(
  title: string,
  problem: string,
  solution: string,
  marketOpportunity: string,
  claims: { method: string; device: string; system?: string },
  priorArtGaps: string[],
  industry: string,
  subdomain: string
): Promise<any> {
  const prompt = `You are an expert patent attorney preparing a complete USPTO provisional patent application. Generate comprehensive, structured content for all required documents.

INVENTION DETAILS:
Title: ${title}
Industry: ${industry} - ${subdomain}
Problem: ${problem}
Solution: ${solution}
Market Opportunity: ${marketOpportunity}
Prior Art Gaps: ${priorArtGaps.join(", ")}

EXISTING CLAIMS:
Method: ${claims.method}
Device: ${claims.device}
System: ${claims.system || "N/A"}

Generate a COMPLETE USPTO documents configuration with this EXACT JSON structure:

{
  "fieldOfInvention": "1-2 sentences describing the technical field (e.g., 'This invention relates to machine learning systems for predictive analytics, specifically to methods and apparatus for real-time data processing.')",
  
  "background": {
    "currentState": "2-3 sentences describing existing technology state",
    "problems": [
      "Current limitation 1",
      "Current limitation 2", 
      "Current limitation 3",
      "Current limitation 4"
    ],
    "limitations": [
      "Prior art limitation 1",
      "Prior art limitation 2",
      "Prior art limitation 3"
    ],
    "need": "1-2 sentences describing why this invention is needed"
  },
  
  "summary": {
    "overview": "2-3 sentences summarizing the invention's core innovation",
    "keyFeatures": [
      "Key feature/advantage 1",
      "Key feature/advantage 2",
      "Key feature/advantage 3",
      "Key feature/advantage 4"
    ],
    "advantages": "2-3 sentences describing technical and commercial benefits"
  },
  
  "detailedSections": [
    {
      "title": "System Overview",
      "paragraphs": [
        "Detailed paragraph 1 describing system architecture with references to FIG. 1 and FIG. 2",
        "Detailed paragraph 2 with technical specifics",
        "Detailed paragraph 3 explaining key components"
      ]
    },
    {
      "title": "Core Components",
      "paragraphs": [
        "Paragraph describing component 1 with reference to FIG. 3",
        "Paragraph describing component 2 with reference to FIG. 4",
        "Paragraph describing component interactions with reference to FIG. 5"
      ]
    },
    {
      "title": "Processing Method",
      "paragraphs": [
        "Step-by-step process description referencing FIG. 6 and FIG. 7",
        "Detailed implementation specifics with technical parameters",
        "Algorithm or logic flow explanation with reference to FIG. 8"
      ]
    },
    {
      "title": "Implementation Details",
      "paragraphs": [
        "Hardware/software implementation details with reference to FIG. 9",
        "Configuration and setup procedures",
        "Technical specifications and parameters with reference to FIG. 10"
      ]
    },
    {
      "title": "Results and Performance",
      "paragraphs": [
        "Performance metrics and benchmarks with reference to FIG. 11",
        "Comparative analysis with prior art with reference to FIG. 12",
        "Example use cases and outcomes"
      ]
    },
    {
      "title": "Alternative Embodiments",
      "paragraphs": [
        "Variation 1 of the invention",
        "Variation 2 with different configuration",
        "Variation 3 for specific use cases"
      ]
    }
  ],
  
  "claims": {
    "independent": [
      {
        "number": 1,
        "preamble": "A method for [doing something innovative]",
        "elements": [
          "receiving input data comprising [specific data types]",
          "processing the input data using [specific technique or algorithm]",
          "determining [specific output or result] based on [criteria]",
          "applying [transformation or operation] to generate [result]",
          "validating [the result] against [threshold or criteria]",
          "outputting [final result] to [destination or user interface]"
        ],
        "wherein": "the processing step operates in real-time with latency under 100ms"
      },
      {
        "number": 10,
        "preamble": "A system for [doing the same innovative thing]",
        "elements": [
          "a processor configured to execute instructions",
          "a memory storing [specific data structures or models]",
          "an input interface for receiving [data]",
          "a processing module configured to [perform key operation]",
          "an output interface for transmitting [results]"
        ]
      }
    ],
    "dependent": [
      {
        "number": 2,
        "dependsOn": 1,
        "limitation": "wherein the input data comprises sensor readings from multiple sources"
      },
      {
        "number": 3,
        "dependsOn": 1,
        "limitation": "wherein the processing uses machine learning models trained on historical data"
      },
      {
        "number": 4,
        "dependsOn": 1,
        "limitation": "further comprising storing the results in a distributed database"
      },
      {
        "number": 5,
        "dependsOn": 2,
        "limitation": "wherein the sensor readings are preprocessed to remove noise and outliers"
      },
      {
        "number": 6,
        "dependsOn": 1,
        "limitation": "wherein the method is performed continuously in a streaming data environment"
      },
      {
        "number": 7,
        "dependsOn": 1,
        "limitation": "wherein the validation includes comparing against multiple threshold values"
      },
      {
        "number": 8,
        "dependsOn": 1,
        "limitation": "further comprising generating alerts when anomalies are detected"
      },
      {
        "number": 9,
        "dependsOn": 1,
        "limitation": "wherein the output is formatted for display on a user dashboard"
      },
      {
        "number": 11,
        "dependsOn": 10,
        "limitation": "wherein the processor is part of a distributed computing cluster"
      },
      {
        "number": 12,
        "dependsOn": 10,
        "limitation": "wherein the system further comprises a caching layer for improved performance"
      }
    ]
  },
  
  "figures": [
    {
      "number": 1,
      "title": "System Architecture Overview",
      "description": "A block diagram showing the overall system architecture including data input, processing modules, and output interfaces"
    },
    {
      "number": 2,
      "title": "Data Flow Diagram",
      "description": "A flowchart illustrating the complete data flow from input to output through various processing stages"
    },
    {
      "number": 3,
      "title": "Component 1 Detail",
      "description": "A detailed schematic of the primary processing component showing internal modules and data pathways"
    },
    {
      "number": 4,
      "title": "Component 2 Detail",
      "description": "A detailed diagram of the secondary processing component illustrating algorithm implementation"
    },
    {
      "number": 5,
      "title": "Component Interaction",
      "description": "A diagram showing how multiple components interact and exchange data within the system"
    },
    {
      "number": 6,
      "title": "Processing Method Flowchart",
      "description": "A flowchart depicting the step-by-step processing method with decision points and data transformations"
    },
    {
      "number": 7,
      "title": "Algorithm Logic Flow",
      "description": "A detailed flowchart showing the core algorithm logic including loops, conditions, and data operations"
    },
    {
      "number": 8,
      "title": "State Diagram",
      "description": "A state transition diagram showing different operational states and triggers for state changes"
    },
    {
      "number": 9,
      "title": "Hardware Implementation",
      "description": "A hardware architecture diagram showing physical components, connections, and interfaces"
    },
    {
      "number": 10,
      "title": "Software Stack",
      "description": "A layered diagram illustrating the software architecture including APIs, services, and data layers"
    },
    {
      "number": 11,
      "title": "Performance Metrics Graph",
      "description": "A graph showing performance benchmarks comparing the invention to prior art solutions"
    },
    {
      "number": 12,
      "title": "Use Case Example",
      "description": "A diagram illustrating a specific use case scenario with sample inputs and expected outputs"
    }
  ],
  
  "abstract": "A concise 150-word summary of the invention describing: (1) what it is, (2) how it works, (3) what problem it solves, and (4) key advantages. Must be exactly 150 words or less, written in third-person technical language suitable for USPTO submission."
}

CRITICAL REQUIREMENTS:
1. Generate exactly 12 figures with varied, specific descriptions relevant to the invention
2. Create at least 1-2 independent claims and 8-10 dependent claims with specific technical limitations
3. Abstract must be 150 words or less
4. All sections must reference specific figure numbers (FIG. 1, FIG. 2, etc.)
5. Make content specific to THIS invention - not generic templates
6. Use proper USPTO terminology and formatting
7. Ensure dependent claims properly reference their parent claim numbers
8. Number claims sequentially (1, 2, 3... for dependent claims on claim 1, then jump to 10+ for independent claim 2)

Return ONLY valid JSON with no additional text.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an expert patent attorney preparing USPTO provisional applications. Respond only with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const config = JSON.parse(content);
    
    // Validate that we have all required fields
    if (!config.fieldOfInvention || !config.background || !config.summary || 
        !config.detailedSections || !config.claims || !config.figures || !config.abstract) {
      throw new Error("Incomplete USPTO documents configuration generated");
    }
    
    return config;
  } catch (error) {
    console.error("Error generating USPTO documents configuration:", error);
    throw new Error("Failed to generate USPTO documents configuration. Please try again.");
  }
}
