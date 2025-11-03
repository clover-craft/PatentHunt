import { db } from "./db";
import { industries } from "@shared/schema";
import { log } from "./vite";

const industriesData = [
  {
    name: "Artificial Intelligence & Machine Learning",
    slug: "ai-ml",
    description: "Neural networks, deep learning, LLMs, computer vision, and AI systems",
    basePayMin: 90,
    basePayMax: 130,
    keywords: ["neural networks", "deep learning", "LLM", "computer vision", "NLP", "machine learning", "AI", "artificial intelligence", "GPT", "transformers"]
  },
  {
    name: "Aerospace Engineering",
    slug: "aerospace",
    description: "Aerodynamics, propulsion systems, avionics, and spacecraft engineering",
    basePayMin: 100,
    basePayMax: 140,
    keywords: ["aerodynamics", "propulsion", "avionics", "spacecraft", "UAV", "aerospace", "aircraft", "rocket", "satellite", "flight control"]
  },
  {
    name: "Agricultural Technology",
    slug: "agricultural-tech",
    description: "Precision agriculture, crop monitoring, irrigation, and farm automation",
    basePayMin: 75,
    basePayMax: 110,
    keywords: ["precision agriculture", "crop monitoring", "irrigation", "farm automation", "agtech", "sustainable farming", "vertical farming", "agricultural sensors", "soil science", "crop science"]
  },
  {
    name: "Automotive & Transportation",
    slug: "automotive-transportation",
    description: "Autonomous vehicles, electric vehicles, ADAS, and battery systems",
    basePayMin: 85,
    basePayMax: 125,
    keywords: ["autonomous vehicles", "electric vehicles", "ADAS", "battery systems", "automotive", "EV", "vehicle dynamics", "powertrain", "automotive sensors", "mobility"]
  },
  {
    name: "Biotechnology & Pharmaceuticals",
    slug: "biotech-pharma",
    description: "Drug discovery, CRISPR, gene therapy, clinical trials, and FDA compliance",
    basePayMin: 95,
    basePayMax: 135,
    keywords: ["drug discovery", "CRISPR", "gene therapy", "clinical trials", "FDA", "biotechnology", "pharmaceuticals", "molecular biology", "bioprocessing", "synthetic biology"]
  },
  {
    name: "Chemical Engineering",
    slug: "chemical-engineering",
    description: "Process engineering, catalysis, polymer chemistry, and chemical synthesis",
    basePayMin: 80,
    basePayMax: 115,
    keywords: ["process engineering", "catalysis", "polymer chemistry", "synthesis", "chemical engineering", "reaction engineering", "separation processes", "process control", "chemical reactor", "distillation"]
  },
  {
    name: "Computer Science & Software",
    slug: "computer-science-software",
    description: "Software architecture, algorithms, distributed systems, and cloud computing",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["software architecture", "algorithms", "distributed systems", "cloud", "software engineering", "data structures", "APIs", "microservices", "DevOps", "backend"]
  },
  {
    name: "Electrical Engineering",
    slug: "electrical-engineering",
    description: "Circuit design, power electronics, signal processing, and embedded systems",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["circuit design", "power electronics", "signal processing", "embedded systems", "electrical engineering", "PCB design", "microcontrollers", "FPGA", "analog circuits", "digital circuits"]
  },
  {
    name: "Environmental Technology",
    slug: "environmental-tech",
    description: "Waste management, water treatment, carbon capture, and sustainability",
    basePayMin: 75,
    basePayMax: 110,
    keywords: ["waste management", "water treatment", "carbon capture", "sustainability", "environmental technology", "pollution control", "recycling", "environmental monitoring", "green technology", "remediation"]
  },
  {
    name: "Financial Technology",
    slug: "fintech",
    description: "Blockchain, cryptocurrency, payment processing, and fraud detection",
    basePayMin: 90,
    basePayMax: 130,
    keywords: ["blockchain", "cryptocurrency", "payment processing", "fraud detection", "fintech", "digital banking", "financial services", "trading systems", "risk management", "DeFi"]
  },
  {
    name: "Food Science & Technology",
    slug: "food-science-tech",
    description: "Food processing, food safety, preservation, and packaging technology",
    basePayMin: 70,
    basePayMax: 105,
    keywords: ["food processing", "food safety", "preservation", "packaging", "food science", "food technology", "quality control", "food chemistry", "shelf life", "food manufacturing"]
  },
  {
    name: "Healthcare & Medical Devices",
    slug: "healthcare-medical-devices",
    description: "Medical devices, diagnostics, FDA 510k, and biomedical engineering",
    basePayMin: 95,
    basePayMax: 140,
    keywords: ["medical devices", "diagnostics", "FDA 510k", "biomedical engineering", "healthcare IT", "medical imaging", "patient monitoring", "surgical instruments", "telemedicine", "clinical trials"]
  },
  {
    name: "Industrial Manufacturing",
    slug: "industrial-manufacturing",
    description: "Automation, CNC machining, 3D printing, and lean manufacturing",
    basePayMin: 75,
    basePayMax: 110,
    keywords: ["automation", "CNC machining", "3D printing", "lean manufacturing", "industrial automation", "quality control", "additive manufacturing", "process control", "Six Sigma", "manufacturing"]
  },
  {
    name: "Materials Science",
    slug: "materials-science",
    description: "Nanomaterials, composites, polymers, and coating technology",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["nanomaterials", "composites", "polymers", "coating technology", "materials science", "ceramics", "metallurgy", "material characterization", "smart materials", "biomaterials"]
  },
  {
    name: "Mechanical Engineering",
    slug: "mechanical-engineering",
    description: "Mechanical design, CAD, FEA, thermodynamics, and robotics",
    basePayMin: 80,
    basePayMax: 115,
    keywords: ["mechanical design", "CAD", "FEA", "thermodynamics", "robotics", "mechanical engineering", "HVAC", "fluid dynamics", "machine design", "manufacturing"]
  },
  {
    name: "Nanotechnology",
    slug: "nanotechnology",
    description: "Nanoparticles, nanofabrication, quantum dots, and graphene technology",
    basePayMin: 90,
    basePayMax: 130,
    keywords: ["nanoparticles", "nanofabrication", "quantum dots", "graphene", "nanotechnology", "nanomaterials", "nanoelectronics", "nanomedicine", "scanning probe microscopy", "self-assembly"]
  },
  {
    name: "Renewable Energy",
    slug: "renewable-energy",
    description: "Solar power, wind energy, batteries, and energy storage systems",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["solar power", "wind energy", "batteries", "energy storage", "renewable energy", "photovoltaics", "hydrogen fuel", "clean energy", "grid integration", "energy efficiency"]
  },
  {
    name: "Robotics & Automation",
    slug: "robotics-automation",
    description: "Robot kinematics, motion planning, ROS, SLAM, and manipulation systems",
    basePayMin: 90,
    basePayMax: 125,
    keywords: ["robot kinematics", "motion planning", "ROS", "SLAM", "manipulation", "robotics", "autonomous systems", "computer vision", "control systems", "collaborative robots"]
  },
  {
    name: "Sports Technology",
    slug: "sports-tech",
    description: "Wearable sensors, biomechanics, athletic performance, and motion capture",
    basePayMin: 70,
    basePayMax: 105,
    keywords: ["wearable sensors", "biomechanics", "athletic performance", "motion capture", "sports technology", "fitness tracking", "performance analysis", "sports analytics", "injury prevention", "training technology"]
  },
  {
    name: "Telecommunications",
    slug: "telecommunications",
    description: "5G technology, network architecture, wireless protocols, and fiber optics",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["5G", "network architecture", "wireless protocols", "fiber optics", "telecommunications", "mobile networks", "antenna design", "signal processing", "network infrastructure", "communication systems"]
  }
];

/**
 * Seeds the industries table with predefined industry data
 * This function is idempotent - safe to run multiple times
 * @returns Promise<number> - Count of industries inserted
 */
export async function seedIndustries(): Promise<number> {
  try {
    log("Starting industries seed...");
    
    // Check if industries already exist
    const existingIndustries = await db.select().from(industries);
    
    if (existingIndustries.length > 0) {
      log(`Industries already seeded (${existingIndustries.length} industries exist), skipping seed`);
      return existingIndustries.length;
    }
    
    // Insert all industries
    await db.insert(industries).values(industriesData);
    log(`Successfully seeded ${industriesData.length} industries`);
    
    return industriesData.length;
  } catch (error) {
    console.error("Error seeding industries:", error);
    // Don't throw - allow app to continue, just log the error
    return 0;
  }
}
