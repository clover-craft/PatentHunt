/**
 * IPC/CPC Classification Mapping
 *
 * Auto-suggest International Patent Classification (IPC) and
 * Cooperative Patent Classification (CPC) codes based on patent content.
 */

export interface ClassificationSuggestion {
  ipc: string[];
  cpc: string[];
  confidence: number;
  primaryClass: string;
  secondaryClasses: string[];
}

/**
 * IPC/CPC mappings for common technology areas
 */
export const IPC_MAPPINGS: Record<string, string[]> = {
  // Artificial Intelligence & Machine Learning
  'artificial intelligence': ['G06N', 'G06F18'],
  'machine learning': ['G06N3', 'G06N20'],
  'neural network': ['G06N3/02', 'G06N3/04', 'G06N3/08'],
  'deep learning': ['G06N3/04', 'G06N3/08'],
  'natural language processing': ['G06F40', 'G10L15'],
  'nlp': ['G06F40', 'G10L15'],
  'computer vision': ['G06V', 'G06T7'],
  'image recognition': ['G06V10', 'G06V20'],
  'object detection': ['G06V10/25', 'G06V20/10'],
  'speech recognition': ['G10L15', 'G10L17'],
  'recommendation system': ['G06F16/95', 'G06Q30/06'],
  'reinforcement learning': ['G06N3/08', 'G06N20/00'],
  'generative ai': ['G06N3/04', 'G06N3/08'],
  'transformer model': ['G06N3/04', 'G06F40'],

  // Blockchain & Cryptocurrency
  'blockchain': ['G06Q20/38', 'H04L9/32'],
  'cryptocurrency': ['G06Q20/06', 'G06Q20/36'],
  'smart contract': ['G06Q20/38', 'G06F21/64'],
  'distributed ledger': ['G06F16/27', 'H04L9/32'],
  'nft': ['G06Q20/38', 'G06F21/10'],
  'defi': ['G06Q20/38', 'G06Q40/00'],

  // Autonomous Vehicles & Transportation
  'autonomous vehicle': ['B60W60', 'G05D1/02'],
  'self-driving car': ['B60W60', 'G05D1/02'],
  'lidar': ['G01S17', 'G01S7/48'],
  'vehicle navigation': ['G01C21', 'G08G1'],
  'collision avoidance': ['B60W30/08', 'G08G1/16'],
  'electric vehicle': ['B60L', 'H02J7'],
  'battery management': ['H02J7', 'H01M10/42'],
  'drone': ['B64C39', 'G05D1/10'],
  'uav': ['B64C39', 'B64U'],

  // Healthcare & Medical Devices
  'medical device': ['A61B', 'A61M', 'A61F'],
  'surgical robot': ['A61B34/30', 'B25J9'],
  'diagnostic imaging': ['A61B5', 'A61B6', 'A61B8'],
  'mri': ['A61B5/055', 'G01R33/48'],
  'ct scan': ['A61B6/03', 'G01N23'],
  'ultrasound': ['A61B8', 'G01N29'],
  'wearable sensor': ['A61B5/00', 'G01N33'],
  'drug delivery': ['A61M5', 'A61K9'],
  'implant': ['A61F2', 'A61L27'],
  'prosthetic': ['A61F2/50', 'A61F2/60'],
  'telemedicine': ['G16H80', 'A61B5/00'],
  'health monitoring': ['A61B5', 'G16H40'],

  // Biotechnology & Pharmaceuticals
  'biotechnology': ['C12N', 'C12Q'],
  'gene therapy': ['A61K48', 'C12N15'],
  'crispr': ['C12N15/10', 'C12N9/22'],
  'antibody': ['C07K16', 'A61K39'],
  'vaccine': ['A61K39', 'A61P31'],
  'pharmaceutical': ['A61K', 'A61P'],
  'drug discovery': ['G16B', 'G16C'],
  'bioinformatics': ['G16B', 'C12Q1/68'],
  'protein': ['C07K', 'C12N9'],
  'enzyme': ['C12N9', 'C12P'],

  // Semiconductor & Electronics
  'semiconductor': ['H01L', 'H10'],
  'integrated circuit': ['H01L27', 'H01L21'],
  'transistor': ['H01L29', 'H10N'],
  'memory': ['G11C', 'H01L27/108'],
  'processor': ['G06F15', 'G06F9'],
  'cpu': ['G06F15/76', 'G06F9/30'],
  'gpu': ['G06F15/80', 'G06T1'],
  'fpga': ['H03K19/177', 'G06F15/78'],
  'quantum computing': ['G06N10', 'H01L39'],
  'photonics': ['G02B6', 'H01S5'],
  'display': ['G09G', 'H10K59'],
  'led': ['H01L33', 'H10H20'],
  'sensor': ['G01', 'H01L27'],

  // Energy & Sustainability
  'solar energy': ['H02S', 'H01L31'],
  'photovoltaic': ['H02S40', 'H01L31/04'],
  'wind energy': ['F03D', 'H02K7'],
  'battery': ['H01M', 'H02J'],
  'lithium battery': ['H01M10/052', 'H01M4'],
  'fuel cell': ['H01M8', 'H01M4/86'],
  'energy storage': ['H01M', 'H02J3/28'],
  'smart grid': ['H02J3', 'G05B19'],
  'carbon capture': ['B01D53', 'C01B32'],
  'hydrogen': ['C01B3', 'H01M8'],

  // Telecommunications & Networks
  '5g': ['H04W', 'H04B7'],
  'wireless': ['H04W', 'H04B'],
  'antenna': ['H01Q', 'H04B7'],
  'mimo': ['H04B7/04', 'H04L25/02'],
  'network': ['H04L', 'H04W'],
  'iot': ['H04W4', 'G06F13'],
  'internet of things': ['H04W4', 'G16Y'],
  'edge computing': ['G06F9/50', 'H04L67/10'],
  'cloud computing': ['G06F9/50', 'H04L67'],
  'cybersecurity': ['G06F21', 'H04L9'],
  'encryption': ['H04L9', 'G06F21/60'],
  'authentication': ['G06F21/32', 'H04L9/32'],

  // Manufacturing & Industrial
  'manufacturing': ['B21', 'B23', 'B29'],
  '3d printing': ['B29C64', 'B33Y'],
  'additive manufacturing': ['B29C64', 'B33Y10'],
  'cnc': ['G05B19/18', 'B23Q15'],
  'robot': ['B25J', 'G05D'],
  'industrial automation': ['G05B19', 'B25J'],
  'quality control': ['G01N', 'G05B23'],
  'coating': ['C09D', 'B05D', 'C23C'],
  'welding': ['B23K', 'B23K9'],
  'injection molding': ['B29C45', 'B29C33'],

  // Financial Technology
  'fintech': ['G06Q20', 'G06Q40'],
  'payment': ['G06Q20', 'G07F'],
  'fraud detection': ['G06Q20/40', 'G06F21/55'],
  'trading': ['G06Q40/04', 'G06Q40/06'],
  'insurance': ['G06Q40/08', 'G06Q10'],
  'banking': ['G06Q40', 'G06Q20'],
  'credit score': ['G06Q40/02', 'G06F18'],

  // Food and Agriculture
  'agriculture': ['A01', 'A01G'],
  'precision agriculture': ['A01B79', 'G06Q50/02'],
  'crop monitoring': ['A01G7', 'G06V20/10'],
  'irrigation': ['A01G25', 'A01G27'],
  'food processing': ['A23', 'A21'],
  'packaging': ['B65D', 'B65B'],

  // Materials Science
  'materials': ['C22', 'C23', 'C08'],
  'composite': ['C08J5', 'B32B'],
  'polymer': ['C08F', 'C08G', 'C08L'],
  'nanoparticle': ['B82Y', 'C01B'],
  'nanomaterial': ['B82Y', 'B82B'],
  'graphene': ['C01B32/15', 'B82Y'],
  'ceramic': ['C04B', 'B28B'],
  'metal alloy': ['C22C', 'C22F'],

  // Oil & Gas
  'oil and gas': ['E21B', 'C10G'],
  'drilling': ['E21B', 'E21C'],
  'fracking': ['E21B43/26', 'C09K8'],
  'pipeline': ['F17D', 'B65G'],
  'refinery': ['C10G', 'C10C'],

  // Aerospace & Defense
  'aerospace': ['B64', 'F02K'],
  'satellite': ['B64G', 'H04B7/185'],
  'rocket': ['F02K9', 'B64G'],
  'radar': ['G01S13', 'G01S7'],
  'defense': ['F41', 'F42'],

  // Consumer Electronics
  'smartphone': ['H04M1', 'G06F1/16'],
  'tablet': ['G06F1/16', 'G06F3/041'],
  'laptop': ['G06F1/16', 'H05K5'],
  'gaming': ['A63F13', 'G06T15'],
  'vr': ['G06T19', 'G02B27/01'],
  'virtual reality': ['G06T19', 'G02B27/01'],
  'ar': ['G06T19', 'G02B27/01'],
  'augmented reality': ['G06T19/006', 'G02B27/01'],
  'headset': ['H04R1', 'G02C11'],
  'wearable': ['G06F1/16', 'A61B5/00'],

  // Software & Computing
  'software': ['G06F8', 'G06F9'],
  'database': ['G06F16', 'G06F17'],
  'api': ['G06F9/54', 'H04L67'],
  'operating system': ['G06F9/44', 'G06F9/46'],
  'compiler': ['G06F8/40', 'G06F8/41'],
  'debugging': ['G06F11/36', 'G06F8/73'],
  'testing': ['G06F11/36', 'G01R31'],
  'containerization': ['G06F9/455', 'G06F8/60'],
  'microservices': ['G06F9/50', 'H04L67/02'],
};

/**
 * Industry to IPC mapping
 */
export const INDUSTRY_IPC_MAP: Record<string, string[]> = {
  'Artificial Intelligence & Machine Learning': ['G06N', 'G06F', 'G06V', 'G10L'],
  'Healthcare & Medical Devices': ['A61B', 'A61M', 'A61F', 'G16H'],
  'Biotechnology & Life Sciences': ['C12N', 'C12Q', 'C07K', 'A61K'],
  'Pharmaceuticals': ['A61K', 'A61P', 'C07D', 'C07C'],
  'Financial Technology (FinTech)': ['G06Q20', 'G06Q40', 'G06F21'],
  'Automotive & Transportation': ['B60', 'B62', 'G05D1'],
  'Clean Energy & Sustainability': ['H02S', 'H01M', 'F03D', 'H02J'],
  'Telecommunications': ['H04W', 'H04L', 'H04B'],
  'Semiconductor': ['H01L', 'H10', 'G11C'],
  'Consumer Electronics': ['H04M', 'G06F1', 'G09G'],
  'Manufacturing & Industrial': ['B21', 'B23', 'G05B', 'B25J'],
  'Aerospace & Defense': ['B64', 'F41', 'G01S'],
  'Internet of Things (IoT)': ['H04W4', 'G06F13', 'G16Y'],
  'Robotics & Automation': ['B25J', 'G05D', 'G05B19'],
  'Software & Cloud Computing': ['G06F9', 'G06F8', 'H04L67'],
  'Cybersecurity': ['G06F21', 'H04L9', 'H04L63'],
  'Quantum Computing': ['G06N10', 'H01L39', 'G06F15'],
  'Materials Science': ['C22C', 'B82Y', 'C08'],
  'Food and Agriculture': ['A01', 'A23', 'A01G'],
  'E-commerce & Retail': ['G06Q30', 'G06Q10', 'G06F16'],
  'Education Technology': ['G09B', 'G06F40', 'H04N7'],
};

/**
 * CPC-specific mappings (more detailed than IPC)
 */
export const CPC_MAPPINGS: Record<string, string[]> = {
  'machine learning': ['G06N20', 'G06N3/08', 'G06F18/21'],
  'autonomous vehicle': ['B60W60', 'G05D1/0088'],
  'blockchain': ['G06Q2220/00', 'H04L2209/38'],
  'battery': ['H01M10/0525', 'H02J7/0047', 'Y02E60/10'],
  'solar': ['H02S10', 'Y02E10/50'],
  'medical imaging': ['A61B6/00', 'G16H30/40'],
  '3d printing': ['B33Y10/00', 'B29C64/00'],
  '5g': ['H04W16/26', 'H04L5/0053'],
};

/**
 * Suggest IPC/CPC classifications based on patent content
 */
export function suggestClassifications(
  title: string,
  abstract: string,
  industry: string
): ClassificationSuggestion {
  const text = `${title} ${abstract}`.toLowerCase();
  const matchedCodes: Map<string, number> = new Map();

  // Score based on keyword matches
  for (const [keyword, codes] of Object.entries(IPC_MAPPINGS)) {
    if (text.includes(keyword.toLowerCase())) {
      const weight = keyword.split(' ').length; // Multi-word phrases get higher weight
      for (const code of codes) {
        matchedCodes.set(code, (matchedCodes.get(code) || 0) + weight);
      }
    }
  }

  // Add industry-based codes
  if (INDUSTRY_IPC_MAP[industry]) {
    for (const code of INDUSTRY_IPC_MAP[industry]) {
      matchedCodes.set(code, (matchedCodes.get(code) || 0) + 1);
    }
  }

  // Sort by score
  const sortedCodes = Array.from(matchedCodes.entries())
    .sort((a, b) => b[1] - a[1]);

  // Extract top IPC codes (4-character codes)
  const ipcCodes = sortedCodes
    .map(([code]) => code.substring(0, 4))
    .filter((code, index, self) => self.indexOf(code) === index)
    .slice(0, 5);

  // Get more specific CPC codes
  const cpcCodes: string[] = [];
  for (const [keyword, codes] of Object.entries(CPC_MAPPINGS)) {
    if (text.includes(keyword.toLowerCase())) {
      cpcCodes.push(...codes);
    }
  }

  // Add full IPC codes as CPC when specific CPC not found
  if (cpcCodes.length < 3) {
    const fullIpcCodes = sortedCodes
      .filter(([code]) => code.length > 4)
      .map(([code]) => code)
      .slice(0, 5 - cpcCodes.length);
    cpcCodes.push(...fullIpcCodes);
  }

  // Deduplicate CPC codes
  const uniqueCpcCodes = Array.from(new Set(cpcCodes)).slice(0, 5);

  // Calculate confidence based on number of matches
  const totalMatches = sortedCodes.reduce((sum, [, score]) => sum + score, 0);
  const confidence = Math.min(0.95, 0.5 + (totalMatches / 20) * 0.45);

  return {
    ipc: ipcCodes.length > 0 ? ipcCodes : ['G06F'],
    cpc: uniqueCpcCodes.length > 0 ? uniqueCpcCodes : ipcCodes,
    confidence,
    primaryClass: ipcCodes[0] || 'G06F',
    secondaryClasses: ipcCodes.slice(1),
  };
}

/**
 * Get human-readable description for an IPC code
 */
export function getIPCDescription(code: string): string {
  const descriptions: Record<string, string> = {
    'G06N': 'Computing arrangements based on specific computational models',
    'G06F': 'Electric digital data processing',
    'G06V': 'Image or video recognition or understanding',
    'G06Q': 'Data processing systems for administrative, commercial, financial, managerial, supervisory or forecasting purposes',
    'H04L': 'Transmission of digital information',
    'H04W': 'Wireless communication networks',
    'H01L': 'Semiconductor devices',
    'H01M': 'Electrochemical processes or apparatus, e.g., batteries, fuel cells',
    'A61B': 'Diagnosis; Surgery; Identification',
    'A61K': 'Preparations for medical, dental, or toilet purposes',
    'C12N': 'Microorganisms or enzymes; Compositions thereof',
    'B60W': 'Conjoint control of vehicle sub-units',
    'B25J': 'Manipulators; Chambers provided with manipulation devices',
    'F03D': 'Wind motors',
    'B64C': 'Aeroplanes; Helicopters',
    'C08': 'Organic macromolecular compounds',
    'B82Y': 'Specific uses or applications of nanostructures',
    'G01S': 'Radio direction-finding; Radio navigation',
    'G10L': 'Speech analysis or synthesis',
  };

  // Match full code or prefix
  for (const [prefix, desc] of Object.entries(descriptions)) {
    if (code.startsWith(prefix)) {
      return desc;
    }
  }

  return 'Technical field';
}

/**
 * Validate IPC code format
 */
export function isValidIPCCode(code: string): boolean {
  // IPC format: Letter + 2 digits + Letter + optional digits/letters
  // Examples: G06N, G06N3/08, H01L29/78
  const ipcPattern = /^[A-H]\d{2}[A-Z](?:\d{1,4}(?:\/\d{1,4})?)?$/;
  return ipcPattern.test(code.toUpperCase());
}

/**
 * Expand IPC code to include related subclasses
 */
export function expandIPCCode(code: string): string[] {
  const baseCode = code.substring(0, 4);
  const related: Record<string, string[]> = {
    'G06N': ['G06F18', 'G06V', 'G10L15'],
    'G06F': ['G06K', 'G06T', 'G06Q'],
    'H04L': ['H04W', 'H04B', 'H04M'],
    'A61B': ['A61M', 'A61F', 'A61N'],
    'H01L': ['H10', 'H01S', 'G11C'],
    'B60W': ['B60L', 'G05D1', 'B60K'],
    'C12N': ['C12Q', 'C07K', 'A61K48'],
  };

  return related[baseCode] || [baseCode];
}

export default {
  suggestClassifications,
  getIPCDescription,
  isValidIPCCode,
  expandIPCCode,
  IPC_MAPPINGS,
  INDUSTRY_IPC_MAP,
};
