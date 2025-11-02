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
    keywords: ["neural networks", "deep learning", "LLM", "computer vision", "machine learning", "AI", "artificial intelligence", "GPT", "transformers", "reinforcement learning"]
  },
  {
    name: "Aerospace Engineering",
    slug: "aerospace",
    description: "Aerodynamics, propulsion systems, avionics, and spacecraft engineering",
    basePayMin: 100,
    basePayMax: 140,
    keywords: ["aerodynamics", "propulsion", "avionics", "spacecraft", "aerospace", "aircraft", "rocket", "satellite", "flight control", "turbine"]
  },
  {
    name: "Agriculture & Food",
    slug: "agriculture-food",
    description: "Agricultural technology, food processing, sustainable farming, and food safety",
    basePayMin: 75,
    basePayMax: 110,
    keywords: ["agtech", "precision farming", "food processing", "sustainable agriculture", "crop science", "food safety", "vertical farming", "agricultural automation", "soil science", "food technology"]
  },
  {
    name: "Automotive & Transportation",
    slug: "automotive-transportation",
    description: "Vehicle engineering, autonomous systems, electric vehicles, and transportation infrastructure",
    basePayMin: 85,
    basePayMax: 125,
    keywords: ["automotive", "electric vehicles", "autonomous driving", "transportation", "EV", "ADAS", "vehicle dynamics", "powertrain", "automotive sensors", "mobility"]
  },
  {
    name: "Biotechnology & Life Sciences",
    slug: "biotech-life-sciences",
    description: "Genetic engineering, molecular biology, bioprocessing, and therapeutic development",
    basePayMin: 95,
    basePayMax: 135,
    keywords: ["biotechnology", "genetic engineering", "CRISPR", "molecular biology", "bioprocessing", "cell therapy", "gene therapy", "synthetic biology", "bioinformatics", "protein engineering"]
  },
  {
    name: "Clean Energy & Sustainability",
    slug: "clean-energy",
    description: "Renewable energy, energy storage, carbon capture, and environmental technology",
    basePayMin: 80,
    basePayMax: 120,
    keywords: ["renewable energy", "solar", "wind energy", "energy storage", "batteries", "carbon capture", "sustainability", "green technology", "hydrogen fuel", "clean tech"]
  },
  {
    name: "Consumer Electronics",
    slug: "consumer-electronics",
    description: "Smart devices, wearables, displays, and consumer hardware innovation",
    basePayMin: 80,
    basePayMax: 115,
    keywords: ["consumer electronics", "wearables", "smart devices", "displays", "audio technology", "haptics", "sensors", "user interfaces", "product design", "mobile devices"]
  },
  {
    name: "Cybersecurity",
    slug: "cybersecurity",
    description: "Network security, encryption, threat detection, and data protection systems",
    basePayMin: 95,
    basePayMax: 140,
    keywords: ["cybersecurity", "encryption", "network security", "threat detection", "data protection", "zero trust", "authentication", "malware", "penetration testing", "security protocols"]
  },
  {
    name: "E-commerce & Retail",
    slug: "ecommerce-retail",
    description: "Online commerce platforms, payment systems, supply chain, and retail technology",
    basePayMin: 70,
    basePayMax: 105,
    keywords: ["ecommerce", "retail technology", "payment systems", "supply chain", "logistics", "inventory management", "point of sale", "shopping cart", "fulfillment", "marketplace"]
  },
  {
    name: "Education Technology",
    slug: "edtech",
    description: "Learning platforms, educational software, adaptive learning, and assessment tools",
    basePayMin: 70,
    basePayMax: 100,
    keywords: ["edtech", "learning management", "adaptive learning", "educational software", "online education", "assessment", "student engagement", "curriculum", "learning analytics", "gamification"]
  },
  {
    name: "Financial Technology (FinTech)",
    slug: "fintech",
    description: "Digital banking, payment processing, blockchain, and financial software",
    basePayMin: 90,
    basePayMax: 135,
    keywords: ["fintech", "blockchain", "cryptocurrency", "digital payments", "banking", "financial services", "trading systems", "risk management", "regulatory compliance", "DeFi"]
  },
  {
    name: "Healthcare & Medical Devices",
    slug: "healthcare-medical-devices",
    description: "Medical equipment, diagnostic tools, patient monitoring, and healthcare IT",
    basePayMin: 95,
    basePayMax: 140,
    keywords: ["medical devices", "diagnostics", "patient monitoring", "healthcare IT", "medical imaging", "surgical instruments", "telemedicine", "health informatics", "clinical trials", "FDA compliance"]
  },
  {
    name: "Internet of Things (IoT)",
    slug: "iot",
    description: "Connected devices, sensor networks, edge computing, and IoT platforms",
    basePayMin: 85,
    basePayMax: 120,
    keywords: ["IoT", "connected devices", "sensor networks", "edge computing", "smart home", "industrial IoT", "M2M", "wireless protocols", "IoT platforms", "device management"]
  },
  {
    name: "Manufacturing & Industrial",
    slug: "manufacturing-industrial",
    description: "Process automation, quality control, additive manufacturing, and industrial systems",
    basePayMin: 80,
    basePayMax: 115,
    keywords: ["manufacturing", "industrial automation", "quality control", "3D printing", "additive manufacturing", "process control", "industrial robotics", "lean manufacturing", "Six Sigma", "supply chain"]
  },
  {
    name: "Materials Science",
    slug: "materials-science",
    description: "Advanced materials, nanomaterials, composites, and material characterization",
    basePayMin: 85,
    basePayMax: 125,
    keywords: ["materials science", "nanomaterials", "composites", "polymers", "ceramics", "metallurgy", "material characterization", "smart materials", "biomaterials", "semiconductor materials"]
  },
  {
    name: "Pharmaceuticals",
    slug: "pharmaceuticals",
    description: "Drug discovery, formulation, clinical development, and pharmaceutical manufacturing",
    basePayMin: 95,
    basePayMax: 140,
    keywords: ["pharmaceuticals", "drug discovery", "drug formulation", "clinical trials", "pharmacology", "medicinal chemistry", "pharmaceutical manufacturing", "regulatory affairs", "biologics", "small molecules"]
  },
  {
    name: "Quantum Computing",
    slug: "quantum-computing",
    description: "Quantum algorithms, quantum hardware, quantum cryptography, and quantum applications",
    basePayMin: 110,
    basePayMax: 150,
    keywords: ["quantum computing", "quantum algorithms", "quantum hardware", "quantum cryptography", "qubits", "quantum entanglement", "quantum simulation", "quantum error correction", "quantum annealing", "quantum supremacy"]
  },
  {
    name: "Robotics & Automation",
    slug: "robotics-automation",
    description: "Autonomous robots, industrial automation, manipulation systems, and robotic vision",
    basePayMin: 90,
    basePayMax: 130,
    keywords: ["robotics", "automation", "autonomous systems", "robot manipulation", "computer vision", "motion planning", "control systems", "collaborative robots", "industrial robotics", "ROS"]
  },
  {
    name: "Software & Cloud Computing",
    slug: "software-cloud",
    description: "Cloud infrastructure, distributed systems, software architecture, and SaaS platforms",
    basePayMin: 85,
    basePayMax: 125,
    keywords: ["software engineering", "cloud computing", "distributed systems", "microservices", "SaaS", "APIs", "DevOps", "containerization", "serverless", "cloud infrastructure"]
  },
  {
    name: "Telecommunications",
    slug: "telecommunications",
    description: "Wireless networks, 5G/6G technology, network infrastructure, and communication protocols",
    basePayMin: 90,
    basePayMax: 130,
    keywords: ["telecommunications", "5G", "6G", "wireless networks", "network infrastructure", "fiber optics", "mobile networks", "network protocols", "antenna design", "signal processing"]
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
