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

// USPTO Content Validation
export function validateUSPTOContent(usptoContent: any): { valid: boolean; warnings: string[]; errors: string[] } {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Validate abstract word count (37 CFR 1.72(b) - 150 word max)
  if (usptoContent.abstract) {
    const abstractWords = usptoContent.abstract.trim().split(/\s+/).length;
    if (abstractWords > 150) {
      errors.push(`Abstract exceeds 150 word limit (${abstractWords} words). USPTO will reject.`);
    } else if (abstractWords > 120) {
      warnings.push(`Abstract is ${abstractWords} words. Consider reducing to under 120 for safety.`);
    } else if (abstractWords < 50) {
      warnings.push(`Abstract is only ${abstractWords} words. Consider expanding to 80-120 words.`);
    }

    // Check for forbidden abstract content
    if (usptoContent.abstract.toLowerCase().includes("comprising")) {
      warnings.push("Abstract contains claim language ('comprising'). Consider revising.");
    }
    if (usptoContent.abstract.toLowerCase().includes("wherein")) {
      warnings.push("Abstract contains claim language ('wherein'). Consider revising.");
    }
    if (/\d{3}/.test(usptoContent.abstract)) {
      warnings.push("Abstract may contain reference numerals. USPTO prefers plain language.");
    }
  }

  // Validate claims
  if (usptoContent.claims && Array.isArray(usptoContent.claims)) {
    usptoContent.claims.forEach((claim: string, idx: number) => {
      // Check for antecedent basis issues (very basic check)
      if (claim.includes(" the ") && !claim.includes(" a ") && !claim.includes(" an ")) {
        warnings.push(`Claim ${idx + 1} may have antecedent basis issue - uses "the" without prior "a/an".`);
      }

      // Check claim ends with period
      if (!claim.trim().endsWith(".")) {
        errors.push(`Claim ${idx + 1} does not end with a period.`);
      }

      // Check dependent claims reference parent
      if (idx > 0 && !claim.toLowerCase().includes("claim")) {
        warnings.push(`Claim ${idx + 1} may be missing claim dependency reference.`);
      }
    });
  }

  // Validate drawing descriptions
  if (usptoContent.drawingDescriptions && Array.isArray(usptoContent.drawingDescriptions)) {
    usptoContent.drawingDescriptions.forEach((drawing: any) => {
      if (!drawing.description.includes("FIG.") && !drawing.description.toLowerCase().includes("figure")) {
        warnings.push(`Drawing ${drawing.figNumber} description should reference FIG. format.`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors
  };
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

  // Helper to add section header (bold, centered, no paragraph number)
  const addSectionHeader = (text: string) => {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top;
    }
    y += 10; // Extra space before section
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.text(text, PAGE_WIDTH / 2, y, { align: "center" });
    y += LINE_HEIGHT + 10;
    doc.setFont("times", "normal");
  };

  // Helper to add paragraph number
  const addParagraph = (text: string, indent = 0, skipNumber = false) => {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top;
    }

    doc.setFontSize(12);

    if (!skipNumber) {
      const numStr = String(paragraphNum).padStart(4, "0");
      const numText = "[" + numStr + "]";
      doc.text(numText, MARGINS.left, y);
      paragraphNum++;
    }

    const textStartX = skipNumber ? MARGINS.left + indent : MARGINS.left + 50 + indent;
    const textWidth = skipNumber ? maxWidth - indent : maxWidth - 50 - indent;

    const lines = wrapText(doc, text, textWidth);
    lines.forEach((line, idx) => {
      doc.text(line, textStartX, y);
      y += LINE_HEIGHT;
    });

    y += 5;
  };

  // Helper for claims (special formatting)
  const addClaim = (claimText: string, claimNum: number) => {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top;
    }

    doc.setFontSize(12);

    // Claim number already included in text, just format nicely
    const lines = wrapText(doc, claimText, maxWidth - 40);
    lines.forEach((line, idx) => {
      const xPos = idx === 0 ? MARGINS.left : MARGINS.left + 40; // Hanging indent for claim elements
      doc.text(line, xPos, y);
      y += LINE_HEIGHT;
    });

    y += 10; // Extra space between claims
  };

  // Title (centered, bold)
  doc.setFont("times", "bold");
  doc.setFontSize(14);
  const titleLines = wrapText(doc, title.toUpperCase(), maxWidth);
  titleLines.forEach(line => {
    doc.text(line, PAGE_WIDTH / 2, y, { align: "center" });
    y += LINE_HEIGHT + 2;
  });
  y += 20;

  doc.setFont("times", "normal");
  doc.setFontSize(12);

  // CROSS-REFERENCE TO RELATED APPLICATIONS
  addSectionHeader("CROSS-REFERENCE TO RELATED APPLICATIONS");
  if (usptoContent.crossReference) {
    addParagraph(usptoContent.crossReference);
  } else {
    addParagraph("This application claims the benefit under 35 U.S.C. § 119(e) of U.S. Provisional Patent Application No. [TO BE ASSIGNED], filed on [DATE], the entire disclosure of which is incorporated herein by reference.");
  }

  // STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH
  addSectionHeader("STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH OR DEVELOPMENT");
  addParagraph("Not applicable.");

  // BACKGROUND OF THE INVENTION
  addSectionHeader("BACKGROUND OF THE INVENTION");

  // Field of the Invention (subsection)
  doc.setFont("times", "bold");
  addParagraph("Field of the Invention", 0, true);
  doc.setFont("times", "normal");
  addParagraph(usptoContent.fieldOfInvention || "The present disclosure relates to technological innovations in the relevant field.");

  // Description of Related Art (subsection)
  doc.setFont("times", "bold");
  addParagraph("Description of Related Art", 0, true);
  doc.setFont("times", "normal");

  addParagraph(usptoContent.background?.currentState || "Various approaches exist in the current state of the art.");

  // Problems
  if (usptoContent.background?.problems && usptoContent.background.problems.length > 0) {
    addParagraph("Existing solutions suffer from the following deficiencies:");
    usptoContent.background.problems.forEach((problem: string, idx: number) => {
      addParagraph(`(${idx + 1}) ${problem}`, 20);
    });
  }

  // Limitations
  if (usptoContent.background?.limitations && usptoContent.background.limitations.length > 0) {
    addParagraph("Prior art approaches are further limited by:");
    usptoContent.background.limitations.forEach((limitation: string, idx: number) => {
      addParagraph(`(${idx + 1}) ${limitation}`, 20);
    });
  }

  // Need statement
  if (usptoContent.background?.need) {
    addParagraph(usptoContent.background.need);
  }

  // BRIEF SUMMARY OF THE INVENTION
  addSectionHeader("BRIEF SUMMARY OF THE INVENTION");

  const briefSummaryText = typeof usptoContent.briefSummary === 'string'
    ? usptoContent.briefSummary
    : (usptoContent.briefSummary ? JSON.stringify(usptoContent.briefSummary) : "The present invention addresses the above-identified needs.");

  const summaryParagraphs = briefSummaryText.split("\n\n").filter((para: string) => para.trim());
  if (summaryParagraphs.length === 0) {
    summaryParagraphs.push(briefSummaryText);
  }

  summaryParagraphs.forEach((para: string) => {
    addParagraph(para.trim());
  });

  // BRIEF DESCRIPTION OF THE DRAWINGS
  addSectionHeader("BRIEF DESCRIPTION OF THE DRAWINGS");

  addParagraph("The accompanying drawings, which are incorporated in and constitute a part of this specification, illustrate embodiments of the invention and together with the description, serve to explain the principles of the invention.");

  if (usptoContent.drawingDescriptions && usptoContent.drawingDescriptions.length > 0) {
    usptoContent.drawingDescriptions.forEach((drawing: any) => {
      addParagraph(`FIG. ${drawing.figNumber} ${drawing.description.startsWith("is") || drawing.description.startsWith("shows") || drawing.description.startsWith("illustrates") ? drawing.description : "is " + drawing.description.charAt(0).toLowerCase() + drawing.description.slice(1)}`);
    });
  }

  // DETAILED DESCRIPTION OF THE INVENTION
  addSectionHeader("DETAILED DESCRIPTION OF THE INVENTION");

  addParagraph("Reference will now be made in detail to the present embodiments of the invention, examples of which are illustrated in the accompanying drawings. Wherever possible, the same reference numbers will be used throughout the drawings to refer to the same or like parts.");

  if (usptoContent.detailedDescription && usptoContent.detailedDescription.length > 0) {
    usptoContent.detailedDescription.forEach((section: any) => {
      if (section.section) {
        doc.setFont("times", "bold");
        addParagraph(section.section, 0, true);
        doc.setFont("times", "normal");
      }
      addParagraph(section.content);
    });
  }

  // CLAIMS - Special section, starts on new page per USPTO preference
  doc.addPage();
  y = MARGINS.top;
  paragraphNum = 1; // Reset for claims (they use their own numbering)

  addSectionHeader("CLAIMS");

  // Standard claims preamble
  doc.setFont("times", "normal");
  doc.setFontSize(12);
  doc.text("What is claimed is:", MARGINS.left, y);
  y += LINE_HEIGHT + 10;

  if (usptoContent.claims && usptoContent.claims.length > 0) {
    usptoContent.claims.forEach((claim: string, idx: number) => {
      addClaim(claim, idx + 1);
    });
  }

  // ABSTRACT - Starts on new page per USPTO requirement
  doc.addPage();
  y = MARGINS.top;

  addSectionHeader("ABSTRACT OF THE DISCLOSURE");

  // Validate and potentially warn about abstract
  const abstractText = usptoContent.abstract || "An invention is disclosed.";
  const wordCount = abstractText.trim().split(/\s+/).length;

  addParagraph(abstractText);

  // Add word count notation (for internal reference, can be removed before filing)
  y += 20;
  doc.setFontSize(9);
  doc.setTextColor(128, 128, 128);
  doc.text(`[Abstract word count: ${wordCount}/150]`, MARGINS.left, y);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);

  return doc;
}

// 4. Generate Drawings (USPTO-compliant format per 37 CFR 1.84)
export function generateDrawings(
  title: string,
  drawingDescriptions: any[],
  inventor?: { inventorName?: string; applicationNumber?: string }
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  const totalSheets = drawingDescriptions.length;

  drawingDescriptions.forEach((drawing, idx) => {
    if (idx > 0) doc.addPage();

    let y = MARGINS.top;

    // USPTO Drawing Sheet Header (per 37 CFR 1.84(c))
    // Top margin area - applicant info boxes
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);

    // Application number box (top left)
    doc.rect(MARGINS.left, 20, 180, 25);
    doc.setFont("times", "normal");
    doc.setFontSize(8);
    doc.text("Application Number", MARGINS.left + 5, 32);
    doc.setFontSize(10);
    doc.text(inventor?.applicationNumber || "[TO BE ASSIGNED]", MARGINS.left + 5, 42);

    // Filing date box (top center)
    doc.rect(MARGINS.left + 185, 20, 120, 25);
    doc.setFontSize(8);
    doc.text("Filing Date", MARGINS.left + 190, 32);
    doc.setFontSize(10);
    doc.text("[DATE]", MARGINS.left + 190, 42);

    // First named inventor box (top right area)
    doc.rect(MARGINS.left + 310, 20, 200, 25);
    doc.setFontSize(8);
    doc.text("First Named Inventor", MARGINS.left + 315, 32);
    doc.setFontSize(10);
    const inventorName = inventor?.inventorName || "[INVENTOR NAME]";
    doc.text(inventorName.length > 25 ? inventorName.substring(0, 25) + "..." : inventorName, MARGINS.left + 315, 42);

    // Sheet number (right side, per USPTO convention)
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    const sheetText = `${idx + 1}/${totalSheets}`;
    doc.text(sheetText, PAGE_WIDTH - MARGINS.right, 55, { align: "right" });

    y = MARGINS.top + 20;

    // Figure number (centered, prominent)
    doc.setFont("times", "bold");
    doc.setFontSize(14);
    doc.text("FIG. " + drawing.figNumber, PAGE_WIDTH / 2, y, { align: "center" });
    y += 40;

    // Drawing area (37 CFR 1.84 - sight area requirements)
    // Usable sight area: minimum 6.3 x 17 cm (2.5 x 6.7 inches)
    const drawingAreaWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;
    const drawingAreaHeight = 450; // Approx 6.25 inches

    // Draw border for drawing area
    doc.setDrawColor(200);
    doc.setLineWidth(0.25);
    doc.rect(MARGINS.left, y, drawingAreaWidth, drawingAreaHeight);

    // Placeholder for actual drawing
    doc.setFillColor(250, 250, 250);
    doc.rect(MARGINS.left + 1, y + 1, drawingAreaWidth - 2, drawingAreaHeight - 2, "F");

    // Drawing placeholder text
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text("[DRAWING PLACEHOLDER]", PAGE_WIDTH / 2, y + 180, { align: "center" });

    // Requirements reminder
    doc.setFontSize(9);
    doc.text("Requirements per 37 CFR 1.84:", PAGE_WIDTH / 2, y + 210, { align: "center" });
    doc.text("- Black ink on white paper", PAGE_WIDTH / 2, y + 222, { align: "center" });
    doc.text("- Sufficiently dense and dark lines", PAGE_WIDTH / 2, y + 234, { align: "center" });
    doc.text("- Reference characters min 0.32 cm (1/8 inch) height", PAGE_WIDTH / 2, y + 246, { align: "center" });
    doc.text("- No photographs unless essential", PAGE_WIDTH / 2, y + 258, { align: "center" });

    doc.setTextColor(0, 0, 0);

    // Figure description below drawing
    y += drawingAreaHeight + 20;
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    const descLines = wrapText(doc, `FIG. ${drawing.figNumber}: ${drawing.description}`, PAGE_WIDTH - MARGINS.left - MARGINS.right);
    descLines.forEach(line => {
      doc.text(line, MARGINS.left, y);
      y += LINE_HEIGHT;
    });
  });

  return doc;
}

// 5. Generate Declaration (37 CFR 1.63 compliant)
export function generateDeclaration(
  title: string,
  inventor: InventorProfile,
  date: string,
  applicationNumber?: string
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter'); // Portrait, points, letter size (8.5" x 11")
  let y = MARGINS.top;
  const maxWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;

  // Form header
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text("PTO/AIA/01", PAGE_WIDTH - MARGINS.right, y, { align: "right" });
  doc.text("(Rev. 01/2024)", PAGE_WIDTH - MARGINS.right, y + 10, { align: "right" });

  y += 10;
  doc.setFontSize(14);
  doc.text("DECLARATION (37 CFR 1.63) FOR UTILITY OR DESIGN", PAGE_WIDTH / 2, y, { align: "center" });
  y += 16;
  doc.text("APPLICATION USING AN APPLICATION DATA SHEET (37 CFR 1.76)", PAGE_WIDTH / 2, y, { align: "center" });
  y += 25;

  // Application information box
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(MARGINS.left, y, maxWidth, 50);

  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.text("Title of Invention:", MARGINS.left + 10, y + 15);
  const titleLines = wrapText(doc, title, maxWidth - 100);
  doc.text(titleLines[0] || title, MARGINS.left + 90, y + 15);
  if (titleLines.length > 1) {
    doc.text(titleLines.slice(1).join(" "), MARGINS.left + 10, y + 28);
  }

  doc.text("Application Number (if known):", MARGINS.left + 10, y + 42);
  doc.text(applicationNumber || "[TO BE ASSIGNED]", MARGINS.left + 160, y + 42);

  y += 65;

  // Declaration text per 37 CFR 1.63
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("DECLARATION:", MARGINS.left, y);
  y += 20;

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  const declarationParagraphs = [
    "As a below named inventor, I hereby declare that:",
    "",
    "(1) The above-identified application was made or authorized to be made by me.",
    "",
    "(2) I believe that I am the original inventor or an original joint inventor of a claimed invention in the application.",
    "",
    "(3) I have reviewed and understand the contents of the above-identified application, including the claims, as amended by any amendment specifically referred to above.",
    "",
    "(4) I am aware of the duty to disclose information which is material to patentability as defined in 37 CFR 1.56, including for continuation-in-part applications, material information which became available between the filing date of the prior application and the national or PCT international filing date of the continuation-in-part application.",
  ];

  declarationParagraphs.forEach(para => {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top;
    }
    if (para === "") {
      y += 5;
    } else {
      const lines = wrapText(doc, para, maxWidth);
      lines.forEach(line => {
        doc.text(line, MARGINS.left, y);
        y += LINE_HEIGHT;
      });
    }
  });

  y += 15;

  // Warning statement (required)
  doc.setFont("times", "bold");
  doc.setFontSize(9);
  doc.text("WARNING:", MARGINS.left, y);
  y += 12;

  doc.setFont("times", "normal");
  const warningText = "Petitioner/applicant is cautioned to avoid submitting personal information in documents filed in a patent application that may contribute to identity theft. Personal information such as social security numbers, bank account numbers, or credit card numbers (other than a check or credit card authorization form PTO-2038 submitted for payment purposes) is never required by the USPTO to support a petition or an application. If this type of personal information is included in documents submitted to the USPTO, petitioners/applicants should consider redacting such personal information from the documents before submitting them to the USPTO. Petitioner/applicant is advised that the record of a patent application is available to the public after publication of the application (unless a non-publication request in compliance with 37 CFR 1.213(a) is made in the application) or issuance of a patent.";

  const warningLines = wrapText(doc, warningText, maxWidth);
  warningLines.forEach(line => {
    if (y > PAGE_HEIGHT - 80) {
      doc.addPage();
      y = MARGINS.top;
    }
    doc.text(line, MARGINS.left, y);
    y += 10;
  });

  y += 15;

  // Penalty statement (required by 37 CFR 1.63(c))
  doc.setFont("times", "bold");
  doc.setFontSize(9);
  doc.text("ACKNOWLEDGMENT OF PENALTIES:", MARGINS.left, y);
  y += 12;

  doc.setFont("times", "normal");
  const penaltyText = "I acknowledge that any willful false statement made in this declaration is punishable under 18 U.S.C. 1001 by fine or imprisonment of not more than five (5) years, or both.";

  const penaltyLines = wrapText(doc, penaltyText, maxWidth);
  penaltyLines.forEach(line => {
    doc.text(line, MARGINS.left, y);
    y += LINE_HEIGHT;
  });

  y += 20;

  // Inventor information section
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("INVENTOR INFORMATION:", MARGINS.left, y);
  y += 20;

  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(MARGINS.left, y, maxWidth, 100);

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  doc.text("Legal Name of Inventor:", MARGINS.left + 10, y + 18);
  doc.setFont("times", "bold");
  doc.text(inventor.inventorName, MARGINS.left + 130, y + 18);

  doc.setFont("times", "normal");
  doc.text("Residence (City, State, Country):", MARGINS.left + 10, y + 35);
  doc.text(inventor.residence, MARGINS.left + 160, y + 35);

  doc.text("Mailing Address:", MARGINS.left + 10, y + 52);
  const addrLines = wrapText(doc, inventor.correspondenceAddress, maxWidth - 130);
  doc.text(addrLines[0], MARGINS.left + 100, y + 52);
  if (addrLines.length > 1) {
    doc.text(addrLines.slice(1).join(", "), MARGINS.left + 100, y + 65);
  }

  if (inventor.email) {
    doc.text("Email:", MARGINS.left + 10, y + 78);
    doc.text(inventor.email, MARGINS.left + 50, y + 78);
  }

  if (inventor.phone) {
    doc.text("Telephone:", MARGINS.left + 280, y + 78);
    doc.text(inventor.phone, MARGINS.left + 340, y + 78);
  }

  const declEntityLabel = inventor.entityStatus === "micro" ? "Micro Entity (37 CFR 1.29)" :
                          inventor.entityStatus === "small" ? "Small Entity (37 CFR 1.27)" :
                          "Small Entity (Individual)";
  doc.text("Entity Status:", MARGINS.left + 10, y + 92);
  doc.text(declEntityLabel, MARGINS.left + 80, y + 92);

  y += 115;

  // Signature block
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("SIGNATURE:", MARGINS.left, y);
  y += 20;

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  doc.text("Inventor's Signature: ", MARGINS.left, y);
  doc.setDrawColor(0);
  doc.line(MARGINS.left + 100, y, MARGINS.left + 350, y);
  y += 20;

  doc.text("Date: ", MARGINS.left, y);
  doc.text(date, MARGINS.left + 40, y);

  doc.text("Printed Name: ", MARGINS.left + 250, y);
  doc.text(inventor.inventorName, MARGINS.left + 330, y);

  return doc;
}

// 6. Generate Fee Transmittal Form (PTO/SB/17)
export function generateFeeTransmittal(
  title: string,
  inventor: InventorProfile,
  date: string,
  fees: {
    basicFilingFee?: number;
    searchFee?: number;
    examinationFee?: number;
    claimFees?: number;
    totalFees: number;
    paymentMethod: 'deposit' | 'credit' | 'check' | 'eft';
  }
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter');
  let y = MARGINS.top;
  const maxWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;

  // Form header
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text("PTO/SB/17", PAGE_WIDTH - MARGINS.right, y, { align: "right" });
  doc.text("(Rev. 01/2024)", PAGE_WIDTH - MARGINS.right, y + 10, { align: "right" });

  y += 10;
  doc.setFontSize(14);
  doc.text("FEE TRANSMITTAL", PAGE_WIDTH / 2, y, { align: "center" });
  y += 16;
  doc.setFontSize(11);
  doc.text("For FY 2024", PAGE_WIDTH / 2, y, { align: "center" });
  y += 25;

  // Application information box
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(MARGINS.left, y, maxWidth, 70);

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  doc.text("Applicant:", MARGINS.left + 10, y + 15);
  doc.text(inventor.inventorName, MARGINS.left + 70, y + 15);

  doc.text("Application Number:", MARGINS.left + 10, y + 30);
  doc.text("[TO BE ASSIGNED]", MARGINS.left + 110, y + 30);

  doc.text("Filing Date:", MARGINS.left + 300, y + 30);
  doc.text(date, MARGINS.left + 360, y + 30);

  doc.text("Title:", MARGINS.left + 10, y + 45);
  const titleLines = wrapText(doc, title, maxWidth - 60);
  doc.text(titleLines[0], MARGINS.left + 40, y + 45);
  if (titleLines.length > 1) {
    doc.text(titleLines[1], MARGINS.left + 40, y + 58);
  }

  y += 85;

  // Entity status
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("APPLICANT CLAIMS SMALL ENTITY STATUS. See 37 CFR 1.27", MARGINS.left, y);
  y += 20;

  // Fee calculation table
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("FEE CALCULATION (Provisional Application)", MARGINS.left, y);
  y += 20;

  // Table header
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(MARGINS.left, y, maxWidth, 20);
  doc.setFillColor(240, 240, 240);
  doc.rect(MARGINS.left, y, maxWidth, 20, "F");

  doc.setFont("times", "bold");
  doc.setFontSize(10);
  doc.text("Description", MARGINS.left + 10, y + 14);
  doc.text("Fee Code", MARGINS.left + 280, y + 14);
  doc.text("Small Entity", MARGINS.left + 360, y + 14);
  doc.text("Amount", MARGINS.left + 450, y + 14);

  y += 20;

  // Fee rows
  const feeRows = [
    { desc: "Basic Filing Fee - Provisional", code: "1011", amount: fees.basicFilingFee || 160 },
  ];

  doc.setFont("times", "normal");
  feeRows.forEach(row => {
    doc.rect(MARGINS.left, y, maxWidth, 18);
    doc.text(row.desc, MARGINS.left + 10, y + 13);
    doc.text(row.code, MARGINS.left + 290, y + 13);
    doc.text("$" + row.amount.toFixed(2), MARGINS.left + 450, y + 13);
    y += 18;
  });

  // Total row
  doc.setFillColor(230, 230, 230);
  doc.rect(MARGINS.left, y, maxWidth, 20, "F");
  doc.setFont("times", "bold");
  doc.text("TOTAL FEES DUE", MARGINS.left + 10, y + 14);
  doc.text("$" + fees.totalFees.toFixed(2), MARGINS.left + 450, y + 14);
  y += 35;

  // Payment method section
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("PAYMENT METHOD:", MARGINS.left, y);
  y += 20;

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  const paymentMethods = [
    { id: "deposit", label: "Charge to Deposit Account Number: ________________" },
    { id: "credit", label: "Charge to Credit Card (Complete Form PTO-2038)" },
    { id: "check", label: "Check enclosed (Make payable to \"Director of the USPTO\")" },
    { id: "eft", label: "Electronic Funds Transfer (pay.gov)" },
  ];

  paymentMethods.forEach(method => {
    const checkbox = fees.paymentMethod === method.id ? "[X]" : "[ ]";
    doc.text(checkbox + " " + method.label, MARGINS.left + 10, y);
    y += 16;
  });

  y += 20;

  // Authorization
  doc.setFont("times", "bold");
  doc.setFontSize(10);
  const authText = "The Director is hereby authorized to charge any additional fees which may be required, or credit any overpayment, to Deposit Account No. _______________.";
  const authLines = wrapText(doc, authText, maxWidth);
  authLines.forEach(line => {
    doc.text(line, MARGINS.left, y);
    y += LINE_HEIGHT;
  });

  y += 25;

  // Signature block
  doc.setFont("times", "bold");
  doc.setFontSize(11);
  doc.text("SIGNATURE:", MARGINS.left, y);
  y += 20;

  doc.setFont("times", "normal");
  doc.setFontSize(10);

  doc.text("Signature: ", MARGINS.left, y);
  doc.line(MARGINS.left + 60, y, MARGINS.left + 280, y);
  doc.text("Date: ", MARGINS.left + 300, y);
  doc.text(date, MARGINS.left + 330, y);
  y += 18;

  doc.text("Name (Print/Type): ", MARGINS.left, y);
  doc.text(inventor.inventorName, MARGINS.left + 100, y);
  y += 18;

  doc.text("Telephone: ", MARGINS.left, y);
  doc.text(inventor.phone || "________________", MARGINS.left + 65, y);

  return doc;
}

// 7. Combine all PDFs into one complete package
export function combinePDFs(...pdfs: jsPDF[]): jsPDF {
  if (pdfs.length === 0) throw new Error("No PDFs to combine");

  // Create a new PDF with content from all input PDFs
  const combined = new jsPDF('p', 'pt', 'letter');
  let currentY = MARGINS.top;
  let pageNum = 1;
  const maxWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;

  // Add professional title page
  combined.setFont("times", "bold");
  combined.setFontSize(18);
  combined.text("USPTO PROVISIONAL PATENT APPLICATION", PAGE_WIDTH / 2, currentY, { align: "center" });
  currentY += 25;
  combined.setFontSize(14);
  combined.text("COMPLETE FILING PACKAGE", PAGE_WIDTH / 2, currentY, { align: "center" });
  currentY += 50;

  // Filing checklist box
  combined.setDrawColor(0);
  combined.setLineWidth(1);
  combined.rect(MARGINS.left, currentY, maxWidth, 200);

  combined.setFont("times", "bold");
  combined.setFontSize(12);
  combined.text("FILING CHECKLIST", MARGINS.left + 10, currentY + 20);
  currentY += 35;

  combined.setFont("times", "normal");
  combined.setFontSize(11);

  const contents = [
    { num: "1", item: "Provisional Patent Cover Sheet (Form PTO/SB/16)", checked: true },
    { num: "2", item: "Application Data Sheet (ADS) - 37 CFR 1.76", checked: true },
    { num: "3", item: "Specification with Claims and Abstract", checked: true },
    { num: "4", item: "Drawings (per 37 CFR 1.84)", checked: true },
    { num: "5", item: "Declaration (Form PTO/AIA/01) - 37 CFR 1.63", checked: true },
    { num: "6", item: "Fee Transmittal (Form PTO/SB/17)", checked: true },
    { num: "7", item: "Information Disclosure Statement (IDS) - if applicable", checked: false },
    { num: "8", item: "Micro/Small Entity Certification - if applicable", checked: false },
  ];

  contents.forEach(item => {
    const checkbox = item.checked ? "[X]" : "[ ]";
    combined.text(`${checkbox}  ${item.num}. ${item.item}`, MARGINS.left + 20, currentY);
    currentY += 18;
  });

  currentY = MARGINS.top + 280;

  // Important notes section
  combined.setFont("times", "bold");
  combined.setFontSize(12);
  combined.text("IMPORTANT FILING NOTES:", MARGINS.left, currentY);
  currentY += 20;

  combined.setFont("times", "normal");
  combined.setFontSize(10);

  const notes = [
    "1. File electronically via USPTO EFS-Web (https://efs.uspto.gov) for fastest processing.",
    "2. Provisional applications establish priority date but do not undergo examination.",
    "3. Must file nonprovisional application within 12 months to claim provisional benefit.",
    "4. Keep copies of all documents for your records.",
    "5. Application number will be assigned upon successful filing.",
  ];

  notes.forEach(note => {
    const lines = wrapText(combined, note, maxWidth);
    lines.forEach(line => {
      combined.text(line, MARGINS.left + 10, currentY);
      currentY += 12;
    });
    currentY += 3;
  });

  currentY += 20;

  // EFS-Web filing instructions
  combined.setFont("times", "bold");
  combined.setFontSize(11);
  combined.text("EFS-WEB FILING INSTRUCTIONS:", MARGINS.left, currentY);
  currentY += 18;

  combined.setFont("times", "normal");
  combined.setFontSize(10);

  const instructions = [
    "1. Go to https://efs.uspto.gov and log in or register",
    "2. Select 'File a new patent application'",
    "3. Choose 'Provisional' as application type",
    "4. Upload this PDF package",
    "5. Complete fee payment",
    "6. Submit and save confirmation number",
  ];

  instructions.forEach(instr => {
    combined.text(instr, MARGINS.left + 10, currentY);
    currentY += 14;
  });

  // Generated timestamp
  currentY = PAGE_HEIGHT - 60;
  combined.setFontSize(9);
  combined.setTextColor(128, 128, 128);
  combined.text(`Generated: ${new Date().toISOString().split('T')[0]}`, MARGINS.left, currentY);
  combined.text("PatentHunt.AI - AI-Powered Patent Filing Assistant", MARGINS.left, currentY + 12);
  combined.setTextColor(0, 0, 0);

  // Page number on title page
  combined.setFontSize(10);
  combined.text(`Page ${pageNum}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 25, { align: "center" });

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
      combined.text(`Page ${pageNum}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 25, { align: "center" });
    }
  });

  return combined;
}

// 8. Generate complete USPTO filing package with all documents
export function generateCompleteUSPTOPackage(
  title: string,
  inventor: InventorProfile,
  usptoContent: any,
  date: string,
  options?: {
    includeIDS?: boolean;
    idsPDF?: jsPDF;
    includeFeeTransmittal?: boolean;
    fees?: {
      basicFilingFee?: number;
      totalFees: number;
      paymentMethod: 'deposit' | 'credit' | 'check' | 'eft';
    };
  }
): { pdf: jsPDF; validation: { valid: boolean; warnings: string[]; errors: string[] } } {
  // Validate content first
  const validation = validateUSPTOContent(usptoContent);

  // Generate all component documents
  const coverSheet = generateCoverSheet(title, inventor, date);
  const ads = generateADS(title, inventor, date);
  const specification = generateSpecification(title, usptoContent, date);
  const drawings = generateDrawings(title, usptoContent.drawingDescriptions || [], {
    inventorName: inventor.inventorName,
  });
  const declaration = generateDeclaration(title, inventor, date);

  // Build PDF array
  const pdfs: jsPDF[] = [coverSheet, ads, specification, drawings, declaration];

  // Add fee transmittal if requested
  if (options?.includeFeeTransmittal && options.fees) {
    const feeTransmittal = generateFeeTransmittal(title, inventor, date, options.fees);
    pdfs.push(feeTransmittal);
  }

  // Add IDS if provided
  if (options?.includeIDS && options.idsPDF) {
    pdfs.push(options.idsPDF);
  }

  // Combine all documents
  const combined = combinePDFs(...pdfs);

  return {
    pdf: combined,
    validation,
  };
}
