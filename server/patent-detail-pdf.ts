import { jsPDF } from "jspdf";
import type { SavedPatent, PatentIdea } from "@shared/schema";

export async function generatePatentDetailPDF(patent: SavedPatent): Promise<Buffer> {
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

  // Helper function for text wrapping with better line height
  const addWrappedText = (text: string, x: number, y: number, maxWidth: number, fontSize: number): number => {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth);
    doc.text(lines, x, y);
    return lines.length * (fontSize * 0.42);
  };

  // Header with branding
  doc.setFillColor(37, 99, 235); // Primary blue
  doc.rect(0, 0, pageWidth, 40, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("Patent Analysis Report", margin, 20);
  
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(`${patent.request.industry} • ${patent.request.subdomain}`, margin, 30);
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  yPos = 55;

  // Problem Statement Section
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Problem Statement", margin, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  yPos += addWrappedText(patent.request.problem, margin, yPos, contentWidth, 10);
  yPos += 10;

  // Summary Statistics
  checkPageBreak(30);
  doc.setFillColor(245, 247, 250);
  doc.rect(margin, yPos - 5, contentWidth, 25, "F");
  
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Portfolio Overview", margin + 5, yPos + 5);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Total Patent Ideas: ${patent.ideas.length}`, margin + 5, yPos + 12);
  doc.text(`Generated: ${new Date(patent.generatedAt || "").toLocaleDateString()}`, margin + 5, yPos + 18);
  yPos += 30;

  // Patent Ideas
  patent.ideas.forEach((idea, index) => {
    checkPageBreak(80);
    
    // Idea Header with number
    doc.setFillColor(37, 99, 235);
    doc.rect(margin, yPos, contentWidth, 12, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`#${index + 1}  ${idea.title}`, margin + 3, yPos + 8);
    doc.setTextColor(0, 0, 0);
    yPos += 15;

    // Scores Section
    checkPageBreak(20);
    doc.setFillColor(240, 249, 255);
    doc.rect(margin, yPos, contentWidth, 18, "F");
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    const scoreX = margin + 5;
    doc.text(`Novelty: ${idea.scores?.novelty || 0}/10`, scoreX, yPos + 6);
    doc.text(`Defensibility: ${idea.scores?.defensibility || 0}/10`, scoreX + 45, yPos + 6);
    doc.text(`Speed to Claim: ${idea.scores?.speedToClaim || 0}/10`, scoreX, yPos + 13);
    doc.text(`Market Value: ${idea.scores?.marketValue || "$0M+"}`, scoreX + 45, yPos + 13);
    yPos += 23;

    // Problem
    checkPageBreak(30);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Problem", margin, yPos);
    yPos += 6;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    yPos += addWrappedText(idea.problem, margin, yPos, contentWidth, 10);
    yPos += 5;

    // Solution
    checkPageBreak(30);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Solution", margin, yPos);
    yPos += 6;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    yPos += addWrappedText(idea.solution, margin, yPos, contentWidth, 10);
    yPos += 5;

    // Claims
    if (idea.claims) {
      checkPageBreak(40);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Claims", margin, yPos);
      yPos += 6;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      
      if (idea.claims.method) {
        checkPageBreak(20);
        doc.setFont("helvetica", "bold");
        doc.text("Method Claim:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.claims.method, margin + 3, yPos, contentWidth - 3, 9);
        yPos += 3;
      }
      
      if (idea.claims.device) {
        checkPageBreak(20);
        doc.setFont("helvetica", "bold");
        doc.text("Device Claim:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.claims.device, margin + 3, yPos, contentWidth - 3, 9);
        yPos += 3;
      }
      
      if (idea.claims.system) {
        checkPageBreak(20);
        doc.setFont("helvetica", "bold");
        doc.text("System Claim:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.claims.system, margin + 3, yPos, contentWidth - 3, 9);
        yPos += 3;
      }
      
      yPos += 2;
    }

    // ROI Estimate
    if (idea.roi) {
      checkPageBreak(25);
      doc.setFillColor(219, 234, 254);
      const roiHeight = 20;
      doc.rect(margin, yPos, contentWidth, roiHeight, "F");
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("ROI Estimate", margin + 3, yPos + 6);
      yPos += 10;
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.roi, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }

    // MVP Cost and Timeframe
    if (idea.mvpCost || idea.mvpTimeframe) {
      checkPageBreak(15);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      let mvpText = "MVP Estimate: ";
      doc.setFont("helvetica", "normal");
      if (idea.mvpCost) mvpText += `${idea.mvpCost}`;
      if (idea.mvpTimeframe) mvpText += ` • ${idea.mvpTimeframe}`;
      doc.text(mvpText, margin, yPos);
      yPos += 8;
    }

    // Next Steps
    if (idea.nextSteps && idea.nextSteps.length > 0) {
      checkPageBreak(30);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Next Steps", margin, yPos);
      yPos += 6;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      idea.nextSteps.forEach((step, stepIndex) => {
        checkPageBreak(15);
        const stepText = `${stepIndex + 1}. ${step}`;
        yPos += addWrappedText(stepText, margin + 3, yPos, contentWidth - 3, 9);
        yPos += 2;
      });
      yPos += 3;
    }

    // Risks
    if (idea.risks && idea.risks.length > 0) {
      checkPageBreak(30);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Key Risks", margin, yPos);
      yPos += 6;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      idea.risks.forEach((risk) => {
        checkPageBreak(15);
        const riskText = `• ${risk}`;
        yPos += addWrappedText(riskText, margin + 3, yPos, contentWidth - 3, 9);
        yPos += 2;
      });
      yPos += 3;
    }

    // Prior Art Results (if available)
    if (idea.priorArt) {
      checkPageBreak(40);
      doc.setFillColor(254, 243, 199);
      doc.rect(margin, yPos, contentWidth, 10, "F");
      
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Prior Art Search Results", margin + 3, yPos + 7);
      yPos += 12;

      if (idea.priorArt.patentabilityScore !== undefined) {
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(`Patentability Score: ${idea.priorArt.patentabilityScore}/100`, margin + 3, yPos);
        yPos += 8;
      }

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.priorArt.summary, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 8;
    }

    // Add spacing between ideas
    yPos += 10;
  });

  // Footer on last page
  const currentDate = new Date().toLocaleDateString();
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated by PatentHunt.AI on ${currentDate}`, margin, pageHeight - 10);
  doc.text("Confidential - For Expert Review Only", pageWidth - margin - 60, pageHeight - 10);

  return Buffer.from(doc.output("arraybuffer"));
}
