import { jsPDF } from "jspdf";
import {
  initializeUSPTODocument,
  addCenteredHeader,
  addParagraph,
  addSectionTitle,
  USPTO_CONSTANTS,
} from "./shared-utils";

export interface SpecificationSection {
  title: string;
  paragraphs: string[];
}

export interface SpecificationConfig {
  title: string;
  field: string;
  background: {
    currentState?: string;
    problems?: string[];
    limitations?: string[];
    need?: string;
  };
  summary: {
    overview?: string;
    keyFeatures?: string[];
    advantages?: string;
  };
  detailedSections: SpecificationSection[];
}

/**
 * Generate Specification PDF
 * 
 * Complete technical description of the invention with sequential paragraph numbering.
 * 
 * Structure:
 * - Title (centered, uppercase)
 * - Cross-Reference to Related Applications [0001]
 * - Statement Regarding Federally Sponsored Research [0002]
 * - Field of the Invention [0003]
 * - Background [0004+] (3-5 paragraphs)
 * - Brief Summary [00XX+] (3-5 paragraphs)
 * - Detailed Description [00XX+] (main content with subsections)
 * 
 * Format:
 * - Paragraph numbering: [0001], [0002], etc.
 * - Section headers: ALL CAPS, bold, numbered
 * - Times New Roman 12pt, single-spaced
 * - Figure references: "FIG. 1", "FIG. 2", etc.
 */
export function generateSpecification(config: SpecificationConfig): jsPDF {
  const doc = initializeUSPTODocument();
  let y = USPTO_CONSTANTS.MARGINS.top;
  let paragraphNum = 1;
  
  const { title, field, background, summary, detailedSections } = config;
  
  // ========== TITLE ==========
  y = addCenteredHeader(doc, title.toUpperCase(), y, 14);
  y += 10;
  
  // ========== CROSS-REFERENCE TO RELATED APPLICATIONS ==========
  const result1 = addSectionTitle(doc, "CROSS-REFERENCE TO RELATED APPLICATIONS", y, paragraphNum);
  y = result1.y;
  paragraphNum = result1.nextParagraphNum;
  
  const result2 = addParagraph(doc, "Not applicable.", y, paragraphNum);
  y = result2.y;
  paragraphNum = result2.nextParagraphNum;
  
  // ========== STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH ==========
  const result3 = addSectionTitle(doc, "STATEMENT REGARDING FEDERALLY SPONSORED RESEARCH", y, paragraphNum);
  y = result3.y;
  paragraphNum = result3.nextParagraphNum;
  
  const result4 = addParagraph(doc, "Not applicable.", y, paragraphNum);
  y = result4.y;
  paragraphNum = result4.nextParagraphNum;
  
  // ========== FIELD OF THE INVENTION ==========
  const result5 = addSectionTitle(doc, "FIELD OF THE INVENTION", y, paragraphNum);
  y = result5.y;
  paragraphNum = result5.nextParagraphNum;
  
  const result6 = addParagraph(doc, field, y, paragraphNum);
  y = result6.y;
  paragraphNum = result6.nextParagraphNum;
  
  // ========== BACKGROUND OF THE INVENTION ==========
  const result7 = addSectionTitle(doc, "BACKGROUND OF THE INVENTION", y, paragraphNum);
  y = result7.y;
  paragraphNum = result7.nextParagraphNum;
  
  // Current state
  if (background.currentState) {
    const result = addParagraph(doc, background.currentState, y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
  }
  
  // Problems
  if (background.problems && background.problems.length > 0) {
    const result = addParagraph(doc, "Problems with current technology include:", y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
    
    background.problems.forEach(problem => {
      const result = addParagraph(doc, problem, y, paragraphNum, 20);
      y = result.y;
      paragraphNum = result.nextParagraphNum;
    });
  }
  
  // Limitations
  if (background.limitations && background.limitations.length > 0) {
    const result = addParagraph(doc, "Limitations of prior art:", y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
    
    background.limitations.forEach(limitation => {
      const result = addParagraph(doc, limitation, y, paragraphNum, 20);
      y = result.y;
      paragraphNum = result.nextParagraphNum;
    });
  }
  
  // Need
  if (background.need) {
    const result = addParagraph(doc, background.need, y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
  }
  
  // ========== BRIEF SUMMARY OF THE INVENTION ==========
  const result8 = addSectionTitle(doc, "BRIEF SUMMARY OF THE INVENTION", y, paragraphNum);
  y = result8.y;
  paragraphNum = result8.nextParagraphNum;
  
  // Overview
  if (summary.overview) {
    const result = addParagraph(doc, summary.overview, y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
  }
  
  // Key features
  if (summary.keyFeatures && summary.keyFeatures.length > 0) {
    summary.keyFeatures.forEach(feature => {
      const result = addParagraph(doc, feature, y, paragraphNum);
      y = result.y;
      paragraphNum = result.nextParagraphNum;
    });
  }
  
  // Advantages
  if (summary.advantages) {
    const result = addParagraph(doc, summary.advantages, y, paragraphNum);
    y = result.y;
    paragraphNum = result.nextParagraphNum;
  }
  
  // ========== DETAILED DESCRIPTION OF THE INVENTION ==========
  const result9 = addSectionTitle(doc, "DETAILED DESCRIPTION OF THE INVENTION", y, paragraphNum);
  y = result9.y;
  paragraphNum = result9.nextParagraphNum;
  
  // Process each detailed section
  detailedSections.forEach((section) => {
    // Section heading (bold, numbered)
    if (section.title) {
      doc.setFont(USPTO_CONSTANTS.FONT, "bold");
      const result = addParagraph(doc, section.title, y, paragraphNum);
      y = result.y;
      paragraphNum = result.nextParagraphNum;
      doc.setFont(USPTO_CONSTANTS.FONT, "normal");
    }
    
    // Section paragraphs
    section.paragraphs.forEach(paragraph => {
      const result = addParagraph(doc, paragraph, y, paragraphNum);
      y = result.y;
      paragraphNum = result.nextParagraphNum;
    });
  });
  
  // ========== CONCLUSION ==========
  y += 10;
  const conclusionText = `The above description of the invention is provided to enable any person skilled in the art to make and use the invention. Various modifications to these embodiments will be readily apparent to those skilled in the art, and the principles defined herein may be applied to other embodiments without the use of inventive faculty. Thus, the present invention is not intended to be limited to the embodiments shown herein, but is to be accorded the widest scope consistent with the principles and novel features disclosed herein.`;
  
  const result10 = addParagraph(doc, conclusionText, y, paragraphNum);
  y = result10.y;
  paragraphNum = result10.nextParagraphNum;
  
  // ========== FOOTER NOTE ==========
  y += 10;
  doc.setFont(USPTO_CONSTANTS.FONT, "italic");
  doc.setFontSize(10);
  
  const totalParagraphs = paragraphNum - 1;
  const noteText = `Total numbered paragraphs: ${totalParagraphs}`;
  
  doc.text(noteText, USPTO_CONSTANTS.MARGINS.left, y);
  
  // Reset formatting
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  
  return doc;
}
