import { jsPDF } from "jspdf";
import {
  initializeUSPTODocument,
  addCenteredHeader,
  wrapText,
  checkPageBreak,
  USPTO_CONSTANTS,
} from "./shared-utils";

export interface DrawingsFigure {
  number: number;
  title: string;
  description: string;
}

export interface DrawingsConfig {
  title: string;
  figures: DrawingsFigure[];
}

/**
 * Generate Drawings Description PDF
 * 
 * Lists and describes all figures that will be included in the patent application.
 * Note: Actual drawings must be prepared separately per 37 CFR 1.84
 * 
 * Structure:
 * - Title (centered)
 * - "BRIEF DESCRIPTION OF THE DRAWINGS" header (centered)
 * - One paragraph per figure: "FIG. X depicts [description]"
 * - Note about preparing actual drawings separately
 */
export function generateDrawingsDescription(config: DrawingsConfig): jsPDF {
  const doc = initializeUSPTODocument();
  let y = USPTO_CONSTANTS.MARGINS.top;
  
  const { title, figures } = config;
  
  // ========== TITLE ==========
  y = addCenteredHeader(doc, title.toUpperCase(), y, 14);
  y += 10;
  
  // ========== HEADER ==========
  y = addCenteredHeader(doc, "BRIEF DESCRIPTION OF THE DRAWINGS", y, 14);
  y += 5;
  
  // ========== FIGURE DESCRIPTIONS ==========
  figures.forEach((figure, index) => {
    y = checkPageBreak(doc, y, 40);
    
    // Format: "FIG. X - [Title]: [Description]"
    const figureText = `FIG. ${figure.number} - ${figure.title}: ${figure.description}`;
    
    // Wrap and render
    const lines = wrapText(doc, figureText);
    lines.forEach(line => {
      y = checkPageBreak(doc, y);
      doc.text(line, USPTO_CONSTANTS.MARGINS.left, y);
      y += USPTO_CONSTANTS.LINE_HEIGHT;
    });
    
    y += 5; // Spacing between figures
  });
  
  y += 15;
  
  // ========== NOTE ABOUT ACTUAL DRAWINGS ==========
  y = checkPageBreak(doc, y, 60);
  
  doc.setFont(USPTO_CONSTANTS.FONT, "italic");
  doc.setFontSize(11);
  
  const noteText = "Note: Actual patent drawings must be prepared separately as black and white line drawings meeting USPTO standards (37 CFR 1.84). Each figure should be on a separate sheet with proper margins, shading, and labeling. The drawings referenced above serve as a guide for the formal illustrations to be prepared by a patent illustrator.";
  
  const noteLines = wrapText(doc, noteText);
  noteLines.forEach(line => {
    y = checkPageBreak(doc, y);
    doc.text(line, USPTO_CONSTANTS.MARGINS.left, y);
    y += USPTO_CONSTANTS.LINE_HEIGHT;
  });
  
  // Reset formatting
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  
  y += 15;
  
  // ========== DRAWING REQUIREMENTS SUMMARY ==========
  y = checkPageBreak(doc, y, 100);
  
  doc.setFont(USPTO_CONSTANTS.FONT, "bold");
  doc.text("Drawing Requirements Summary:", USPTO_CONSTANTS.MARGINS.left, y);
  y += USPTO_CONSTANTS.LINE_HEIGHT + 5;
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  
  const requirements = [
    "• Black and white line drawings only (no color)",
    "• One figure per sheet (8.5\" × 11\" paper)",
    "• 1-inch margins on all sides",
    "• Clear labeling of all elements (use reference numerals)",
    "• Professional quality (consider hiring patent illustrator)",
    "• Consistent style across all figures",
    `• Total figures required: ${figures.length}`,
  ];
  
  requirements.forEach(req => {
    y = checkPageBreak(doc, y);
    doc.text(req, USPTO_CONSTANTS.MARGINS.left + 20, y);
    y += USPTO_CONSTANTS.LINE_HEIGHT + 2;
  });
  
  return doc;
}
