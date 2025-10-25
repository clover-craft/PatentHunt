import { jsPDF } from "jspdf";
import {
  initializeUSPTODocument,
  addCenteredHeader,
  wrapText,
  checkPageBreak,
  USPTO_CONSTANTS,
} from "./shared-utils";

export interface AbstractConfig {
  title: string;
  abstract: string;
}

/**
 * Generate Abstract PDF
 * 
 * USPTO requirement: 150-word maximum summary for patent database searches
 * 
 * Structure:
 * - Title (centered)
 * - "ABSTRACT" header (centered)
 * - Single paragraph (100-150 words)
 * - Describes problem, solution, key features, results
 * - No claims or references
 */
export function generateAbstract(config: AbstractConfig): jsPDF {
  const doc = initializeUSPTODocument();
  let y = USPTO_CONSTANTS.MARGINS.top;
  
  const { title, abstract } = config;
  
  // ========== TITLE ==========
  y = addCenteredHeader(doc, title.toUpperCase(), y, 14);
  y += 10;
  
  // ========== ABSTRACT HEADER ==========
  y = addCenteredHeader(doc, "ABSTRACT", y, 14);
  y += 5;
  
  // ========== ABSTRACT TEXT ==========
  // Wrap text for abstract (no paragraph numbering)
  const abstractLines = wrapText(doc, abstract);
  
  abstractLines.forEach(line => {
    y = checkPageBreak(doc, y);
    doc.text(line, USPTO_CONSTANTS.MARGINS.left, y);
    y += USPTO_CONSTANTS.LINE_HEIGHT;
  });
  
  y += 10;
  
  // Add word count note (for reference)
  const wordCount = abstract.split(/\s+/).length;
  doc.setFontSize(10);
  doc.setFont(USPTO_CONSTANTS.FONT, "italic");
  doc.text(`[Word count: ${wordCount}/150]`, USPTO_CONSTANTS.MARGINS.left, y);
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  
  return doc;
}
