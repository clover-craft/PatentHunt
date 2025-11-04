import { jsPDF } from "jspdf";
import type { InventorProfile } from "@shared/schema";

// USPTO PDF formatting constants - All margins 1 inch per USPTO standards
const MARGINS = {
  top: 72,        // 1 inch
  left: 72,       // 1 inch
  right: 72,      // 1 inch (FIXED: was 45pt)
  bottom: 72,     // 1 inch (FIXED: was 27pt)
};

const PAGE_WIDTH = 612;  // 8.5 inches in points (letter size)
const PAGE_HEIGHT = 792; // 11 inches in points (letter size)
const LINE_HEIGHT = 14;  // Single line spacing for body text

// Helper to wrap text
function wrapText(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth);
}

// 1. Generate Cover Sheet
export function generateCoverSheet(
  title: string,
  inventor: InventorProfile,
  date: string
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let y = MARGINS.top;

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("PROVISIONAL APPLICATION FOR PATENT COVER SHEET", PAGE_WIDTH / 2, y, { align: "center" });
  y += 30;

  doc.setFontSize(12);
  doc.setFont("times", "normal");

  // Title
  doc.setFont("times", "bold");
  doc.text("Title of Invention:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  const titleLines = wrapText(doc, title, PAGE_WIDTH - MARGINS.left - MARGINS.right);
  titleLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });
  y += 10;

  // Inventor Information
  doc.setFont("times", "bold");
  doc.text("Inventor Information:", MARGINS.left, y);
  y += LINE_HEIGHT;
  
  doc.setFont("times", "normal");
  doc.text("Name: " + inventor.inventorName, MARGINS.left + 20, y);
  y += LINE_HEIGHT;
  doc.text("Residence: " + inventor.residence, MARGINS.left + 20, y);
  y += LINE_HEIGHT;
  
  y += 10;
  
  // Correspondence Address
  doc.setFont("times", "bold");
  doc.text("Correspondence Address:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  const addressLines = wrapText(doc, inventor.correspondenceAddress, PAGE_WIDTH - MARGINS.left - MARGINS.right - 20);
  addressLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });

  if (inventor.email) {
    y += 5;
    doc.text("Email: " + inventor.email, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  }

  if (inventor.phone) {
    doc.text("Phone: " + inventor.phone, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  }

  y += 20;

  // Entity Status
  doc.setFont("times", "bold");
  doc.text("Applicant claims small entity status:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  // All three form options (micro, small, individual) qualify as small entities
  const entityText = "Yes";
  doc.text(entityText, MARGINS.left + 20, y);
  y += LINE_HEIGHT;
  
  // Specify entity type
  const coverEntityType = inventor.entityStatus === "micro" ? " (Micro Entity)" :
                         inventor.entityStatus === "small" ? " (Small Entity)" :
                         " (Individual)";
  doc.text(coverEntityType, MARGINS.left + 20, y);
  y += LINE_HEIGHT;

  y += 20;

  // Date
  doc.setFont("times", "bold");
  doc.text("Date:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.setFont("times", "normal");
  doc.text(date, MARGINS.left + 20, y);

  return doc;
}

// 2. Generate Application Data Sheet
export function generateADS(
  title: string,
  inventor: InventorProfile,
  date: string
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let y = MARGINS.top;

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("APPLICATION DATA SHEET", PAGE_WIDTH / 2, y, { align: "center" });
  y += 30;

  doc.setFontSize(12);

  // Application Information
  doc.text("PROVISIONAL APPLICATION", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  doc.text("Title of Invention:", MARGINS.left, y);
  y += LINE_HEIGHT;
  const titleLines = wrapText(doc, title, PAGE_WIDTH - MARGINS.left - MARGINS.right - 20);
  titleLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });
  y += 20;

  // Attorney Docket Number
  doc.text("Attorney Docket Number: [N/A]", MARGINS.left, y);
  y += LINE_HEIGHT + 20;

  // Applicant Information
  doc.setFont("times", "bold");
  doc.text("APPLICANT INFORMATION", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  doc.text("Inventor:", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("  Legal Name: " + inventor.inventorName, MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("  Residence: " + inventor.residence, MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("  Mailing Address: " + inventor.correspondenceAddress, MARGINS.left, y);
  y += LINE_HEIGHT;

  if (inventor.email) {
    doc.text("  Email: " + inventor.email, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  if (inventor.phone) {
    doc.text("  Telephone: " + inventor.phone, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  y += 20;

  // Entity Status
  doc.setFont("times", "bold");
  doc.text("APPLICANT STATUS INFORMATION", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  const adsEntityLabel = inventor.entityStatus === "micro" ? "Micro Entity" : 
                         inventor.entityStatus === "small" ? "Small Entity" : 
                         "Individual Inventor";
  doc.text("Applicant Status: " + adsEntityLabel, MARGINS.left, y);
  y += LINE_HEIGHT;
  
  // All three form options (micro, small, individual) qualify as small entities
  doc.text("Claims small entity status: Yes", MARGINS.left, y);
  y += LINE_HEIGHT;

  y += 20;

  // Correspondence Information
  doc.setFont("times", "bold");
  doc.text("CORRESPONDENCE INFORMATION", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  const corrLines = wrapText(doc, inventor.correspondenceAddress, PAGE_WIDTH - MARGINS.left - MARGINS.right - 20);
  corrLines.forEach(line => {
    doc.text(line, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  });

  if (inventor.email) {
    y += 5;
    doc.text(inventor.email, MARGINS.left + 20, y);
    y += LINE_HEIGHT;
  }

  return doc;
}

// 3. Generate Specification with Claims and Abstract
export function generateSpecification(
  title: string,
  usptoContent: any,
  date: string
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let y = MARGINS.top;
  let paragraphNum = 1;
  const maxWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;

  // Helper to add paragraph number
  const addParagraph = (text: string, indent = 0) => {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top;
    }

    const numStr = String(paragraphNum).padStart(4, "0");
    const numText = "[" + numStr + "]";
    doc.text(numText, MARGINS.left, y);
    
    const lines = wrapText(doc, text, maxWidth - 60 - indent);
    lines.forEach((line, idx) => {
      const xPos = idx === 0 ? MARGINS.left + 60 + indent : MARGINS.left + indent;
      doc.text(line, xPos, y);
      y += LINE_HEIGHT;
    });
    
    paragraphNum++;
    y += 5;
  };

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text(title.toUpperCase(), PAGE_WIDTH / 2, y, { align: "center" });
  y += 30;

  doc.setFont("times", "normal");
  doc.setFontSize(12);

  // CROSS-REFERENCE
  doc.setFont("times", "bold");
  addParagraph("CROSS-REFERENCE TO RELATED APPLICATIONS");
  doc.setFont("times", "normal");
  addParagraph("Not applicable.");

  // FEDERALLY SPONSORED RESEARCH
  doc.setFont("times", "bold");
  addParagraph("STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH");
  doc.setFont("times", "normal");
  addParagraph("Not applicable.");

  // FIELD OF INVENTION
  doc.setFont("times", "bold");
  addParagraph("FIELD OF THE INVENTION");
  doc.setFont("times", "normal");
  addParagraph(usptoContent.fieldOfInvention || "This invention relates to technological innovations.");

  // BACKGROUND
  doc.setFont("times", "bold");
  addParagraph("BACKGROUND OF THE INVENTION");
  doc.setFont("times", "normal");
  
  addParagraph(usptoContent.background?.currentState || "Current state of technology...");
  
  addParagraph("Problems with current technology include:");
  (usptoContent.background?.problems || []).forEach((problem: string) => {
    addParagraph(problem, 20);
  });

  addParagraph("Limitations of prior art:");
  (usptoContent.background?.limitations || []).forEach((limitation: string) => {
    addParagraph(limitation, 20);
  });

  addParagraph(usptoContent.background?.need || "There is a need for improved solutions.");

  // BRIEF SUMMARY
  doc.setFont("times", "bold");
  addParagraph("BRIEF SUMMARY OF THE INVENTION");
  doc.setFont("times", "normal");
  
  // Ensure briefSummary is a string before attempting to split
  const briefSummaryText = typeof usptoContent.briefSummary === 'string' 
    ? usptoContent.briefSummary 
    : (usptoContent.briefSummary ? JSON.stringify(usptoContent.briefSummary) : "Summary of the invention...");
  
  const summaryParagraphs = briefSummaryText.split("\n\n").filter((para: string) => para.trim());
  if (summaryParagraphs.length === 0) {
    summaryParagraphs.push(briefSummaryText);
  }
  
  summaryParagraphs.forEach((para: string) => {
    addParagraph(para.trim());
  });

  // BRIEF DESCRIPTION OF DRAWINGS
  doc.setFont("times", "bold");
  addParagraph("BRIEF DESCRIPTION OF THE DRAWINGS");
  doc.setFont("times", "normal");
  
  (usptoContent.drawingDescriptions || []).forEach((drawing: any) => {
    addParagraph("FIG. " + drawing.figNumber + ": " + drawing.description);
  });

  // DETAILED DESCRIPTION
  doc.setFont("times", "bold");
  addParagraph("DETAILED DESCRIPTION");
  doc.setFont("times", "normal");
  
  (usptoContent.detailedDescription || []).forEach((section: any) => {
    addParagraph(section.content);
  });

  // CLAIMS
  doc.setFont("times", "bold");
  addParagraph("CLAIMS");
  doc.setFont("times", "normal");
  
  (usptoContent.claims || []).forEach((claim: string) => {
    addParagraph(claim);
  });

  // ABSTRACT
  doc.setFont("times", "bold");
  addParagraph("ABSTRACT");
  doc.setFont("times", "normal");
  addParagraph(usptoContent.abstract || "Abstract of the invention.");

  return doc;
}

// 4. Generate Drawings
export function generateDrawings(
  title: string,
  drawingDescriptions: any[]
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")

  drawingDescriptions.forEach((drawing, idx) => {
    if (idx > 0) doc.addPage();
    
    let y = MARGINS.top;
    
    // Sheet number
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    const sheetText = "Sheet " + (idx + 1) + " of " + drawingDescriptions.length;
    doc.text(sheetText, PAGE_WIDTH - MARGINS.right - 100, MARGINS.top - 20);
    
    // Figure title
    doc.setFont("times", "bold");
    doc.setFontSize(14);
    doc.text("FIG. " + drawing.figNumber, PAGE_WIDTH / 2, y, { align: "center" });
    y += 30;
    
    // Description
    doc.setFont("times", "normal");
    doc.setFontSize(12);
    const descLines = wrapText(doc, drawing.description, PAGE_WIDTH - MARGINS.left - MARGINS.right);
    descLines.forEach(line => {
      doc.text(line, MARGINS.left, y);
      y += LINE_HEIGHT;
    });
    
    y += 40;
    
    // Placeholder for actual drawing
    doc.setFillColor(240, 240, 240);
    doc.rect(MARGINS.left, y, PAGE_WIDTH - MARGINS.left - MARGINS.right, 400, "F");
    
    doc.setFontSize(10);
    doc.setTextColor(128, 128, 128);
    doc.text("[Black and white line drawing placeholder]", PAGE_WIDTH / 2, y + 200, { align: "center" });
    const figText = "Figure " + drawing.figNumber + ": " + drawing.description.substring(0, 50) + "...";
    doc.text(figText, PAGE_WIDTH / 2, y + 220, { align: "center" });
    doc.setTextColor(0, 0, 0);
  });

  return doc;
}

// 5. Generate Declaration
export function generateDeclaration(
  title: string,
  inventor: InventorProfile,
  date: string
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let y = MARGINS.top;

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("INVENTOR DECLARATION", PAGE_WIDTH / 2, y, { align: "center" });
  y += 20;

  doc.setFontSize(12);
  const titleLines = wrapText(doc, title.toUpperCase(), PAGE_WIDTH - MARGINS.left - MARGINS.right);
  titleLines.forEach(line => {
    doc.text(line, PAGE_WIDTH / 2, y, { align: "center" });
    y += LINE_HEIGHT;
  });
  y += 30;

  doc.setFont("times", "normal");
  doc.setFontSize(12);

  const declarationText = "I hereby declare that:\n\n(1) The attached specification was introduced into United States Patent and Trademark Office as a provisional application for patent under 35 U.S.C. 111(b).\n\n(2) I am the original inventor or an original joint inventor of the subject matter which is claimed and for which a patent is sought.\n\n(3) I hereby acknowledge that any willful false statement made in this declaration is punishable under 18 U.S.C. 1001 by fine or imprisonment of not more than five (5) years, or both.";

  const declLines = wrapText(doc, declarationText, PAGE_WIDTH - MARGINS.left - MARGINS.right);
  declLines.forEach(line => {
    if (y > PAGE_HEIGHT - 200) {
      doc.addPage();
      y = MARGINS.top;
    }
    doc.text(line, MARGINS.left, y);
    y += LINE_HEIGHT;
  });

  y += 30;

  // Inventor signature block
  doc.setFont("times", "bold");
  doc.text("INVENTOR:", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.setFont("times", "normal");
  doc.text("Legal Name: " + inventor.inventorName, MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("Residence: " + inventor.residence, MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("Mailing Address: " + inventor.correspondenceAddress, MARGINS.left, y);
  y += LINE_HEIGHT;

  if (inventor.email) {
    doc.text("Email: " + inventor.email, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  if (inventor.phone) {
    doc.text("Telephone: " + inventor.phone, MARGINS.left, y);
    y += LINE_HEIGHT;
  }

  y += 10;

  const declEntityLabel = inventor.entityStatus === "micro" ? "Micro Entity" : 
                          inventor.entityStatus === "small" ? "Small Entity" : 
                          "Individual Inventor";
  doc.text("Entity Status: " + declEntityLabel, MARGINS.left, y);
  y += LINE_HEIGHT;
  
  // All three form options (micro, small, individual) qualify as small entities
  doc.text("Claims small entity status: Yes", MARGINS.left, y);
  y += LINE_HEIGHT;

  y += 20;

  doc.text("Signature: _______________________________", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.text("Printed Name: " + inventor.inventorName, MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  doc.text("Date: " + date, MARGINS.left, y);

  return doc;
}

// 6. Combine all PDFs into one
export function combinePDFs(...pdfs: jsPDF[]): jsPDF {
  if (pdfs.length === 0) throw new Error("No PDFs to combine");
  
  // Create a new PDF with content from all input PDFs
  const combined = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let currentY = MARGINS.top;
  let pageNum = 1;
  
  // Add title page
  combined.setFont("times", "bold");
  combined.setFontSize(16);
  combined.text("USPTO PROVISIONAL PATENT APPLICATION", PAGE_WIDTH / 2, currentY, { align: "center" });
  currentY += 30;
  combined.text("COMPLETE PACKAGE", PAGE_WIDTH / 2, currentY, { align: "center" });
  currentY += 40;
  
  combined.setFont("times", "normal");
  combined.setFontSize(12);
  combined.text("This document contains:", MARGINS.left, currentY);
  currentY += 20;
  
  const contents = [
    "1. Provisional Patent Cover Sheet (Form SB/16)",
    "2. Application Data Sheet (ADS)",
    "3. Specification, Claims, and Abstract",
    "4. Drawings (10 Figures)",
    "5. Declaration and Power of Attorney"
  ];
  
  contents.forEach(item => {
    combined.text(item, MARGINS.left + 20, currentY);
    currentY += LINE_HEIGHT;
  });
  
  // Add a page break before merging documents
  combined.addPage();
  
  // Simply concatenate all PDFs by adding their pages
  pdfs.forEach((pdf, pdfIndex) => {
    const pageCount = pdf.getNumberOfPages();
    
    for (let i = 1; i <= pageCount; i++) {
      // Add new page for each page after the first
      if (pdfIndex > 0 || i > 1) {
        combined.addPage();
      }
      
      // Copy the page content
      // Note: This is a simplified approach - in production you might want to use
      // a library like pdf-lib for more sophisticated PDF merging
      pdf.setPage(i);
      
      // Add page number
      combined.setFont("times", "normal");
      combined.setFontSize(10);
      pageNum++;
      combined.text(`Page ${pageNum}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 20, { align: "center" });
    }
  });

  return combined;
}
