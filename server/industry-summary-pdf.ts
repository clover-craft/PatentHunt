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
  count?: number | null; // Optional count to limit number of ideas in PDF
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

  // Confidentiality footer text
  const confidentialityText = "Proprietary and Confidential — AI Venture Holdings LLC. All rights reserved.";

  // Helper function to add confidentiality footer to current page
  const addConfidentialityFooter = () => {
    const footerY = pageHeight - 6; // Position at very bottom, below any page-specific footer
    doc.setFontSize(7);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(120, 120, 120);
    doc.text(confidentialityText, pageWidth / 2, footerY, { align: "center" });
    doc.setTextColor(0, 0, 0); // Reset text color
  };

  // Helper function to add new page if needed
  const checkPageBreak = (requiredSpace: number) => {
    if (yPos + requiredSpace > pageHeight - margin - 15) { // Account for footer space
      addConfidentialityFooter(); // Add footer before page break
      doc.addPage();
      yPos = margin;
      return true;
    }
    return false;
  };

  // Helper function for text wrapping with better line height
  const addWrappedText = (text: string, x: number, y: number, maxWidth: number, fontSize: number): number => {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth);
    doc.text(lines, x, y);
    return lines.length * (fontSize * 0.42); // Increased from 0.35 to 0.42 for better spacing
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

  // Apply count filter if specified
  const topIdeas = data.count && data.count > 0 ? allIdeas.slice(0, data.count) : allIdeas;
  const isSubset = data.count && data.count > 0 && data.count < allIdeas.length;

  // Note about individual patent pages
  yPos += 15;
  doc.setFontSize(10);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(100, 100, 100);
  const patentCountText = isSubset 
    ? `The following pages contain detailed profiles for the top ${topIdeas.length} patent ideas (of ${allIdeas.length} total).`
    : `The following pages contain detailed profiles for all ${topIdeas.length} patent ideas.`;
  doc.text(patentCountText, margin, yPos);
  yPos += 5;
  doc.text("Ranked by composite score: Novelty 35%, Defensibility 35%, Speed to Claim 20%, Market Value 10%", margin, yPos);
  doc.setTextColor(0, 0, 0);
  
  // Add footer to first page (executive summary)
  addConfidentialityFooter();
  
  // Helper function to truncate text to max characters
  const truncateText = (text: string, maxChars: number): string => {
    if (!text || text.length <= maxChars) return text || "";
    return text.substring(0, maxChars - 3) + "...";
  };

  topIdeas.forEach((rankedIdea, index) => {
    // === EACH PATENT ON ITS OWN PAGE ===
    doc.addPage();
    yPos = margin;

    // Header bar with rank - dynamic height for wrapped title
    const rankText = `#${index + 1}`;
    const titleMaxWidth = contentWidth - 25; // Leave space for rank
    
    // Calculate wrapped title lines
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    const titleLines = doc.splitTextToSize(rankedIdea.idea.title, titleMaxWidth);
    const titleLineHeight = 5;
    const headerHeight = Math.max(25, 12 + (titleLines.length * titleLineHeight) + 4);
    
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, headerHeight, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(rankText, margin, 14);
    
    // Title in header - wrapped to multiple lines
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    titleLines.forEach((line: string, lineIndex: number) => {
      doc.text(line, margin + 20, 12 + (lineIndex * titleLineHeight));
    });
    
    doc.setTextColor(0, 0, 0);
    yPos = headerHeight + 8;

    // Problem area (subdomain)
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 100, 100);
    doc.text(`Industry: ${data.industry} | Problem Area: ${rankedIdea.patent.request.subdomain}`, margin, yPos);
    yPos += 8;
    doc.setTextColor(0, 0, 0);

    // === SCORES GRID (all 9 metrics in 2 rows - larger, bolder fonts) ===
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, yPos - 3, contentWidth, 48, "F");
    doc.setDrawColor(220, 220, 220);
    doc.rect(margin, yPos - 3, contentWidth, 48, "S");
    
    const novelty = rankedIdea.idea.scores?.novelty || 0;
    const defensibility = rankedIdea.idea.scores?.defensibility || 0;
    const speedToClaim = rankedIdea.idea.scores?.speedToClaim || 0;
    const marketValue = rankedIdea.idea.scores?.marketValue || "$0";
    const detectability = rankedIdea.idea.scores?.detectability || 0;
    const roiScore = rankedIdea.idea.roiScores?.roiScore || 0;
    const mvpCost = rankedIdea.idea.mvpCost || "N/A";
    const provisionalPatentCost = rankedIdea.idea.provisionalPatentCost || "N/A";
    
    // Row 1: Core scores (5 items)
    const scoresRow1 = [
      { label: "Composite", value: `${rankedIdea.compositeScore.toFixed(0)}`, color: [139, 92, 246] },
      { label: "Novelty", value: `${novelty}/10`, color: novelty >= 7 ? [34, 197, 94] : [245, 158, 11] },
      { label: "Defensibility", value: `${defensibility}/10`, color: [34, 197, 94] },
      { label: "Speed to Claim", value: `${speedToClaim}/10`, color: [59, 130, 246] },
      { label: "Detectability", value: detectability > 0 ? `${detectability}` : "N/A", color: detectability >= 70 ? [34, 197, 94] : detectability >= 50 ? [245, 158, 11] : [239, 68, 68] },
    ];

    // Row 2: Financial metrics (4 items)
    const scoresRow2 = [
      { label: "$ Market Value", value: marketValue, color: [37, 99, 235] },
      { label: "ROI Score", value: roiScore > 0 ? `${roiScore}` : "N/A", color: roiScore >= 70 ? [16, 185, 129] : [156, 163, 175] },
      { label: "MVP Cost", value: mvpCost, color: [100, 116, 139] },
      { label: "Provisional Patent", value: provisionalPatentCost, color: [100, 116, 139] },
    ];

    const scoreWidth1 = contentWidth / scoresRow1.length;
    scoresRow1.forEach((score, i) => {
      const x = margin + (i * scoreWidth1) + 2;
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(80, 80, 80);
      doc.text(score.label, x, yPos + 5);
      
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...score.color as [number, number, number]);
      doc.text(score.value, x, yPos + 14);
    });
    
    const scoreWidth2 = contentWidth / scoresRow2.length;
    scoresRow2.forEach((score, i) => {
      const x = margin + (i * scoreWidth2) + 2;
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(80, 80, 80);
      doc.text(score.label, x, yPos + 26);
      
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...score.color as [number, number, number]);
      doc.text(score.value, x, yPos + 35);
    });
    
    doc.setTextColor(0, 0, 0);
    yPos += 54;

    // === PROBLEM SECTION ===
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(37, 99, 235);
    doc.text("PROBLEM", margin, yPos);
    yPos += 5;
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    const problemText = truncateText(rankedIdea.idea.problem || "", 300);
    const problemHeight = addWrappedText(problemText, margin, yPos, contentWidth, 9);
    yPos += problemHeight + 8;

    // === SOLUTION SECTION ===
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(37, 99, 235);
    doc.text("SOLUTION", margin, yPos);
    yPos += 5;
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    const solutionText = truncateText(rankedIdea.idea.solution || "", 500);
    const solutionHeight = addWrappedText(solutionText, margin, yPos, contentWidth, 9);
    yPos += solutionHeight + 8;

    // === EXPANDED SOLUTION (AI Elaboration) ===
    if (rankedIdea.idea.solutionElaboration) {
      checkPageBreak(40);
      doc.setFillColor(243, 232, 255); // Light purple background
      doc.rect(margin, yPos - 3, contentWidth, 8, "F");
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(124, 58, 237); // Purple text
      doc.text("EXPANDED SOLUTION (AI Elaboration)", margin + 3, yPos + 2);
      doc.setTextColor(0, 0, 0);
      yPos += 10;

      if (rankedIdea.idea.solutionElaboration.methodology) {
        checkPageBreak(18);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Methodology:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        const methodText = truncateText(rankedIdea.idea.solutionElaboration.methodology, 300);
        yPos += addWrappedText(methodText, margin + 3, yPos, contentWidth - 6, 8);
        yPos += 4;
      }

      if (rankedIdea.idea.solutionElaboration.clinicalContext) {
        checkPageBreak(18);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Clinical Context:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        const clinicalText = truncateText(rankedIdea.idea.solutionElaboration.clinicalContext, 300);
        yPos += addWrappedText(clinicalText, margin + 3, yPos, contentWidth - 6, 8);
        yPos += 4;
      }

      if (rankedIdea.idea.solutionElaboration.phase1Timeline) {
        checkPageBreak(18);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Phase 1 Timeline:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        const timelineText = truncateText(rankedIdea.idea.solutionElaboration.phase1Timeline, 300);
        yPos += addWrappedText(timelineText, margin + 3, yPos, contentWidth - 6, 8);
        yPos += 4;
      }

      if (rankedIdea.idea.solutionElaboration.elaboration) {
        checkPageBreak(18);
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.text("Detailed Analysis:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        const elaborationText = truncateText(rankedIdea.idea.solutionElaboration.elaboration, 400);
        yPos += addWrappedText(elaborationText, margin + 3, yPos, contentWidth - 6, 8);
        yPos += 4;
      }

      yPos += 4;
    }

    // === MARKET OPPORTUNITY (condensed) ===
    if (rankedIdea.idea.marketOpportunity && rankedIdea.idea.marketOpportunity.trim()) {
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235);
      doc.text("MARKET OPPORTUNITY", margin, yPos);
      yPos += 5;
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      const marketText = truncateText(rankedIdea.idea.marketOpportunity, 350);
      const marketHeight = addWrappedText(marketText, margin, yPos, contentWidth, 9);
      yPos += marketHeight + 8;
    }

    // === KEY DIFFERENTIATORS (2 items max) ===
    if (rankedIdea.idea.priorArtGaps && rankedIdea.idea.priorArtGaps.length > 0) {
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235);
      doc.text("KEY DIFFERENTIATORS", margin, yPos);
      yPos += 5;
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      rankedIdea.idea.priorArtGaps.slice(0, 2).forEach((gap: string) => {
        const gapText = truncateText(gap, 150);
        const gapHeight = addWrappedText(`• ${gapText}`, margin, yPos, contentWidth, 9);
        yPos += gapHeight + 2;
      });
      yPos += 4;
    }

    // === DEVELOPMENT & COSTS (compact box with text wrapping) ===
    const hasDevInfo = rankedIdea.idea.mvpCost || rankedIdea.idea.mvpTimeframe || rankedIdea.idea.provisionalPatentCost;
    if (hasDevInfo) {
      const devItems: { label: string; value: string }[] = [];
      if (rankedIdea.idea.mvpCost) devItems.push({ label: "MVP Cost", value: rankedIdea.idea.mvpCost });
      if (rankedIdea.idea.mvpTimeframe) devItems.push({ label: "Timeline", value: rankedIdea.idea.mvpTimeframe });
      if (rankedIdea.idea.provisionalPatentCost) devItems.push({ label: "Patent Filing", value: rankedIdea.idea.provisionalPatentCost });
      
      const devItemWidth = contentWidth / Math.max(devItems.length, 1);
      const valueFontSize = 9;
      const valueMaxWidth = devItemWidth - 10;
      
      // Calculate max height needed based on wrapped text
      let maxValueHeight = 7;
      devItems.forEach((item) => {
        doc.setFontSize(valueFontSize);
        const wrappedLines = doc.splitTextToSize(item.value, valueMaxWidth);
        const itemHeight = wrappedLines.length * (valueFontSize * 0.42);
        if (itemHeight > maxValueHeight) maxValueHeight = itemHeight;
      });
      
      const boxHeight = maxValueHeight + 12;
      
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, yPos - 2, contentWidth, boxHeight, "F");
      doc.setDrawColor(220, 220, 220);
      doc.rect(margin, yPos - 2, contentWidth, boxHeight, "S");
      
      devItems.forEach((item, i) => {
        const x = margin + (i * devItemWidth) + 5;
        doc.setFontSize(7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100, 100, 100);
        doc.text(item.label, x, yPos + 4);
        
        doc.setFontSize(valueFontSize);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(37, 99, 235);
        const wrappedValue = doc.splitTextToSize(item.value, valueMaxWidth);
        wrappedValue.forEach((line: string, lineIdx: number) => {
          doc.text(line, x, yPos + 10 + (lineIdx * (valueFontSize * 0.42)));
        });
      });
      
      doc.setTextColor(0, 0, 0);
      yPos += boxHeight + 4;
    }

    // === NEXT STEPS (1 item, compact - consistent font styling) ===
    if (rankedIdea.idea.nextSteps && rankedIdea.idea.nextSteps.length > 0) {
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(37, 99, 235);
      doc.text("RECOMMENDED NEXT STEP", margin, yPos);
      yPos += 6;
      
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(9);
      // Use full text without truncation, wrap instead
      const nextStepText = rankedIdea.idea.nextSteps[0] || "";
      const wrappedNextStep = doc.splitTextToSize("1. " + nextStepText, contentWidth);
      wrappedNextStep.forEach((line: string, lineIdx: number) => {
        doc.text(line, margin, yPos + (lineIdx * 4));
      });
      yPos += (wrappedNextStep.length * 4) + 6;
    }

    // === FOOTER ===
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(150, 150, 150);
    doc.text(`PatentHunt.AI | ${data.industry} Portfolio | Page ${index + 2}`, margin, pageHeight - 12);
    
    // Add confidentiality footer to each patent page (positioned below page info)
    addConfidentialityFooter();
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
  
  // Add confidentiality footer to final page
  addConfidentialityFooter();
  
  // Convert to buffer
  const pdfBuffer = Buffer.from(doc.output("arraybuffer"));
  return pdfBuffer;
}
