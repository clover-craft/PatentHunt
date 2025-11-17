import type { IStorage } from "./storage";
import type { Industry, SavedPatent, PatentIdea } from "@shared/schema";
import { generateVagueJobDescription } from "./openai";

/**
 * Extract keywords from text for classification
 */
function extractKeywords(text: string): string[] {
  // Convert to lowercase, split by non-word characters, filter out short words
  return text
    .toLowerCase()
    .split(/\W+/)
    .filter(word => word.length > 3)
    .filter(word => !['that', 'this', 'with', 'from', 'have', 'been', 'will', 'they', 'their', 'were', 'what', 'when', 'where', 'which', 'while'].includes(word));
}

/**
 * Classify patent into best matching industry
 */
function classifyPatent(
  patent: {
    industry: string;
    subdomain: string;
    problem: string;
    ideas: Array<{ title: string; solution: string; marketOpportunity: string }>;
  },
  industries: Industry[]
): { industryId: string; confidenceScore: number; industry: Industry } {
  // Extract keywords from patent data
  const patentText = [
    patent.industry,
    patent.subdomain,
    patent.problem,
    ...patent.ideas.map(idea => `${idea.title} ${idea.solution} ${idea.marketOpportunity}`)
  ].join(' ');
  
  const patentKeywords = extractKeywords(patentText);
  
  // Score each industry
  let bestMatch: { industry: Industry; score: number; matches: number } | null = null;
  
  for (const industry of industries) {
    const industryKeywords = (industry.keywords as string[]).map(k => k.toLowerCase());
    
    // Count keyword matches
    let matches = 0;
    for (const keyword of patentKeywords) {
      if (industryKeywords.some(ik => ik.includes(keyword) || keyword.includes(ik))) {
        matches++;
      }
    }
    
    // Calculate confidence score (normalized to 0-1)
    const score = patentKeywords.length > 0 ? matches / patentKeywords.length : 0;
    
    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { industry, score, matches };
    }
  }
  
  // Fallback to first industry if no good match found
  if (!bestMatch) {
    bestMatch = { industry: industries[0], score: 0.3, matches: 0 };
  }
  
  console.log(`[JobBoard] Patent classified to industry: ${bestMatch.industry.name} with confidence ${bestMatch.score.toFixed(2)}`);
  
  return {
    industryId: bestMatch.industry.id,
    confidenceScore: bestMatch.score,
    industry: bestMatch.industry
  };
}

/**
 * Assess patent complexity to determine experience requirements and pay multiplier
 */
function assessComplexity(patent: {
  ideas: Array<{
    solution: string;
    claims: any;
    scores: { novelty: number; defensibility: number };
    priorArtGaps: string[];
  }>;
}): {
  complexityScore: number; // 1-10
  yearsExperience: number; // 3-7
  payMultiplier: number; // 1.0-1.5
} {
  let totalComplexity = 0;
  let factors = 0;
  
  for (const idea of patent.ideas) {
    // Factor 1: Text length (longer = more complex)
    const solutionLength = idea.solution.length;
    const lengthScore = Math.min(10, Math.floor(solutionLength / 200)); // ~200 chars = 1 point
    totalComplexity += lengthScore;
    factors++;
    
    // Factor 2: Claims complexity (count claims)
    const claimsText = JSON.stringify(idea.claims);
    const claimsScore = Math.min(10, Math.floor(claimsText.length / 300));
    totalComplexity += claimsScore;
    factors++;
    
    // Factor 3: Novelty score (higher = more complex)
    const noveltyScore = idea.scores.novelty || 5;
    totalComplexity += noveltyScore;
    factors++;
    
    // Factor 4: Defensibility score (higher = more complex)
    const defensibilityScore = idea.scores.defensibility || 5;
    totalComplexity += defensibilityScore;
    factors++;
    
    // Factor 5: Prior art gaps (more gaps = more complex)
    const priorArtScore = Math.min(10, idea.priorArtGaps.length * 2);
    totalComplexity += priorArtScore;
    factors++;
  }
  
  // Calculate average complexity (1-10 scale)
  const complexityScore = Math.min(10, Math.max(1, Math.round(totalComplexity / factors)));
  
  // Map complexity to years of experience (3-7 years)
  // Complexity 1-3 = 3 years, 4-6 = 5 years, 7-10 = 7 years
  let yearsExperience = 3;
  if (complexityScore >= 7) {
    yearsExperience = 7;
  } else if (complexityScore >= 4) {
    yearsExperience = 5;
  }
  
  // Map complexity to pay multiplier (1.0-1.5)
  // Linear interpolation: complexity 1 = 1.0x, complexity 10 = 1.5x
  const payMultiplier = Math.round((1.0 + (complexityScore - 1) * 0.5 / 9) * 100) / 100;
  
  console.log(`[JobBoard] Complexity assessed: score=${complexityScore}, years=${yearsExperience}, multiplier=${payMultiplier}`);
  
  return {
    complexityScore,
    yearsExperience,
    payMultiplier
  };
}

/**
 * Professional HTML job posting template
 */
const JOB_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>[JOB_ID] - Patent Expert Position</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      line-height: 1.6;
      color: #1E293B;
      background: #F8FAFC;
      padding: 20px;
    }
    .container { 
      max-width: 900px; 
      margin: 0 auto; 
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: white;
      padding: 40px 30px;
    }
    .job-number {
      font-size: 14px;
      font-weight: 600;
      opacity: 0.9;
      margin-bottom: 8px;
    }
    h1 { 
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 12px;
      line-height: 1.2;
    }
    .posted-date {
      font-size: 14px;
      opacity: 0.85;
    }
    .content { padding: 40px 30px; }
    .section { margin-bottom: 32px; }
    h2 { 
      font-size: 24px;
      font-weight: 600;
      color: #2563eb;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 2px solid #E2E8F0;
    }
    h3 {
      font-size: 18px;
      font-weight: 600;
      color: #1E293B;
      margin-bottom: 12px;
      margin-top: 20px;
    }
    p { 
      margin-bottom: 12px;
      color: #475569;
      font-size: 16px;
    }
    ul, ol { 
      margin-left: 24px;
      margin-bottom: 16px;
    }
    li { 
      margin-bottom: 10px;
      color: #475569;
      font-size: 16px;
    }
    .compensation-box {
      background: #F1F5F9;
      border-left: 4px solid #2563eb;
      padding: 20px;
      margin: 20px 0;
      border-radius: 8px;
    }
    .compensation-box strong {
      color: #2563eb;
      font-size: 18px;
    }
    .highlight {
      background: #EFF6FF;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
      border: 1px solid #BFDBFE;
    }
    .cta-button {
      display: inline-block;
      background: #2563eb;
      color: white;
      padding: 14px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 16px;
      margin-top: 20px;
      transition: background 0.2s;
    }
    .cta-button:hover {
      background: #1d4ed8;
    }
    .footer {
      background: #F8FAFC;
      padding: 30px;
      border-top: 1px solid #E2E8F0;
      text-align: center;
      color: #64748B;
      font-size: 14px;
    }
    @media (max-width: 768px) {
      .header { padding: 30px 20px; }
      .content { padding: 30px 20px; }
      h1 { font-size: 26px; }
      h2 { font-size: 20px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="job-number">Job ID: [JOB_ID]</div>
      <h1>Patent Expert - [INDUSTRY]</h1>
      <div class="posted-date">Posted: [POST_DATE]</div>
    </div>
    
    <div class="content">
      <div class="section">
        <h2>About This Opportunity</h2>
        <p>We are seeking an experienced patent expert to evaluate and provide specialized consultation on a novel patent application in the [INDUSTRY] sector.</p>
        
        <div class="highlight">
          <h3>Patent Focus</h3>
          <p><strong>[PATENT_TITLE]</strong></p>
          <p>[PATENT_SUMMARY]</p>
        </div>
      </div>

      <div class="section">
        <h2>Key Responsibilities</h2>
        <ul>
          <li>Conduct thorough prior art analysis and patent landscape research</li>
          <li>Review and refine patent claims for maximum defensibility</li>
          <li>Assess novelty, patentability, and commercial viability</li>
          <li>Provide strategic recommendations for patent prosecution</li>
          <li>Identify potential patent infringement risks and mitigation strategies</li>
          <li>Collaborate with inventors and legal teams to strengthen the application</li>
          <li>Prepare detailed technical analysis and documentation</li>
        </ul>
      </div>

      <div class="section">
        <h2>Required Qualifications</h2>
        <ul>
          <li><strong>[YEARS]+ years</strong> of experience in patent analysis, patent law, or related technical field</li>
          <li>Advanced degree (Master's or Ph.D.) in [INDUSTRY] or closely related discipline</li>
          <li>Proven track record of patent applications, grants, or prosecution experience</li>
          <li>Deep understanding of USPTO requirements and patent examination processes</li>
          <li>Strong analytical and technical writing skills</li>
          <li>Experience with prior art searches and freedom-to-operate analysis</li>
          <li>Familiarity with patent databases (USPTO, Google Patents, PatentScope)</li>
        </ul>

        <h3>Preferred Qualifications</h3>
        <ul>
          <li>Patent Agent or Patent Attorney credentials (USPTO registration)</li>
          <li>Experience in [INDUSTRY] patent landscape and competitive analysis</li>
          <li>Published research or patents in related technical domains</li>
          <li>Consulting experience with startups or R&D organizations</li>
        </ul>
      </div>

      <div class="section">
        <h2>Compensation</h2>
        <div class="compensation-box">
          <p><strong>$[MIN] - $[MAX]</strong> per project</p>
          <p style="margin-top: 12px; color: #475569;">Competitive compensation based on complexity and expertise. Additional bonuses available for successful patent grants.</p>
        </div>
      </div>

      <div class="section">
        <h2>About Our Platform</h2>
        <p>We connect innovative inventors with top-tier patent experts to accelerate the patent application process and maximize IP value. Our platform facilitates:</p>
        <ul>
          <li>Streamlined collaboration between inventors and experts</li>
          <li>AI-assisted prior art analysis and claim generation</li>
          <li>Comprehensive project management and documentation</li>
          <li>Secure communication and confidentiality protections</li>
        </ul>
      </div>

      <div class="section">
        <h2>Application Process</h2>
        <ol>
          <li><strong>Submit Application:</strong> Complete the expert application form with your credentials and experience</li>
          <li><strong>Initial Review:</strong> Our team reviews your qualifications (typically within 48 hours)</li>
          <li><strong>Technical Assessment:</strong> Selected candidates complete a brief technical evaluation</li>
          <li><strong>Project Match:</strong> We match you with suitable patent projects based on your expertise</li>
          <li><strong>Engagement:</strong> Begin collaboration with inventors and start earning</li>
        </ol>
        
        <a href="#apply" class="cta-button">Apply Now</a>
      </div>

      <div class="section">
        <h2>Frequently Asked Questions</h2>
        
        <h3>What is the project duration?</h3>
        <p>Most projects range from 2-6 weeks, depending on complexity. You'll have flexibility to work on your schedule while meeting agreed milestones.</p>
        
        <h3>Is this remote work?</h3>
        <p>Yes, all work is performed remotely. You can collaborate from anywhere with internet access.</p>
        
        <h3>How are payments handled?</h3>
        <p>Payments are milestone-based and processed securely through our platform. Typical milestones include: initial assessment (30%), draft analysis (40%), final report (30%).</p>
        
        <h3>What about confidentiality?</h3>
        <p>All experts sign NDAs and confidentiality agreements. We take IP protection seriously and use secure communication channels.</p>
        
        <h3>Can I work on multiple projects?</h3>
        <p>Yes, experts can work on multiple projects simultaneously, subject to availability and conflict-of-interest checks.</p>
      </div>
    </div>

    <div class="footer">
      <p><strong>PatentHunt.AI Expert Network</strong></p>
      <p>Connecting Innovation with Expertise</p>
      <p style="margin-top: 12px;">Job ID: [JOB_ID] | Posted: [POST_DATE]</p>
      <p style="margin-top: 8px;">This posting expires 30 days from posting date</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Generate a job posting for a patent using VAGUE descriptions to protect IP
 */
async function generateJobPosting(
  patentId: string,
  patent: SavedPatent,
  storage: IStorage
): Promise<string> {
  console.log(`[JobBoard] Generating VAGUE job posting for patent ${patentId} to protect IP`);
  
  // Get all industries
  const industries = await storage.getIndustries();
  if (industries.length === 0) {
    throw new Error("No industries found in database");
  }
  
  // Classify patent to best matching industry
  const classification = classifyPatent(
    {
      industry: patent.request.industry,
      subdomain: patent.request.subdomain,
      problem: patent.request.problem,
      ideas: patent.ideas.map(idea => ({
        title: idea.title,
        solution: idea.solution,
        marketOpportunity: idea.marketOpportunity
      }))
    },
    industries
  );
  
  // Assess complexity
  const complexity = assessComplexity({
    ideas: patent.ideas.map(idea => ({
      solution: idea.solution,
      claims: idea.claims,
      scores: idea.scores,
      priorArtGaps: idea.priorArtGaps
    }))
  });
  
  // Extract key info WITHOUT revealing the solution
  const firstIdea = patent.ideas[0];
  const problemHint = patent.request.problem.substring(0, 100); // Just a hint
  const marketValue = firstIdea.scores?.marketValue || "$1M";
  const complexityScore = Math.round((firstIdea.scores?.novelty || 5) * 0.7 + (firstIdea.scores?.defensibility || 5) * 0.3);

  // Generate vague but compelling job description using AI
  const jobData = await generateVagueJobDescription(
    patent.request.industry,
    patent.request.subdomain,
    problemHint,
    marketValue,
    complexityScore
  );
  
  // Generate unique job number
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  
  // Get count of existing jobs for this industry to generate unique number
  const existingJobs = await storage.listJobPostings({ industryId: classification.industryId });
  const count = existingJobs.length + 1;
  
  const jobNumber = `AIVH-${classification.industry.slug.toUpperCase()}-${year}-${month}-${String(count).padStart(3, '0')}`;
  
  // Calculate adjusted pay
  const basePayMin = classification.industry.basePayMin;
  const basePayMax = classification.industry.basePayMax;
  const payMin = Math.round(basePayMin * complexity.payMultiplier);
  const payMax = Math.round(basePayMax * complexity.payMultiplier);
  
  // Build minimal HTML content from vague description (NO claim language)
  const htmlContent = `
    <div class="job-description">
      <h3>About This Opportunity</h3>
      ${jobData.description.split('\n').map((p: string) => `<p>${p}</p>`).join('\n')}
      
      <h3>Required Expertise</h3>
      <ul>
        ${jobData.requiredExpertise.map((exp: string) => `<li>${exp}</li>`).join('\n')}
      </ul>
      
      <h3>Compensation</h3>
      <p><strong>$${payMin.toLocaleString()} - $${payMax.toLocaleString()}</strong> per hour</p>
      <p>Competitive compensation based on complexity and expertise. Remote work opportunity.</p>
      
      <h3>Confidentiality Notice</h3>
      <p>This is a confidential patent development project. Specific technical details will be shared only with selected experts under NDA.</p>
    </div>
  `;
  
  // Set expiration date (30 days from now)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  
  // Determine status
  const status = "open";
  
  // Generate random base applicant count for engagement metrics (0-10)
  const baseApplicantCount = Math.floor(Math.random() * 11); // 0-10 inclusive
  
  // Create job posting
  const jobPosting = await storage.createJobPosting({
    jobNumber,
    patentId,
    industryId: classification.industryId,
    status,
    title: jobData.title, // Use AI-generated vague title
    htmlContent,
    payMin,
    payMax,
    baseApplicantCount,
    yearsExperience: complexity.yearsExperience,
    complexityScore: complexity.complexityScore,
    complexityMultiplier: Math.round(complexity.payMultiplier * 100),
    confidenceScore: Math.round(classification.confidenceScore * 100),
    expiresAt
  });
  
  console.log(`[JobBoard] Created VAGUE job posting ${jobPosting.id} (${htmlContent.length} chars) - NO claim language`);
  
  // CRITICAL: Create a reference entry for the FIRST patent to ensure idempotency
  // This ensures getJobPostingByPatentId will always find this patent's entry
  await storage.createJobPosting({
    jobNumber: `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    patentId: patentId, // Link this patent
    industryId: classification.industryId,
    title: `Reference: ${jobData.title}`,
    htmlContent: `<p>This is a reference entry linking patent ${patentId} to industry job ${jobPosting.id}</p>`,
    payMin,
    payMax,
    baseApplicantCount: 0, // Reference entry, no fake applicants
    estimatedHours: 40,
    yearsExperience: complexity.yearsExperience,
    complexityScore: complexity.complexityScore,
    complexityMultiplier: Math.round(complexity.payMultiplier * 100),
    confidenceScore: Math.round(classification.confidenceScore * 100),
    patentCount: 0, // Not a real job, just a tracking entry
    expiresAt,
    status: "closed" // Hidden status so it doesn't show in job listings
  });
  
  console.log(`[JobBoard] Created reference entry for patent ${patentId} to ensure idempotency`);
  
  return jobPosting.id;
}

/**
 * Main automation function to process a patent for job board
 */
export async function processPatentForJobBoard(
  patentId: string,
  patent: SavedPatent,
  storage: IStorage
): Promise<{ success: boolean; jobId?: string; error?: string }> {
  try {
    console.log(`[JobBoard] Processing patent ${patentId} for job board - ONE JOB PER INDUSTRY system`);
    
    // IDEMPOTENCY CHECK: Has this patent already been processed?
    const existingJobForPatent = await storage.getJobPostingByPatentId(patentId);
    if (existingJobForPatent) {
      console.log(`[JobBoard] Patent ${patentId} already processed for job ${existingJobForPatent.id} - skipping to prevent double-counting`);
      return { success: true, jobId: existingJobForPatent.id };
    }
    
    // Get all industries for classification
    const industries = await storage.getIndustries();
    if (industries.length === 0) {
      throw new Error("No industries found in database");
    }
    
    // Classify patent to best matching industry
    const classification = classifyPatent(
      {
        industry: patent.request.industry,
        subdomain: patent.request.subdomain,
        problem: patent.request.problem,
        ideas: patent.ideas.map(idea => ({
          title: idea.title,
          solution: idea.solution,
          marketOpportunity: idea.marketOpportunity
        }))
      },
      industries
    );
    
    // Check if this industry already has an OPEN job posting
    const existingJobs = await storage.listJobPostings({ 
      industryId: classification.industryId,
      status: "open"
    });
    
    if (existingJobs.length > 0) {
      // Industry already has a job - update the patent count
      const existingJob = existingJobs[0];
      const newPatentCount = (existingJob.patentCount || 0) + 1;
      
      await storage.updateJobPosting(existingJob.id, {
        patentCount: newPatentCount,
        updatedAt: new Date()
      });
      
      console.log(`[JobBoard] Updated existing industry job ${existingJob.id} for ${classification.industry.name} - now ${newPatentCount} patents`);
      
      // CRITICAL: Link this patent to the industry job for idempotency
      // We'll create a secondary job posting entry with this patent linked to track it's been processed
      await storage.createJobPosting({
        jobNumber: `REF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        patentId: patentId, // Link this patent
        industryId: classification.industryId,
        title: `Reference: ${existingJob.title}`,
        htmlContent: `<p>This is a reference entry linking patent ${patentId} to industry job ${existingJob.id}</p>`,
        payMin: existingJob.payMin,
        payMax: existingJob.payMax,
        estimatedHours: existingJob.estimatedHours || 40,
        yearsExperience: existingJob.yearsExperience,
        complexityScore: existingJob.complexityScore,
        complexityMultiplier: existingJob.complexityMultiplier,
        confidenceScore: existingJob.confidenceScore,
        patentCount: 0, // Not a real job, just a tracking entry
        expiresAt: existingJob.expiresAt,
        status: "closed" // Hidden status so it doesn't show in job listings
      });
      
      return { success: true, jobId: existingJob.id };
    }
    
    // No job exists for this industry - create a new one
    console.log(`[JobBoard] Creating new industry job for ${classification.industry.name}`);
    const jobId = await generateJobPosting(patentId, patent, storage);
    
    return { success: true, jobId };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[JobBoard] Error processing patent ${patentId}:`, errorMessage);
    return { success: false, error: errorMessage };
  }
}
