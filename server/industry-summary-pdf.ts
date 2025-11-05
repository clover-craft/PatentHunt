import { jsPDF } from "jspdf";
import type { SavedPatent, PatentIdea } from "@shared/schema";

interface IndustrySummaryData {
  industry: string;
  patents: SavedPatent[];
  totalIdeas: number;
  avgNovelty: string;
  avgDefensibility: string;
  avgSpeedToClaim: string;
  totalMarketValue: number;
}

export async function generateIndustrySummaryPDF(data: IndustrySummaryData): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "letter",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (2 * margin);
  let yPos = margin;

  // Helper function to add new page if needed
  const checkPageBreak = (requiredSpace: number) => {
    if (yPos + requiredSpace > pageHeight - margin) {
      doc.addPage();
      yPos = margin;
      return true;
    }
    return false;
  };

  // Helper function for text wrapping
  const addWrappedText = (text: string, x: number, y: number, maxWidth: number, fontSize: number): number => {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth);
    doc.text(lines, x, y);
    return lines.length * (fontSize * 0.35); // Approximate line height
  };

  // Helper function to format market value for display
  const formatMarketValue = (valueInMillions: number): string => {
    if (valueInMillions >= 1000) {
      // Convert to billions
      const billions = valueInMillions / 1000;
      return `$${billions.toFixed(1)}B`;
    } else if (valueInMillions >= 1) {
      // Display in millions
      return `$${valueInMillions.toFixed(1)}M`;
    } else {
      // Display in thousands
      const thousands = valueInMillions * 1000;
      return `$${thousands.toFixed(0)}K`;
    }
  };

  // === PAGE 1: EXECUTIVE SUMMARY ===
  
  // Header with branding
  doc.setFillColor(37, 99, 235); // Primary blue
  doc.rect(0, 0, pageWidth, 40, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("Patent Portfolio Summary", margin, 20);
  
  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(data.industry, margin, 30);
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  yPos = 55;

  // Executive Summary Section
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Executive Summary", margin, yPos);
  yPos += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const summaryText = `This portfolio analysis covers ${data.totalIdeas} patent ideas across ${data.patents.length} distinct problem areas in the ${data.industry} sector. The portfolio demonstrates strong innovation potential with an average novelty score of ${data.avgNovelty}/10 and defensibility rating of ${data.avgDefensibility}/10.`;
  yPos += addWrappedText(summaryText, margin, yPos, contentWidth, 10);
  yPos += 8;

  // Key Metrics Grid
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Portfolio Metrics", margin, yPos);
  yPos += 10;

  const metricsData = [
    { label: "Total Patent Ideas", value: data.totalIdeas.toString() },
    { label: "Problem Areas Covered", value: data.patents.length.toString() },
    { label: "Average Novelty Score", value: `${data.avgNovelty}/10` },
    { label: "Average Defensibility", value: `${data.avgDefensibility}/10` },
    { label: "Average Speed to Claim", value: `${data.avgSpeedToClaim}/10` },
    { label: "Total Market Potential", value: formatMarketValue(data.totalMarketValue) },
  ];

  const gridCols = 2;
  const cellWidth = contentWidth / gridCols;
  const cellHeight = 20;
  
  metricsData.forEach((metric, index) => {
    const col = index % gridCols;
    const row = Math.floor(index / gridCols);
    const x = margin + (col * cellWidth);
    const y = yPos + (row * cellHeight);

    // Draw cell background
    doc.setFillColor(245, 247, 250);
    doc.rect(x, y - 5, cellWidth - 2, cellHeight - 2, "F");
    
    // Draw border
    doc.setDrawColor(200, 200, 200);
    doc.rect(x, y - 5, cellWidth - 2, cellHeight - 2, "S");

    // Label
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(metric.label, x + 3, y);

    // Value
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(37, 99, 235);
    doc.text(metric.value, x + 3, y + 8);
  });

  yPos += Math.ceil(metricsData.length / gridCols) * cellHeight + 5;
  doc.setTextColor(0, 0, 0);

  // === PAGE 2+: TOP OPPORTUNITIES ===
  
  // Helper function to parse market value with M/B/K suffixes
  const parseMarketValue = (marketValue: string): number => {
    const cleanValue = marketValue.replace(/[$,]/g, '').trim();
    const match = cleanValue.match(/^([\d.]+)\s*([MBK])?/i);
    
    if (!match) return 0;
    
    const num = parseFloat(match[1]) || 0;
    const suffix = (match[2] || '').toUpperCase();
    
    if (suffix === 'B') return num * 1000; // Billions to millions
    if (suffix === 'M') return num; // Already in millions
    if (suffix === 'K') return num / 1000; // Thousands to millions
    return num; // Assume millions if no suffix
  };

  // Collect all ideas with composite scores
  const allIdeas: Array<{ idea: PatentIdea; patent: SavedPatent; compositeScore: number }> = [];
  
  data.patents.forEach(patent => {
    patent.ideas.forEach(idea => {
      // Skip ideas without scores object
      if (!idea.scores) {
        return;
      }
      
      const marketValueInMillions = parseMarketValue(idea.scores.marketValue || "$0");
      const marketValueScore = Math.min(10, marketValueInMillions / 10); // $10M = 1 point, capped at 10
      
      const compositeScore = (
        ((idea.scores.novelty || 0) * 0.35) +
        ((idea.scores.defensibility || 0) * 0.35) +
        ((idea.scores.speedToClaim || 5) * 0.20) +
        (marketValueScore * 0.10)
      ) * 10;
      
      allIdeas.push({ idea, patent, compositeScore });
    });
  });

  // Sort by composite score (highest first)
  allIdeas.sort((a, b) => b.compositeScore - a.compositeScore);

  // Display all patent opportunities
  checkPageBreak(60);
  yPos += 10;
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(`All Patent Opportunities (${allIdeas.length} Ideas)`, margin, yPos);
  yPos += 8;

  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(100, 100, 100);
  doc.text("Ranked by composite score (Novelty 35%, Defensibility 35%, Speed to Claim 20%, Market Value 10%)", margin, yPos);
  yPos += 10;
  doc.setTextColor(0, 0, 0);

  const topIdeas = allIdeas; // Include ALL ideas, not just top 10
  
  topIdeas.forEach((rankedIdea, index) => {
    const requiredSpace = 45;
    checkPageBreak(requiredSpace);

    // Rank badge
    doc.setFillColor(37, 99, 235);
    doc.circle(margin + 5, yPos + 3, 5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`${index + 1}`, margin + 5, yPos + 5, { align: "center" });
    doc.setTextColor(0, 0, 0);

    // Title
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(rankedIdea.idea.title, margin + 15, yPos + 5);
    yPos += 8;

    // Problem area (subdomain)
    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 100, 100);
    doc.text(`Problem Area: ${rankedIdea.patent.request.subdomain}`, margin + 15, yPos);
    yPos += 6;
    doc.setTextColor(0, 0, 0);

    // Solution (truncated)
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const solutionText = rankedIdea.idea.solution.length > 200 
      ? rankedIdea.idea.solution.substring(0, 200) + "..." 
      : rankedIdea.idea.solution;
    yPos += addWrappedText(solutionText, margin + 15, yPos, contentWidth - 15, 9);
    yPos += 5;

    // Scores grid
    const scoreX = margin + 15;
    const scoreWidth = (contentWidth - 15) / 4;
    
    const novelty = rankedIdea.idea.scores?.novelty || 0;
    const defensibility = rankedIdea.idea.scores?.defensibility || 0;
    const marketValue = rankedIdea.idea.scores?.marketValue || "$0";
    
    const scores = [
      { label: "Novelty", value: `${novelty}/10`, color: novelty >= 7 ? [34, 197, 94] : [245, 158, 11] },
      { label: "Defensibility", value: `${defensibility}/10`, color: [34, 197, 94] },
      { label: "Market Value", value: marketValue, color: [37, 99, 235] },
      { label: "Composite", value: `${rankedIdea.compositeScore.toFixed(1)}/100`, color: [139, 92, 246] },
    ];

    scores.forEach((score, i) => {
      const x = scoreX + (i * scoreWidth);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(score.label, x, yPos);
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...score.color as [number, number, number]);
      doc.text(score.value, x, yPos + 5);
    });
    
    doc.setTextColor(0, 0, 0);
    yPos += 10;

    // Separator line
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 5;
  });

  // === FINAL PAGE: NEXT STEPS & CONTACT ===
  
  doc.addPage();
  yPos = margin;

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Next Steps & Recommendations", margin, yPos);
  yPos += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  const recommendations = [
    "1. Prioritize Development: Focus on the top 3-5 patent ideas with the highest composite scores and market potential.",
    `2. File Provisional Patents: Begin with the highest-ranked ideas to secure your 12-month priority date (estimated cost: $8K-$12K per patent).`,
    "3. Build MVP Prototypes: Develop minimum viable prototypes for the most promising concepts to validate market fit.",
    "4. Engage Subject Matter Experts: Have technical experts review and provide feedback on the patent ideas to strengthen claims.",
    "5. Conduct Prior Art Searches: Perform comprehensive prior art analysis before filing to identify potential conflicts.",
    "6. Develop IP Strategy: Create a comprehensive IP roadmap that aligns with your business goals and market positioning.",
  ];

  recommendations.forEach(rec => {
    checkPageBreak(15);
    yPos += addWrappedText(rec, margin, yPos, contentWidth, 10);
    yPos += 7;
  });

  yPos += 10;
  checkPageBreak(30);

  // Footer contact
  doc.setFillColor(245, 247, 250);
  doc.rect(margin, yPos, contentWidth, 30, "F");
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(37, 99, 235);
  doc.text("PatentHunt.AI", margin + 5, yPos + 8);
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`AI-Powered Patent Discovery Platform | ${new Date().toLocaleDateString()}`, margin + 5, yPos + 14);
  doc.text("This is a preliminary analysis. Consult a patent attorney for legal advice.", margin + 5, yPos + 20);
  
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.text("© 2025 PatentHunt.AI. All rights reserved.", margin + 5, yPos + 26);
  
  // Convert to buffer
  const pdfBuffer = Buffer.from(doc.output("arraybuffer"));
  return pdfBuffer;
}
