import { jsPDF } from "jspdf";
import type { InventorProfile } from "@shared/schema";

// USPTO Single PDF formatting constants
const MARGINS = {
  top: 72,        // 1 inch
  left: 72,       // 1 inch
  right: 72,      // 1 inch
  bottom: 72,     // 1 inch
};

const PAGE_WIDTH = 612;  // 8.5 inches in points
const PAGE_HEIGHT = 792; // 11 inches in points
const LINE_HEIGHT = 12;  // Single-spaced for 12pt font

/**
 * Generate a single, clean USPTO provisional patent application PDF
 * Format: Times New Roman 12pt, single-spaced, sequential paragraph numbering [0001+]
 * Sections: Cover Sheet, Specification (Field, Background, Summary, Description), Claims, Abstract, Declaration
 */
export function generateSingleUSPTOPDF(
  title: string,
  inventor: InventorProfile,
  usptoContent: any,
  date: string
): jsPDF {
  const doc = new jsPDF();
  doc.setFont("times", "normal");
  doc.setFontSize(12);
  
  let y = MARGINS.top;
  let paragraphNum = 1;
  const maxWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right; // For unnumbered text
  const numberedMaxWidth = PAGE_WIDTH - (MARGINS.left + 60) - MARGINS.right; // For numbered paragraphs

  // Helper to check if we need a new page
  const checkPageBreak = (neededSpace: number = 60) => {
    if (y + neededSpace > PAGE_HEIGHT - MARGINS.bottom) {
      doc.addPage();
      y = MARGINS.top;
    }
  };

  // Helper to wrap text with proper width calculation
  const wrapText = (text: string, availableWidth?: number): string[] => {
    const width = availableWidth !== undefined ? availableWidth : maxWidth;
    return doc.splitTextToSize(text, width);
  };

  // Helper to add paragraph with [0001+] numbering
  const addParagraph = (text: string, indent: number = 0, skipNumbering: boolean = false) => {
    checkPageBreak();
    
    if (!skipNumbering) {
      const numStr = String(paragraphNum).padStart(4, "0");
      const numText = `[${numStr}]`;
      doc.text(numText, MARGINS.left, y);
      paragraphNum++;
    }
    
    // Calculate available width based on numbering and indent
    const availableWidth = skipNumbering 
      ? maxWidth - indent 
      : numberedMaxWidth - indent;
    
    const lines = wrapText(text, availableWidth);
    const xPos = skipNumbering ? MARGINS.left + indent : MARGINS.left + 60 + indent;
    
    lines.forEach((line, idx) => {
      if (idx > 0) {
        checkPageBreak();
      }
      // All lines use the same x-position for proper hanging indent
      doc.text(line, xPos, y);
      y += LINE_HEIGHT;
    });
    
    y += 3; // Small spacing between paragraphs
  };

  // Helper for section headers (centered, bold)
  const addCenteredHeader = (text: string, fontSize: number = 14) => {
    checkPageBreak(30);
    doc.setFont("times", "bold");
    doc.setFontSize(fontSize);
    doc.text(text, PAGE_WIDTH / 2, y, { align: "center" });
    y += LINE_HEIGHT + 10;
    doc.setFont("times", "normal");
    doc.setFontSize(12);
  };

  // Helper for section titles (left-aligned, normal text)
  const addSectionTitle = (text: string) => {
    checkPageBreak();
    doc.setFont("times", "bold");
    addParagraph(text);
    doc.setFont("times", "normal");
  };

  // ========== PAGE 1: COVER SHEET ==========
  addCenteredHeader("PROVISIONAL APPLICATION FOR PATENT COVER SHEET", 14);
  y += 10;

  doc.setFont("times", "bold");
  doc.text("Title of Invention:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  const titleLines = wrapText(title);
  titleLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });
  y += 10;

  doc.setFont("times", "bold");
  doc.text("Inventor Information:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  doc.text(`Name: ${inventor.inventorName}`, MARGINS.left + 20, y);
  y += LINE_HEIGHT;
  doc.text(`Residence: ${inventor.residence}`, MARGINS.left + 20, y);
  y += LINE_HEIGHT;
  y += 10;

  doc.setFont("times", "bold");
  doc.text("Correspondence Address:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  const addressLines = wrapText(inventor.correspondenceAddress);
  addressLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });

  if (inventor.email) {
    y += 5;
    doc.text(`Email: ${inventor.email}`, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  }

  if (inventor.phone) {
    doc.text(`Phone: ${inventor.phone}`, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  }

  y += 15;

  doc.setFont("times", "bold");
  doc.text("Applicant claims small entity status:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  const entityType = inventor.entityStatus === "micro" ? "(Micro Entity)" :
                     inventor.entityStatus === "small" ? "(Small Entity)" :
                     "(Individual Inventor)";
  doc.text(`Yes ${entityType}`, MARGINS.left + 20, y);
  y += LINE_HEIGHT + 15;

  doc.setFont("times", "bold");
  doc.text("Date:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  doc.text(date, MARGINS.left + 20, y);
  y += LINE_HEIGHT + 20;

  // ========== PAGES 2-4: SPECIFICATION, CLAIMS, ABSTRACT ==========
  doc.addPage();
  y = MARGINS.top;

  // Title (centered, bold, uppercase)
  addCenteredHeader(title.toUpperCase(), 14);
  y += 5;

  // CROSS-REFERENCE TO RELATED APPLICATIONS
  addSectionTitle("CROSS-REFERENCE TO RELATED APPLICATIONS");
  addParagraph("Not applicable.");

  // STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH
  addSectionTitle("STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH");
  addParagraph("Not applicable.");

  // FIELD OF THE INVENTION
  addSectionTitle("FIELD OF THE INVENTION");
  addParagraph(usptoContent.fieldOfInvention || "This invention relates to technological innovations in the relevant industry.");

  // BACKGROUND OF THE INVENTION
  addSectionTitle("BACKGROUND OF THE INVENTION");
  
  if (usptoContent.background?.currentState) {
    addParagraph(usptoContent.background.currentState);
  }

  if (usptoContent.background?.problems && usptoContent.background.problems.length > 0) {
    addParagraph("Problems with current technology include:");
    usptoContent.background.problems.forEach((problem: string) => {
      addParagraph(`${problem}`, 20);
    });
  }

  if (usptoContent.background?.limitations && usptoContent.background.limitations.length > 0) {
    addParagraph("Limitations of prior art:");
    usptoContent.background.limitations.forEach((limitation: string) => {
      addParagraph(`${limitation}`, 20);
    });
  }

  if (usptoContent.background?.need) {
    addParagraph(usptoContent.background.need);
  }

  // BRIEF SUMMARY OF THE INVENTION
  addSectionTitle("BRIEF SUMMARY OF THE INVENTION");
  
  if (usptoContent.summary?.overview) {
    addParagraph(usptoContent.summary.overview);
  }

  if (usptoContent.summary?.keyFeatures && usptoContent.summary.keyFeatures.length > 0) {
    usptoContent.summary.keyFeatures.forEach((feature: string) => {
      addParagraph(feature);
    });
  }

  if (usptoContent.summary?.advantages) {
    addParagraph(usptoContent.summary.advantages);
  }

  // BRIEF DESCRIPTION OF THE DRAWINGS (if applicable)
  if (usptoContent.drawingDescriptions && usptoContent.drawingDescriptions.length > 0) {
    addSectionTitle("BRIEF DESCRIPTION OF THE DRAWINGS");
    usptoContent.drawingDescriptions.forEach((drawing: any) => {
      addParagraph(`FIG. ${drawing.figNumber}: ${drawing.description}`);
    });
  }

  // DETAILED DESCRIPTION OF THE INVENTION
  addSectionTitle("DETAILED DESCRIPTION OF THE INVENTION");
  
  if (usptoContent.detailedDescription && usptoContent.detailedDescription.length > 0) {
    usptoContent.detailedDescription.forEach((section: any) => {
      if (section.heading) {
        doc.setFont("times", "bold");
        addParagraph(`${section.heading}: `);
        doc.setFont("times", "normal");
      }
      if (section.content) {
        addParagraph(section.content);
      }
    });
  }

  // CLAIMS
  addSectionTitle("CLAIMS");
  
  if (usptoContent.claims && usptoContent.claims.length > 0) {
    usptoContent.claims.forEach((claim: string, index: number) => {
      // Format claim with claim number
      const claimText = `${index + 1}. ${claim}`;
      addParagraph(claimText);
    });
  }

  // ABSTRACT
  addSectionTitle("ABSTRACT");
  addParagraph(usptoContent.abstract || "Abstract of the invention.");

  // ========== PAGE 5: DECLARATION ==========
  doc.addPage();
  y = MARGINS.top;

  addCenteredHeader("INVENTOR DECLARATION", 14);
  y += 5;

  // Title (centered, bold)
  doc.setFont("times", "bold");
  const titleLinesDecl = wrapText(title.toUpperCase());
  titleLinesDecl.forEach(line => {
    checkPageBreak();
    doc.text(line, PAGE_WIDTH / 2, y, { align: "center" });
    y += LINE_HEIGHT;
  });
  y += 15;

  doc.setFont("times", "normal");

  const declarationText = `I hereby declare that I am the original, first, and sole inventor of the subject matter which is claimed and for which a patent is sought. I have reviewed and understand the contents of the accompanying specification, including the claims, drawings, and abstract describing the invention titled "${title}."

I acknowledge the duty to disclose information which is material to patentability as defined in 37 CFR §1.56, including any information that is inconsistent with the claims of patentability. I further understand that willfully false statements and the like are punishable by fine or imprisonment, or both, under 18 U.S.C. §1001, and may jeopardize the validity of any patent granted as a result of this application.

I hereby authorize the United States Patent and Trademark Office to communicate with me electronically and to use the contact information provided below for all correspondence related to this application.`;

  const declLines = wrapText(declarationText);
  declLines.forEach(line => {
    checkPageBreak();
    doc.text(line, MARGINS.left, y);
    y += LINE_HEIGHT;
  });

  y += 20;

  // Inventor signature block
  doc.setFont("times", "bold");
  doc.text(`Inventor: ${inventor.inventorName}`, MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  doc.text(`Mailing Address: ${inventor.correspondenceAddress}`, MARGINS.left, y);
  y += LINE_HEIGHT;

  if (inventor.email) {
    doc.text(`Email: ${inventor.email}`, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  if (inventor.phone) {
    doc.text(`Telephone: ${inventor.phone}`, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  y += 15;

  doc.text(`Signature: /${inventor.inventorName}/`, MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.text(`Date: ${date}`, MARGINS.left, y);
  y += LINE_HEIGHT + 20;

  doc.text("_".repeat(60), MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text(inventor.inventorName, MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("Inventor", MARGINS.left, y);

  return doc;
}
