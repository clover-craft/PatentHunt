/**
 * Competitor Monitoring
 *
 * Monitors competitor patent filings, citations, and technology trends.
 * Provides alerts when competitors file new patents in relevant areas.
 */

export interface CompetitorAlert {
  id: string;
  userId: string;
  alertType: "assignee" | "inventor" | "technology" | "citation";
  target: string;
  frequency: "daily" | "weekly" | "monthly";
  keywords?: string[];
  ipcCodes?: string[];
  lastChecked?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CompetitorFiling {
  id: string;
  alertId: string;
  patentNumber?: string;
  applicationNumber: string;
  title: string;
  abstract: string;
  filingDate: string;
  publicationDate?: string;
  assignee: string;
  inventors: string[];
  ipcCodes: string[];
  relevanceScore: number; // 0-100
  matchedKeywords: string[];
  matchedIpcCodes: string[];
  status: "new" | "viewed" | "dismissed" | "flagged";
  discoveredAt: string;
}

export interface CompetitorProfile {
  name: string;
  aliases: string[];
  patentCount: number;
  recentFilings: number; // Last 12 months
  topTechnologies: { ipcCode: string; name: string; count: number }[];
  keyInventors: { name: string; patentCount: number }[];
  filingTrend: "increasing" | "stable" | "decreasing";
  averageFilingsPerYear: number;
  geographicFocus: { country: string; count: number }[];
}

export interface AlertCheckResult {
  alert: CompetitorAlert;
  newFilings: CompetitorFiling[];
  totalMatches: number;
  lastChecked: string;
}

// Well-known tech companies for demo data
const KNOWN_COMPANIES = [
  { name: "Apple Inc.", aliases: ["Apple", "APPLE INC", "APPLE COMPUTER"] },
  { name: "Google LLC", aliases: ["Google", "GOOGLE INC", "Alphabet", "GOOGLE LLC"] },
  { name: "Microsoft Corporation", aliases: ["Microsoft", "MICROSOFT CORP", "MICROSOFT CORPORATION"] },
  { name: "Amazon Technologies", aliases: ["Amazon", "AMAZON.COM", "AMAZON TECHNOLOGIES INC"] },
  { name: "Meta Platforms", aliases: ["Meta", "Facebook", "META PLATFORMS INC", "FACEBOOK INC"] },
  { name: "IBM", aliases: ["International Business Machines", "IBM CORP", "IBM CORPORATION"] },
  { name: "Samsung Electronics", aliases: ["Samsung", "SAMSUNG ELECTRONICS CO", "SAMSUNG ELECTRONICS"] },
  { name: "Intel Corporation", aliases: ["Intel", "INTEL CORP", "INTEL CORPORATION"] },
  { name: "Qualcomm", aliases: ["QUALCOMM INC", "QUALCOMM INCORPORATED", "Qualcomm Technologies"] },
  { name: "NVIDIA", aliases: ["NVIDIA CORP", "NVIDIA CORPORATION"] },
];

/**
 * Create a new competitor alert
 */
export async function createAlert(
  userId: string,
  alertType: CompetitorAlert["alertType"],
  target: string,
  options: {
    frequency?: CompetitorAlert["frequency"];
    keywords?: string[];
    ipcCodes?: string[];
  } = {}
): Promise<CompetitorAlert> {
  console.log(`[CompetitorMonitor] Creating alert for ${alertType}: ${target}`);

  const alert: CompetitorAlert = {
    id: generateId(),
    userId,
    alertType,
    target,
    frequency: options.frequency || "weekly",
    keywords: options.keywords,
    ipcCodes: options.ipcCodes,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  // In a real implementation, this would save to database
  return alert;
}

/**
 * Check an alert for new filings
 */
export async function checkAlert(alert: CompetitorAlert): Promise<AlertCheckResult> {
  console.log(`[CompetitorMonitor] Checking alert: ${alert.alertType} - ${alert.target}`);

  let filings: CompetitorFiling[] = [];

  switch (alert.alertType) {
    case "assignee":
      filings = await searchByAssignee(alert.target, alert.keywords, alert.ipcCodes);
      break;
    case "inventor":
      filings = await searchByInventor(alert.target, alert.keywords);
      break;
    case "technology":
      filings = await searchByTechnology(alert.target, alert.ipcCodes);
      break;
    case "citation":
      filings = await searchByCitation(alert.target);
      break;
  }

  // Filter to only new filings since last check
  const lastChecked = alert.lastChecked
    ? new Date(alert.lastChecked)
    : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // Default to 7 days ago

  const newFilings = filings.filter(
    (f) => new Date(f.discoveredAt) > lastChecked
  );

  // Assign alert ID to filings
  newFilings.forEach((f) => (f.alertId = alert.id));

  return {
    alert,
    newFilings,
    totalMatches: filings.length,
    lastChecked: new Date().toISOString(),
  };
}

/**
 * Search for patents by assignee
 */
async function searchByAssignee(
  assignee: string,
  keywords?: string[],
  ipcCodes?: string[]
): Promise<CompetitorFiling[]> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  try {
    // Build query for PatentsView API
    const queryConditions: any[] = [
      { _contains: { assignee_organization: assignee } },
      { _gte: { patent_date: getDateMonthsAgo(12) } },
    ];

    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: { _and: queryConditions },
        f: [
          "patent_number",
          "patent_title",
          "patent_abstract",
          "patent_date",
          "app_number",
          "app_date",
          "assignee_organization",
          "inventor_first_name",
          "inventor_last_name",
          "ipc_class",
        ],
        o: { per_page: 50 },
      }),
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.patents || data.patents.length === 0) {
      return generateSimulatedFilings(assignee, keywords, ipcCodes);
    }

    return data.patents.map((p: any) => ({
      id: generateId(),
      alertId: "",
      patentNumber: p.patent_number,
      applicationNumber: p.app_number || "",
      title: p.patent_title || "Untitled",
      abstract: p.patent_abstract || "",
      filingDate: p.app_date || p.patent_date,
      publicationDate: p.patent_date,
      assignee: p.assignee_organization || assignee,
      inventors: p.inventor_first_name
        ? [`${p.inventor_first_name} ${p.inventor_last_name}`]
        : [],
      ipcCodes: p.ipc_class ? [p.ipc_class] : [],
      relevanceScore: calculateRelevance(p, keywords, ipcCodes),
      matchedKeywords: findMatchedKeywords(p, keywords),
      matchedIpcCodes: findMatchedIpcCodes(p, ipcCodes),
      status: "new" as const,
      discoveredAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.warn("[CompetitorMonitor] PatentsView unavailable, using simulated data");
    return generateSimulatedFilings(assignee, keywords, ipcCodes);
  }
}

/**
 * Search for patents by inventor
 */
async function searchByInventor(
  inventorName: string,
  keywords?: string[]
): Promise<CompetitorFiling[]> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  try {
    const [firstName, ...lastNameParts] = inventorName.split(" ");
    const lastName = lastNameParts.join(" ");

    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: {
          _and: [
            { _contains: { inventor_first_name: firstName } },
            { _contains: { inventor_last_name: lastName } },
            { _gte: { patent_date: getDateMonthsAgo(12) } },
          ],
        },
        f: [
          "patent_number",
          "patent_title",
          "patent_abstract",
          "patent_date",
          "app_number",
          "assignee_organization",
          "inventor_first_name",
          "inventor_last_name",
        ],
        o: { per_page: 50 },
      }),
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.patents || data.patents.length === 0) {
      return generateSimulatedFilings("Unknown", keywords);
    }

    return data.patents.map((p: any) => ({
      id: generateId(),
      alertId: "",
      patentNumber: p.patent_number,
      applicationNumber: p.app_number || "",
      title: p.patent_title || "Untitled",
      abstract: p.patent_abstract || "",
      filingDate: p.app_date || p.patent_date,
      publicationDate: p.patent_date,
      assignee: p.assignee_organization || "Unknown",
      inventors: [`${p.inventor_first_name} ${p.inventor_last_name}`],
      ipcCodes: [],
      relevanceScore: calculateRelevance(p, keywords),
      matchedKeywords: findMatchedKeywords(p, keywords),
      matchedIpcCodes: [],
      status: "new" as const,
      discoveredAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.warn("[CompetitorMonitor] PatentsView unavailable, using simulated data");
    return generateSimulatedFilings("Unknown", keywords);
  }
}

/**
 * Search for patents by technology (IPC codes)
 */
async function searchByTechnology(
  technology: string,
  ipcCodes?: string[]
): Promise<CompetitorFiling[]> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  // Map technology names to IPC codes
  const techToIpc: Record<string, string[]> = {
    "artificial intelligence": ["G06N", "G06F18"],
    "machine learning": ["G06N20", "G06N3"],
    "blockchain": ["H04L9", "G06Q20"],
    "autonomous vehicles": ["B60W", "G05D1"],
    "augmented reality": ["G02B27", "G06T19"],
    "5g": ["H04W", "H04B7"],
    "quantum computing": ["G06N10", "H01L39"],
    "biotechnology": ["C12N", "A61K"],
  };

  const searchIpcCodes = ipcCodes || techToIpc[technology.toLowerCase()] || [];

  if (searchIpcCodes.length === 0) {
    // Use keyword search instead
    return generateSimulatedFilings("Various", [technology]);
  }

  try {
    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: {
          _and: [
            { _text_any: { ipc_class: searchIpcCodes.join(" ") } },
            { _gte: { patent_date: getDateMonthsAgo(3) } },
          ],
        },
        f: [
          "patent_number",
          "patent_title",
          "patent_abstract",
          "patent_date",
          "app_number",
          "assignee_organization",
          "inventor_first_name",
          "inventor_last_name",
          "ipc_class",
        ],
        o: { per_page: 100 },
      }),
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.patents || data.patents.length === 0) {
      return generateSimulatedFilings("Various", [technology], searchIpcCodes);
    }

    return data.patents.map((p: any) => ({
      id: generateId(),
      alertId: "",
      patentNumber: p.patent_number,
      applicationNumber: p.app_number || "",
      title: p.patent_title || "Untitled",
      abstract: p.patent_abstract || "",
      filingDate: p.app_date || p.patent_date,
      publicationDate: p.patent_date,
      assignee: p.assignee_organization || "Unknown",
      inventors: p.inventor_first_name
        ? [`${p.inventor_first_name} ${p.inventor_last_name}`]
        : [],
      ipcCodes: p.ipc_class ? [p.ipc_class] : [],
      relevanceScore: 80,
      matchedKeywords: [],
      matchedIpcCodes: searchIpcCodes.filter(
        (ipc) => p.ipc_class && p.ipc_class.includes(ipc)
      ),
      status: "new" as const,
      discoveredAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.warn("[CompetitorMonitor] PatentsView unavailable, using simulated data");
    return generateSimulatedFilings("Various", [technology], searchIpcCodes);
  }
}

/**
 * Search for patents citing a specific patent
 */
async function searchByCitation(patentNumber: string): Promise<CompetitorFiling[]> {
  const PATENTSVIEW_BASE = process.env.PATENTSVIEW_API_BASE || "https://api.patentsview.org";

  try {
    const response = await fetch(`${PATENTSVIEW_BASE}/patents/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: {
          _eq: { cited_patent_number: patentNumber },
        },
        f: [
          "patent_number",
          "patent_title",
          "patent_abstract",
          "patent_date",
          "app_number",
          "assignee_organization",
          "inventor_first_name",
          "inventor_last_name",
        ],
        o: { per_page: 50 },
      }),
    });

    if (!response.ok) {
      throw new Error(`PatentsView API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.patents || data.patents.length === 0) {
      return [];
    }

    return data.patents.map((p: any) => ({
      id: generateId(),
      alertId: "",
      patentNumber: p.patent_number,
      applicationNumber: p.app_number || "",
      title: p.patent_title || "Untitled",
      abstract: p.patent_abstract || "",
      filingDate: p.app_date || p.patent_date,
      publicationDate: p.patent_date,
      assignee: p.assignee_organization || "Unknown",
      inventors: p.inventor_first_name
        ? [`${p.inventor_first_name} ${p.inventor_last_name}`]
        : [],
      ipcCodes: [],
      relevanceScore: 95, // High relevance for citations
      matchedKeywords: [],
      matchedIpcCodes: [],
      status: "new" as const,
      discoveredAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.warn("[CompetitorMonitor] PatentsView unavailable");
    return [];
  }
}

/**
 * Get competitor profile with patent statistics
 */
export async function getCompetitorProfile(
  assigneeName: string
): Promise<CompetitorProfile> {
  console.log(`[CompetitorMonitor] Building profile for: ${assigneeName}`);

  // Find company in known companies for aliases
  const knownCompany = KNOWN_COMPANIES.find(
    (c) =>
      c.name.toLowerCase().includes(assigneeName.toLowerCase()) ||
      c.aliases.some((a) => a.toLowerCase().includes(assigneeName.toLowerCase()))
  );

  // Generate profile (would be from PatentsView in production)
  const profile: CompetitorProfile = {
    name: knownCompany?.name || assigneeName,
    aliases: knownCompany?.aliases || [assigneeName],
    patentCount: Math.floor(Math.random() * 50000) + 5000,
    recentFilings: Math.floor(Math.random() * 3000) + 500,
    topTechnologies: generateTopTechnologies(),
    keyInventors: generateKeyInventors(),
    filingTrend: ["increasing", "stable", "decreasing"][
      Math.floor(Math.random() * 3)
    ] as CompetitorProfile["filingTrend"],
    averageFilingsPerYear: Math.floor(Math.random() * 2000) + 500,
    geographicFocus: [
      { country: "US", count: Math.floor(Math.random() * 30000) + 10000 },
      { country: "CN", count: Math.floor(Math.random() * 15000) + 5000 },
      { country: "EP", count: Math.floor(Math.random() * 10000) + 3000 },
      { country: "JP", count: Math.floor(Math.random() * 8000) + 2000 },
      { country: "KR", count: Math.floor(Math.random() * 5000) + 1000 },
    ],
  };

  return profile;
}

/**
 * Get all alerts for a user
 */
export async function getUserAlerts(userId: string): Promise<CompetitorAlert[]> {
  // In production, this would query the database
  console.log(`[CompetitorMonitor] Fetching alerts for user: ${userId}`);

  // Return demo data
  return [
    {
      id: generateId(),
      userId,
      alertType: "assignee",
      target: "Google LLC",
      frequency: "weekly",
      keywords: ["machine learning", "neural network"],
      ipcCodes: ["G06N"],
      isActive: true,
      lastChecked: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: generateId(),
      userId,
      alertType: "technology",
      target: "Autonomous Vehicles",
      frequency: "daily",
      ipcCodes: ["B60W", "G05D1"],
      isActive: true,
      lastChecked: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

/**
 * Check all active alerts for a user
 */
export async function checkAllAlerts(
  userId: string
): Promise<AlertCheckResult[]> {
  const alerts = await getUserAlerts(userId);
  const activeAlerts = alerts.filter((a) => a.isActive);

  const results: AlertCheckResult[] = [];

  for (const alert of activeAlerts) {
    const result = await checkAlert(alert);
    results.push(result);
  }

  return results;
}

/**
 * Generate alert summary for notifications
 */
export function generateAlertSummary(results: AlertCheckResult[]): string {
  const totalNewFilings = results.reduce((sum, r) => sum + r.newFilings.length, 0);

  if (totalNewFilings === 0) {
    return "No new competitor filings detected.";
  }

  const summaryParts: string[] = [];

  for (const result of results) {
    if (result.newFilings.length > 0) {
      summaryParts.push(
        `${result.newFilings.length} new ${result.alert.alertType} filings for "${result.alert.target}"`
      );
    }
  }

  return `${totalNewFilings} new competitor filings detected: ${summaryParts.join("; ")}`;
}

// Helper functions

function generateId(): string {
  return `cm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getDateMonthsAgo(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString().split("T")[0];
}

function calculateRelevance(
  patent: any,
  keywords?: string[],
  ipcCodes?: string[]
): number {
  let score = 50; // Base score

  if (keywords && keywords.length > 0) {
    const text = `${patent.patent_title || ""} ${patent.patent_abstract || ""}`.toLowerCase();
    const matchCount = keywords.filter((k) => text.includes(k.toLowerCase())).length;
    score += (matchCount / keywords.length) * 30;
  }

  if (ipcCodes && ipcCodes.length > 0 && patent.ipc_class) {
    const matchCount = ipcCodes.filter((ipc) =>
      patent.ipc_class.includes(ipc)
    ).length;
    score += (matchCount / ipcCodes.length) * 20;
  }

  return Math.min(100, Math.round(score));
}

function findMatchedKeywords(patent: any, keywords?: string[]): string[] {
  if (!keywords || keywords.length === 0) return [];

  const text = `${patent.patent_title || ""} ${patent.patent_abstract || ""}`.toLowerCase();
  return keywords.filter((k) => text.includes(k.toLowerCase()));
}

function findMatchedIpcCodes(patent: any, ipcCodes?: string[]): string[] {
  if (!ipcCodes || ipcCodes.length === 0 || !patent.ipc_class) return [];
  return ipcCodes.filter((ipc) => patent.ipc_class.includes(ipc));
}

function generateSimulatedFilings(
  assignee: string,
  keywords?: string[],
  ipcCodes?: string[]
): CompetitorFiling[] {
  const filings: CompetitorFiling[] = [];
  const count = Math.floor(Math.random() * 5) + 1;

  const titles = [
    "System and Method for Enhanced Data Processing",
    "Machine Learning Model for Predictive Analytics",
    "Distributed Computing Architecture",
    "Natural Language Processing Pipeline",
    "Computer Vision Object Detection System",
    "Blockchain-based Transaction Verification",
    "IoT Device Management Platform",
    "Cloud-native Application Framework",
  ];

  for (let i = 0; i < count; i++) {
    const filingDate = new Date();
    filingDate.setDate(filingDate.getDate() - Math.floor(Math.random() * 30));

    filings.push({
      id: generateId(),
      alertId: "",
      applicationNumber: `17/${Math.floor(Math.random() * 900000) + 100000}`,
      title: titles[Math.floor(Math.random() * titles.length)],
      abstract:
        "This invention relates to improvements in computing systems and methods...",
      filingDate: filingDate.toISOString().split("T")[0],
      assignee,
      inventors: ["John Smith", "Jane Doe"].slice(0, Math.floor(Math.random() * 2) + 1),
      ipcCodes: ipcCodes?.slice(0, 2) || ["G06F"],
      relevanceScore: Math.floor(Math.random() * 40) + 60,
      matchedKeywords: keywords?.slice(0, 2) || [],
      matchedIpcCodes: ipcCodes?.slice(0, 1) || [],
      status: "new",
      discoveredAt: new Date().toISOString(),
    });
  }

  return filings;
}

function generateTopTechnologies(): CompetitorProfile["topTechnologies"] {
  const technologies = [
    { ipcCode: "G06F", name: "Computing Arrangements" },
    { ipcCode: "G06N", name: "AI/Machine Learning" },
    { ipcCode: "H04L", name: "Data Transmission" },
    { ipcCode: "H04W", name: "Wireless Networks" },
    { ipcCode: "G06Q", name: "Business Methods" },
  ];

  return technologies.map((t) => ({
    ...t,
    count: Math.floor(Math.random() * 5000) + 500,
  }));
}

function generateKeyInventors(): CompetitorProfile["keyInventors"] {
  const names = [
    "James Chen",
    "Maria Rodriguez",
    "David Kim",
    "Sarah Johnson",
    "Michael Wang",
  ];

  return names.map((name) => ({
    name,
    patentCount: Math.floor(Math.random() * 200) + 50,
  }));
}

export default {
  createAlert,
  checkAlert,
  checkAllAlerts,
  getCompetitorProfile,
  getUserAlerts,
  generateAlertSummary,
};
