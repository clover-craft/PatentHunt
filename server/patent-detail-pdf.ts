import { jsPDF } from "jspdf";
import type { SavedPatent, PatentIdea } from "@shared/schema";

// Generate PDF for a single patent idea
export async function generateSingleIdeaPDF(patent: SavedPatent, idea: PatentIdea): Promise<Buffer> {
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
  doc.rect(0, 0, pageWidth, 45, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Patent Idea Report", margin, 18);
  
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`${patent.request.industry} • ${patent.request.subdomain}`, margin, 28);
  
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, margin, 38);
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  yPos = 55;

  // Title Section
  doc.setFillColor(245, 247, 250);
  doc.rect(margin, yPos - 5, contentWidth, 20, "F");
  
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  yPos += addWrappedText(idea.title, margin + 3, yPos + 3, contentWidth - 6, 14);
  yPos += 10;

  // Scores Section
  checkPageBreak(25);
  doc.setFillColor(240, 249, 255);
  doc.rect(margin, yPos, contentWidth, 22, "F");
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  const scoreX = margin + 5;
  doc.text(`Novelty: ${idea.scores?.novelty || 0}/10`, scoreX, yPos + 6);
  doc.text(`Defensibility: ${idea.scores?.defensibility || 0}/10`, scoreX + 50, yPos + 6);
  doc.text(`Speed to Claim: ${idea.scores?.speedToClaim || 0}/10`, scoreX + 100, yPos + 6);
  doc.text(`Market Value: ${idea.scores?.marketValue || "$0M+"}`, scoreX, yPos + 14);
  if (idea.mvpCost) doc.text(`MVP Cost: ${idea.mvpCost}`, scoreX + 50, yPos + 14);
  if (idea.mvpTimeframe) doc.text(`Timeline: ${idea.mvpTimeframe}`, scoreX + 100, yPos + 14);
  yPos += 28;

  // Problem Section
  checkPageBreak(30);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Problem Statement", margin, yPos);
  yPos += 6;
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  yPos += addWrappedText(idea.problem, margin, yPos, contentWidth, 10);
  yPos += 8;

  // Solution Section
  checkPageBreak(30);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Solution", margin, yPos);
  yPos += 6;
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  yPos += addWrappedText(idea.solution, margin, yPos, contentWidth, 10);
  yPos += 8;

  // Solution Elaboration (if available)
  if (idea.solutionElaboration) {
    checkPageBreak(40);
    doc.setFillColor(243, 232, 255); // Light purple
    doc.rect(margin, yPos - 3, contentWidth, 8, "F");
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(124, 58, 237); // Purple
    doc.text("AI Elaboration", margin + 3, yPos + 2);
    doc.setTextColor(0, 0, 0);
    yPos += 10;

    if (idea.solutionElaboration.methodology) {
      checkPageBreak(25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Methodology:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.solutionElaboration.methodology, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }

    if (idea.solutionElaboration.clinicalContext) {
      checkPageBreak(25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Clinical Context:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.solutionElaboration.clinicalContext, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }

    if (idea.solutionElaboration.phase1Timeline) {
      checkPageBreak(25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Phase 1 Timeline:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.solutionElaboration.phase1Timeline, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }

    if (idea.solutionElaboration.elaboration) {
      checkPageBreak(25);
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Detailed Analysis:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.solutionElaboration.elaboration, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }

    yPos += 3;
  }

  // Claims Section
  if (idea.claims) {
    checkPageBreak(40);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Patent Claims", margin, yPos);
    yPos += 6;

    doc.setFontSize(9);
    
    if (idea.claims.method) {
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Method Claim:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.claims.method, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }
    
    if (idea.claims.device) {
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Device Claim:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.claims.device, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }
    
    if (idea.claims.system) {
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("System Claim:", margin + 3, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.claims.system, margin + 3, yPos, contentWidth - 6, 9);
      yPos += 5;
    }
    
    yPos += 5;
  }

  // ROI Estimate
  if (idea.roi) {
    checkPageBreak(30);
    doc.setFillColor(219, 234, 254);
    doc.rect(margin, yPos - 3, contentWidth, 8, "F");
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("ROI Estimate", margin + 3, yPos + 2);
    yPos += 10;
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    yPos += addWrappedText(idea.roi, margin, yPos, contentWidth, 10);
    yPos += 8;
  }

  // Next Steps
  if (idea.nextSteps && idea.nextSteps.length > 0) {
    checkPageBreak(30);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Next Steps", margin, yPos);
    yPos += 6;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    idea.nextSteps.forEach((step, stepIndex) => {
      checkPageBreak(15);
      const stepText = `${stepIndex + 1}. ${step}`;
      yPos += addWrappedText(stepText, margin + 3, yPos, contentWidth - 6, 10);
      yPos += 3;
    });
    yPos += 5;
  }

  // Risks
  if (idea.risks && idea.risks.length > 0) {
    checkPageBreak(30);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Key Risks", margin, yPos);
    yPos += 6;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    idea.risks.forEach((risk) => {
      checkPageBreak(15);
      yPos += addWrappedText(`• ${risk}`, margin + 3, yPos, contentWidth - 6, 10);
      yPos += 3;
    });
    yPos += 5;
  }

  // Prior Art Results
  if (idea.priorArt) {
    checkPageBreak(50);
    doc.setFillColor(254, 243, 199);
    doc.rect(margin, yPos - 3, contentWidth, 10, "F");
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Prior Art Search Results", margin + 3, yPos + 3);
    yPos += 14;

    if (idea.priorArt.patentabilityScore !== undefined) {
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      const scoreColor = idea.priorArt.patentabilityScore >= 60 ? [22, 163, 74] : 
                         idea.priorArt.patentabilityScore >= 40 ? [202, 138, 4] : [220, 38, 38];
      doc.setTextColor(scoreColor[0], scoreColor[1], scoreColor[2]);
      doc.text(`Patentability Score: ${idea.priorArt.patentabilityScore}/100`, margin, yPos);
      doc.setTextColor(0, 0, 0);
      yPos += 8;
    }

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    yPos += addWrappedText(idea.priorArt.summary, margin, yPos, contentWidth, 10);
    yPos += 6;

    if (idea.priorArt.patentabilityAssessment) {
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Patentability Assessment:", margin, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      yPos += addWrappedText(idea.priorArt.patentabilityAssessment, margin, yPos, contentWidth, 9);
      yPos += 5;
    }

    if (idea.priorArt.recommendations && idea.priorArt.recommendations.length > 0) {
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Recommendations:", margin, yPos);
      yPos += 5;
      doc.setFont("helvetica", "normal");
      idea.priorArt.recommendations.forEach((rec, idx) => {
        checkPageBreak(12);
        yPos += addWrappedText(`${idx + 1}. ${rec}`, margin + 3, yPos, contentWidth - 6, 9);
        yPos += 2;
      });
    }
  }

  // Footer
  const currentDate = new Date().toLocaleDateString();
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated by PatentHunt.AI on ${currentDate}`, margin, pageHeight - 10);
  doc.text("Confidential - For Expert Review Only", pageWidth - margin - 60, pageHeight - 10);

  return Buffer.from(doc.output("arraybuffer"));
}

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

    // Solution Elaboration (Expanded Solution - if available)
    if (idea.solutionElaboration) {
      checkPageBreak(40);
      doc.setFillColor(243, 232, 255); // Light purple
      doc.rect(margin, yPos - 3, contentWidth, 8, "F");
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(124, 58, 237); // Purple
      doc.text("Expanded Solution (AI Elaboration)", margin + 3, yPos + 2);
      doc.setTextColor(0, 0, 0);
      yPos += 10;

      if (idea.solutionElaboration.methodology) {
        checkPageBreak(20);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Methodology:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.solutionElaboration.methodology, margin + 3, yPos, contentWidth - 6, 9);
        yPos += 4;
      }

      if (idea.solutionElaboration.clinicalContext) {
        checkPageBreak(20);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Clinical Context:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.solutionElaboration.clinicalContext, margin + 3, yPos, contentWidth - 6, 9);
        yPos += 4;
      }

      if (idea.solutionElaboration.phase1Timeline) {
        checkPageBreak(20);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Phase 1 Timeline:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.solutionElaboration.phase1Timeline, margin + 3, yPos, contentWidth - 6, 9);
        yPos += 4;
      }

      if (idea.solutionElaboration.elaboration) {
        checkPageBreak(20);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text("Detailed Analysis:", margin + 3, yPos);
        yPos += 4;
        doc.setFont("helvetica", "normal");
        yPos += addWrappedText(idea.solutionElaboration.elaboration, margin + 3, yPos, contentWidth - 6, 9);
        yPos += 4;
      }

      yPos += 3;
    }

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
