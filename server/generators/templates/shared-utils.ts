import { jsPDF } from "jspdf";

/**
 * Shared USPTO PDF formatting utilities
 * Used by all 5 document templates (ADS, Specification, Claims, Abstract, Drawings Description)
 */

// USPTO formatting constants
export const USPTO_CONSTANTS = {
  MARGINS: {
    top: 72,        // 1 inch
    left: 72,       // 1 inch
    right: 72,      // 1 inch
    bottom: 72,     // 1 inch
  },
  PAGE_WIDTH: 612,  // 8.5 inches in points
  PAGE_HEIGHT: 792, // 11 inches in points
  LINE_HEIGHT: 12,  // Single-spaced for 12pt font
  FONT: "times",
  FONT_SIZE: 12,
  PARAGRAPH_INDENT: 60, // Indent after [0001] numbering
};

/**
 * Calculate maximum text width for wrapping
 */
export function calculateMaxWidth(numbered: boolean = false, indent: number = 0): number {
  const { PAGE_WIDTH, MARGINS, PARAGRAPH_INDENT } = USPTO_CONSTANTS;
  const baseWidth = PAGE_WIDTH - MARGINS.left - MARGINS.right;
  
  if (numbered) {
    return baseWidth - PARAGRAPH_INDENT - indent;
  }
  return baseWidth - indent;
}

/**
 * Wrap text to fit within specified width
 */
export function wrapText(doc: jsPDF, text: string, maxWidth?: number): string[] {
  const width = maxWidth !== undefined ? maxWidth : calculateMaxWidth(false);
  return doc.splitTextToSize(text, width);
}

/**
 * Check if a page break is needed and add new page if necessary
 */
export function checkPageBreak(doc: jsPDF, currentY: number, neededSpace: number = 60): number {
  const { PAGE_HEIGHT, MARGINS } = USPTO_CONSTANTS;
  
  if (currentY + neededSpace > PAGE_HEIGHT - MARGINS.bottom) {
    doc.addPage();
    return MARGINS.top;
  }
  return currentY;
}

/**
 * Add centered header text (bold, larger font)
 */
export function addCenteredHeader(
  doc: jsPDF,
  text: string,
  currentY: number,
  fontSize: number = 14
): number {
  let y = checkPageBreak(doc, currentY, 30);
  
  doc.setFont(USPTO_CONSTANTS.FONT, "bold");
  doc.setFontSize(fontSize);
  doc.text(text, USPTO_CONSTANTS.PAGE_WIDTH / 2, y, { align: "center" });
  
  y += USPTO_CONSTANTS.LINE_HEIGHT + 10;
  
  // Reset to normal
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  
  return y;
}

/**
 * Add paragraph with optional [0001+] numbering
 */
export function addParagraph(
  doc: jsPDF,
  text: string,
  currentY: number,
  paragraphNum: number | null = null,
  indent: number = 0
): { y: number; nextParagraphNum: number } {
  let y = checkPageBreak(doc, currentY);
  
  const skipNumbering = paragraphNum === null;
  let nextParagraphNum = paragraphNum || 0;
  
  // Add paragraph number if provided
  if (!skipNumbering && paragraphNum) {
    const numStr = String(paragraphNum).padStart(4, "0");
    const numText = `[${numStr}]`;
    doc.text(numText, USPTO_CONSTANTS.MARGINS.left, y);
    nextParagraphNum = paragraphNum + 1;
  }
  
  // Calculate available width and x position
  const availableWidth = calculateMaxWidth(!skipNumbering, indent);
  const xPos = skipNumbering 
    ? USPTO_CONSTANTS.MARGINS.left + indent 
    : USPTO_CONSTANTS.MARGINS.left + USPTO_CONSTANTS.PARAGRAPH_INDENT + indent;
  
  // Wrap and render text
  const lines = wrapText(doc, text, availableWidth);
  
  lines.forEach((line, idx) => {
    if (idx > 0) {
      y = checkPageBreak(doc, y);
    }
    doc.text(line, xPos, y);
    y += USPTO_CONSTANTS.LINE_HEIGHT;
  });
  
  y += 3; // Small spacing between paragraphs
  
  return { y, nextParagraphNum };
}

/**
 * Add section title (bold, left-aligned)
 */
export function addSectionTitle(
  doc: jsPDF,
  title: string,
  currentY: number,
  paragraphNum: number | null = null
): { y: number; nextParagraphNum: number } {
  let y = checkPageBreak(doc, currentY);
  
  doc.setFont(USPTO_CONSTANTS.FONT, "bold");
  const result = addParagraph(doc, title, y, paragraphNum);
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  
  return result;
}

/**
 * Add simple text line (no numbering, no wrapping)
 */
export function addSimpleLine(
  doc: jsPDF,
  text: string,
  currentY: number,
  xPos?: number,
  bold: boolean = false
): number {
  let y = checkPageBreak(doc, currentY);
  
  if (bold) {
    doc.setFont(USPTO_CONSTANTS.FONT, "bold");
  }
  
  const x = xPos !== undefined ? xPos : USPTO_CONSTANTS.MARGINS.left;
  doc.text(text, x, y);
  
  if (bold) {
    doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  }
  
  return y + USPTO_CONSTANTS.LINE_HEIGHT;
}

/**
 * Initialize a new USPTO document with standard formatting
 */
export function initializeUSPTODocument(): jsPDF {
  const doc = new jsPDF();
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  return doc;
}

/**
 * Format entity status for display
 */
export function formatEntityStatus(entityStatus: string): string {
  switch (entityStatus) {
    case "micro":
      return "Micro Entity";
    case "small":
      return "Small Entity";
    case "individual":
      return "Individual Inventor";
    default:
      return "Individual Inventor";
  }
}

/**
 * Format date as MM/DD/YYYY
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const year = d.getFullYear();
  return `${month}/${day}/${year}`;
}
