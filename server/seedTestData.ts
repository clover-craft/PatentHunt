// Script to seed test data for Expert Job Board
// Run with: tsx server/seedTestData.ts

import { storage } from "./storage";
import { processPatentForJobBoard } from "./jobBoardAutomation";
import type { SavedPatent, PatentIdea } from "@shared/schema";

const SAMPLE_PATENTS_DATA = [
  {
    industry: "Artificial Intelligence",
    subdomain: "Natural Language Processing",
    problem: "Current language models struggle with context retention in long conversations and lack the ability to learn from user interactions in real-time without full retraining.",
    numIdeas: 3,
    ideas: [
      {
        id: "ai-001",
        title: "Adaptive Context-Aware Conversational AI with Dynamic Memory Integration",
        problem: "Traditional language models fail to maintain coherent context across extended dialogues and cannot adapt to user preferences without costly retraining cycles.",
        solution: "A novel architecture combining hierarchical memory networks with attention-based context compression, enabling real-time learning and personalization while maintaining computational efficiency.",
        marketOpportunity: "Enterprise conversational AI market projected at $18.4B by 2026, with growing demand for personalized customer service solutions.",
        claims: {
          method: "A method for maintaining conversational context using hierarchical memory structures with weighted attention mechanisms for dynamic context retrieval and compression.",
          device: "A conversational AI system comprising a context encoder, hierarchical memory module, adaptive attention network, and real-time learning optimizer for processing extended dialogues.",
          system: "An integrated system for deploying context-aware conversational agents across multiple channels with centralized memory management and distributed inference capabilities."
        },
        scores: {
          novelty: 8.5,
          defensibility: 7.8,
          marketValue: "$15M"
        },
        priorArtGaps: [
          "No existing systems combine hierarchical memory with real-time learning capabilities",
          "Novel approach to context compression using weighted attention mechanisms",
          "Unique method for cross-session context preservation without full model retraining"
        ],
        risks: [
          "Potential overlap with transformer architecture patents",
          "Memory efficiency claims may need empirical validation"
        ],
        nextSteps: [
          "Conduct comprehensive prior art search",
          "Develop prototype demonstrating real-time learning capabilities",
          "Prepare provisional patent application within 60 days"
        ],
        mvpCost: "$150,000 - $250,000",
        mvpTimeframe: "4-6 months",
        provisionalPatentCost: "$3,000 - $5,000"
      }
    ]
  },
  {
    industry: "Biotechnology",
    subdomain: "Gene Therapy",
    problem: "Current CRISPR delivery methods suffer from off-target effects and limited cell-type specificity, reducing therapeutic efficacy and safety in gene editing applications.",
    numIdeas: 3,
    ideas: [
      {
        id: "bio-001",
        title: "Precision-Targeted CRISPR Delivery System Using Bioengineered Viral Vectors",
        problem: "Existing gene therapy delivery mechanisms lack precision targeting, leading to unintended genetic modifications in non-target cells and potential safety concerns.",
        solution: "A bioengineered viral vector system with dual-specificity targeting ligands and conditional activation mechanisms, ensuring CRISPR components activate only in designated cell types.",
        marketOpportunity: "Gene therapy market expected to reach $13.3B by 2028, with increasing demand for safer and more precise editing tools.",
        claims: {
          method: "A method for cell-type specific CRISPR delivery using engineered viral vectors with dual-receptor targeting and conditional activation based on intracellular biomarkers.",
          device: "A bioengineered viral vector comprising surface-displayed targeting ligands, conditional promoter elements, and CRISPR components packaged for cell-specific genome editing.",
          system: "A gene therapy delivery system integrating bioengineered vectors, in vivo targeting verification, and real-time monitoring of editing efficiency and specificity."
        },
        scores: {
          novelty: 9.2,
          defensibility: 8.5,
          marketValue: "$25M"
        },
        priorArtGaps: [
          "Novel dual-specificity targeting mechanism not present in current AAV or lentiviral systems",
          "Unique conditional activation strategy using multiple intracellular biomarkers",
          "First system to combine receptor targeting with intracellular environment sensing"
        ],
        risks: [
          "Regulatory pathway for novel viral vectors requires extensive validation",
          "Manufacturing scalability may be challenging"
        ],
        nextSteps: [
          "File provisional patent immediately to secure priority date",
          "Conduct in vitro validation studies",
          "Engage with gene therapy CROs for development partnership"
        ],
        mvpCost: "$500,000 - $750,000",
        mvpTimeframe: "12-18 months",
        provisionalPatentCost: "$5,000 - $8,000"
      }
    ]
  },
  {
    industry: "Aerospace",
    subdomain: "Propulsion Systems",
    problem: "Electric propulsion systems for small satellites face energy density limitations and lack the thrust-to-weight ratios needed for efficient orbital maneuvering and constellation deployment.",
    numIdeas: 3,
    ideas: [
      {
        id: "aero-001",
        title: "Hybrid Ion-Plasma Thruster with Magnetic Field Optimization for Small Satellites",
        problem: "Current electric propulsion options for CubeSats and small satellites compromise between efficiency and thrust, limiting mission capabilities and orbital flexibility.",
        solution: "A hybrid thruster design combining ion acceleration with pulsed plasma discharge, enhanced by adaptive magnetic field shaping to optimize both specific impulse and thrust output.",
        marketOpportunity: "Small satellite propulsion market growing at 18% CAGR, projected to reach $2.8B by 2027 with increasing constellation deployments.",
        claims: {
          method: "A method for generating thrust in space using synchronized ion acceleration and plasma pulse generation with dynamically optimized magnetic field geometry for maximum efficiency.",
          device: "An electric propulsion thruster comprising an ion acceleration stage, pulsed plasma discharge chamber, adaptive magnetic field coils, and integrated power management system for small satellite applications.",
          system: "A satellite propulsion system integrating hybrid ion-plasma thrusters, attitude control sensors, and autonomous orbit maneuvering software for constellation deployment and maintenance."
        },
        scores: {
          novelty: 8.8,
          defensibility: 8.2,
          marketValue: "$12M"
        },
        priorArtGaps: [
          "No existing thrusters combine ion and plasma modes with dynamic magnetic optimization",
          "Novel approach to power management between acceleration modes",
          "First system designed specifically for CubeSat form factor with dual-mode operation"
        ],
        risks: [
          "Competitive landscape includes established aerospace companies",
          "Radiation hardening requirements may increase complexity"
        ],
        nextSteps: [
          "Develop detailed technical specifications and CAD models",
          "Initiate conversations with satellite manufacturers",
          "File provisional patent within 30 days to establish priority"
        ],
        mvpCost: "$350,000 - $500,000",
        mvpTimeframe: "8-12 months",
        provisionalPatentCost: "$4,000 - $6,000"
      }
    ]
  }
];

const SAMPLE_EXPERTS = [
  {
    fullName: "Dr. Sarah Chen",
    email: "sarah.chen@example.com",
    phone: "+1-650-555-0101",
    linkedinUrl: "https://linkedin.com/in/sarahchen",
    location: "San Francisco, CA",
    highestDegree: "Ph.D. in Computer Science (Stanford)",
    yearsExperience: 8,
    currentPosition: "Senior Research Scientist at OpenAI",
    specializations: "Natural Language Processing, Machine Learning, Neural Networks",
    patentExperience: "Co-inventor on 5 patents related to NLP and conversational AI. Experience with USPTO prosecution process and prior art analysis.",
    whyInterested: "Passionate about advancing conversational AI technology and have direct experience with the challenges of context retention in language models."
  },
  {
    fullName: "James Rodriguez",
    email: "james.rodriguez@example.com",
    phone: "+1-408-555-0202",
    linkedinUrl: "https://linkedin.com/in/jamesrodriguez",
    location: "San Jose, CA",
    highestDegree: "M.S. in Artificial Intelligence (MIT)",
    yearsExperience: 6,
    currentPosition: "ML Engineer at Google Research",
    specializations: "Deep Learning, Attention Mechanisms, Model Optimization",
    patentExperience: "Contributed to 3 patent applications at Google. Familiar with patent landscape in AI/ML domain.",
    whyInterested: "Interested in contributing technical expertise to evaluate novel approaches in conversational AI architectures."
  },
  {
    fullName: "Dr. Emily Watson",
    email: "emily.watson@example.com",
    phone: "+1-617-555-0303",
    linkedinUrl: "https://linkedin.com/in/emilywatson",
    location: "Boston, MA",
    highestDegree: "Ph.D. in Molecular Biology (Harvard)",
    yearsExperience: 12,
    currentPosition: "Director of Gene Therapy at Moderna",
    specializations: "CRISPR Technology, Viral Vectors, Gene Delivery Systems",
    patentExperience: "Inventor on 15+ patents in gene therapy and delivery systems. USPTO registered patent agent. Extensive experience with FDA regulatory pathways.",
    whyInterested: "Excited to review innovative approaches to CRISPR delivery and provide strategic guidance on patentability and commercialization."
  },
  {
    fullName: "Dr. Michael Kim",
    email: "michael.kim@example.com",
    phone: "+1-858-555-0404",
    location: "San Diego, CA",
    highestDegree: "Ph.D. in Bioengineering (UCSD)",
    yearsExperience: 9,
    currentPosition: "Principal Scientist at Illumina",
    specializations: "Synthetic Biology, Protein Engineering, Biomarker Discovery",
    patentExperience: "Co-inventor on 8 patents covering diagnostic and therapeutic technologies. Experience with freedom-to-operate analysis.",
    whyInterested: "Strong interest in evaluating novel gene therapy approaches and contributing to IP strategy development."
  },
  {
    fullName: "Rachel Thompson",
    email: "rachel.thompson@example.com",
    phone: "+1-303-555-0505",
    linkedinUrl: "https://linkedin.com/in/rachelthompson",
    location: "Boulder, CO",
    highestDegree: "M.S. in Aerospace Engineering (Georgia Tech)",
    yearsExperience: 7,
    currentPosition: "Propulsion Systems Engineer at SpaceX",
    specializations: "Electric Propulsion, Plasma Physics, Spacecraft Design",
    patentExperience: "Contributed to 6 patents in propulsion systems. Familiar with aerospace patent landscape and competitive analysis.",
    whyInterested: "Eager to evaluate innovative propulsion concepts and provide insights on technical feasibility and market potential."
  },
  {
    fullName: "Dr. David Park",
    email: "david.park@example.com",
    phone: "+1-310-555-0606",
    location: "Los Angeles, CA",
    highestDegree: "Ph.D. in Aerospace Engineering (Caltech)",
    yearsExperience: 11,
    currentPosition: "Chief Technology Officer at Rocket Lab",
    specializations: "Satellite Systems, Ion Propulsion, Mission Design",
    patentExperience: "Inventor on 12 patents related to small satellite technology and propulsion systems. USPTO patent agent certification.",
    whyInterested: "Passionate about advancing small satellite capabilities and interested in reviewing novel propulsion architectures."
  },
  {
    fullName: "Dr. Lisa Anderson",
    email: "lisa.anderson@example.com",
    phone: "+1-650-555-0707",
    linkedinUrl: "https://linkedin.com/in/lisaanderson",
    location: "Palo Alto, CA",
    highestDegree: "Ph.D. in Electrical Engineering (Berkeley)",
    yearsExperience: 10,
    currentPosition: "Senior Patent Attorney at Wilson Sonsini",
    specializations: "AI/ML Patent Law, Technology Transfer, IP Strategy",
    patentExperience: "Prosecuted 200+ patent applications in AI/ML domain. Registered patent attorney with deep technical expertise.",
    whyInterested: "Interested in providing legal and technical analysis on patentability and claim strategy for AI innovations."
  },
  {
    fullName: "Thomas Lee",
    email: "thomas.lee@example.com",
    phone: "+1-512-555-0808",
    location: "Austin, TX",
    highestDegree: "M.S. in Computer Science (UT Austin)",
    yearsExperience: 5,
    currentPosition: "Research Engineer at Meta AI",
    specializations: "Conversational AI, Reinforcement Learning, Human-Computer Interaction",
    patentExperience: "Co-inventor on 2 patents at Meta. Participated in multiple patent review processes.",
    whyInterested: "Keen to contribute technical insights on conversational AI architectures and user interaction models."
  },
  {
    fullName: "Dr. Jennifer Martinez",
    email: "jennifer.martinez@example.com",
    phone: "+1-919-555-0909",
    linkedinUrl: "https://linkedin.com/in/jennifermartinez",
    location: "Durham, NC",
    highestDegree: "Ph.D. in Genetics (Duke)",
    yearsExperience: 14,
    currentPosition: "VP of Research at Editas Medicine",
    specializations: "CRISPR Therapeutics, Clinical Development, Regulatory Affairs",
    patentExperience: "Inventor on 20+ patents in gene editing and cell therapy. Extensive experience with IND submissions and patent strategy.",
    whyInterested: "Excited to evaluate cutting-edge CRISPR delivery technologies and provide guidance on clinical and commercial viability."
  },
  {
    fullName: "Dr. Robert Chen",
    email: "robert.chen@example.com",
    phone: "+1-626-555-1010",
    location: "Pasadena, CA",
    highestDegree: "Ph.D. in Aerospace Engineering (Purdue)",
    yearsExperience: 13,
    currentPosition: "Principal Engineer at NASA JPL",
    specializations: "Deep Space Propulsion, Plasma Dynamics, Mission Architecture",
    patentExperience: "Inventor on 9 NASA patents in propulsion systems. Experience with technology transfer and commercialization.",
    whyInterested: "Interested in reviewing innovative propulsion concepts and providing insights on technical feasibility for space applications."
  },
  {
    fullName: "Amanda White",
    email: "amanda.white@example.com",
    phone: "+1-206-555-1111",
    linkedinUrl: "https://linkedin.com/in/amandawhite",
    location: "Seattle, WA",
    highestDegree: "M.S. in Mechanical Engineering (Stanford)",
    yearsExperience: 6,
    currentPosition: "Systems Engineer at Blue Origin",
    specializations: "Spacecraft Propulsion, Thermal Management, Systems Integration",
    patentExperience: "Contributed to 4 patents in spacecraft systems. Familiar with aerospace IP landscape.",
    whyInterested: "Passionate about small satellite technology and eager to evaluate novel propulsion solutions."
  },
  {
    fullName: "Dr. Kevin Nguyen",
    email: "kevin.nguyen@example.com",
    phone: "+1-415-555-1212",
    location: "San Francisco, CA",
    highestDegree: "Ph.D. in Bioinformatics (UCSF)",
    yearsExperience: 8,
    currentPosition: "Computational Biologist at Genentech",
    specializations: "Gene Therapy Design, Bioinformatics, Target Identification",
    patentExperience: "Co-inventor on 7 patents in computational biology and gene therapy. Experience with patent landscape analysis.",
    whyInterested: "Interested in contributing computational expertise to evaluate gene therapy innovations and prior art landscape."
  }
];

export async function seedTestData() {
  console.log("=== Starting Test Data Seed for Expert Job Board ===\n");
  
  const userId = "default-user";
  const createdJobs: string[] = [];
  const createdApplications: { id: string; jobId: string; expert: typeof SAMPLE_EXPERTS[0] }[] = [];
  
  try {
    // Step 1: Create 3 sample patents
    console.log("Step 1: Creating sample patents...");
    
    for (let i = 0; i < SAMPLE_PATENTS_DATA.length; i++) {
      const patentData = SAMPLE_PATENTS_DATA[i];
      
      // Expand ideas to have 3 variations each (minimal, to save tokens)
      const ideas: PatentIdea[] = [];
      for (let j = 0; j < 3; j++) {
        const baseIdea = patentData.ideas[0];
        ideas.push({
          ...baseIdea,
          id: `${baseIdea.id}-${j + 1}`,
          title: j === 0 ? baseIdea.title : `${baseIdea.title} - Variant ${j + 1}`
        });
      }
      
      const savedPatent: SavedPatent = {
        id: `seed-patent-${i + 1}`,
        userId: userId,
        generatedAt: new Date().toISOString(),
        request: {
          industry: patentData.industry,
          subdomain: patentData.subdomain,
          problem: patentData.problem,
          numIdeas: 3
        },
        ideas
      };
      
      // Save patent
      await storage.savePatent(savedPatent, userId);
      console.log(`  ✓ Created patent: ${savedPatent.request.industry} (${savedPatent.id})`);
      
      // Step 2: Generate job posting for this patent
      console.log(`  → Generating job posting for patent ${savedPatent.id}...`);
      const result = await processPatentForJobBoard(savedPatent.id, savedPatent, storage);
      
      if (result.success && result.jobId) {
        createdJobs.push(result.jobId);
        console.log(`  ✓ Created job posting: ${result.jobId}`);
      } else {
        console.log(`  ✗ Failed to create job posting: ${result.error}`);
      }
    }
    
    console.log(`\nStep 2: Created ${createdJobs.length} job postings\n`);
    
    // Step 3: Create expert applications
    console.log("Step 3: Creating expert applications...");
    
    // Distribute experts across jobs (4 applications per job = 12 total)
    const applicationsPerJob = 4;
    
    for (let i = 0; i < createdJobs.length; i++) {
      const jobId = createdJobs[i];
      const job = await storage.getJobPostingById(jobId);
      
      if (!job) {
        console.log(`  ✗ Job ${jobId} not found, skipping applications`);
        continue;
      }
      
      console.log(`  Creating applications for job ${job.jobNumber}...`);
      
      // Get 4 experts for this job
      const expertsForJob = SAMPLE_EXPERTS.slice(i * applicationsPerJob, (i + 1) * applicationsPerJob);
      
      for (const expert of expertsForJob) {
        const application = await storage.createExpertApplication({
          jobPostingId: jobId,
          fullName: expert.fullName,
          email: expert.email,
          phone: expert.phone,
          linkedinUrl: expert.linkedinUrl,
          location: expert.location,
          highestDegree: expert.highestDegree,
          yearsExperience: expert.yearsExperience,
          currentPosition: expert.currentPosition,
          specializations: expert.specializations,
          patentExperience: expert.patentExperience,
          whyInterested: expert.whyInterested,
          status: "submitted"
        });
        
        await storage.incrementApplicantCount(jobId);
        
        createdApplications.push({ id: application.id, jobId, expert });
        console.log(`    ✓ Application from ${expert.fullName}`);
      }
    }
    
    console.log(`\n  Total applications created: ${createdApplications.length}\n`);
    
    // Step 4: Update some applications to different statuses
    console.log("Step 4: Updating application statuses...");
    
    // First job: 1 accepted, 1 reviewing, 2 submitted
    if (createdApplications.length >= 4) {
      await storage.updateExpertApplicationStatus(
        createdApplications[0].id,
        "accepted",
        "Excellent qualifications and strong background in the field."
      );
      console.log(`  ✓ Set ${createdApplications[0].expert.fullName} to ACCEPTED`);
      
      await storage.updateExpertApplicationStatus(
        createdApplications[1].id,
        "reviewing",
        "Under review by technical team."
      );
      console.log(`  ✓ Set ${createdApplications[1].expert.fullName} to REVIEWING`);
    }
    
    // Second job: 2 reviewing, 1 rejected, 1 submitted
    if (createdApplications.length >= 8) {
      await storage.updateExpertApplicationStatus(
        createdApplications[4].id,
        "reviewing",
        "Initial review in progress."
      );
      console.log(`  ✓ Set ${createdApplications[4].expert.fullName} to REVIEWING`);
      
      await storage.updateExpertApplicationStatus(
        createdApplications[5].id,
        "reviewing",
        "Scheduled for technical interview."
      );
      console.log(`  ✓ Set ${createdApplications[5].expert.fullName} to REVIEWING`);
      
      await storage.updateExpertApplicationStatus(
        createdApplications[6].id,
        "rejected",
        "Insufficient experience in the specific technology area."
      );
      console.log(`  ✓ Set ${createdApplications[6].expert.fullName} to REJECTED`);
    }
    
    // Third job: 1 accepted, 3 submitted
    if (createdApplications.length >= 12) {
      await storage.updateExpertApplicationStatus(
        createdApplications[8].id,
        "accepted",
        "Perfect match for this project. Outstanding credentials."
      );
      console.log(`  ✓ Set ${createdApplications[8].expert.fullName} to ACCEPTED`);
    }
    
    console.log("\n=== Test Data Seeding Complete! ===\n");
    console.log("Summary:");
    console.log(`  • Patents created: 3`);
    console.log(`  • Job postings created: ${createdJobs.length}`);
    console.log(`  • Expert applications created: ${createdApplications.length}`);
    console.log(`  • Statuses: 2 accepted, 3 reviewing, 1 rejected, ${createdApplications.length - 6} submitted`);
    console.log("\nYou can now test the Expert Job Board features with realistic data!");
    
  } catch (error) {
    console.error("\n✗ Error during seeding:", error);
    throw error;
  }
}

// If run directly, execute seeding
if (import.meta.url === `file://${process.argv[1]}`) {
  seedTestData()
    .then(() => {
      console.log("\n✓ Seeding script completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("\n✗ Seeding script failed:", error);
      process.exit(1);
    });
}
