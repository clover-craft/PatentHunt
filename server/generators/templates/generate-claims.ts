import { jsPDF } from "jspdf";
import {
  initializeUSPTODocument,
  addCenteredHeader,
  wrapText,
  checkPageBreak,
  USPTO_CONSTANTS,
  calculateMaxWidth,
} from "./shared-utils";

export interface IndependentClaim {
  number: number;
  preamble: string;  // "A system for..."
  elements: string[]; // List of elements/steps
  wherein?: string;   // Optional wherein clause
}

export interface DependentClaim {
  number: number;
  dependsOn: number;
  limitation: string; // The added limitation
}

export interface ClaimsConfig {
  title: string;
  independent: IndependentClaim[];
  dependent: DependentClaim[];
}

/**
 * Generate Claims PDF
 * 
 * Legal definition of what is being claimed as the invention.
 * 
 * Structure:
 * - Title (centered)
 * - "CLAIMS" header (centered)
 * - "What is claimed is:" lead-in
 * - Independent Claims (1-3 broad claims)
 * - Dependent Claims (15-25 narrower claims)
 * 
 * Format:
 * - Single sentence per claim (can use semicolons)
 * - Indented with claim number
 * - Independent: broad, standalone
 * - Dependent: reference prior claim, add limitations
 */
export function generateClaims(config: ClaimsConfig): jsPDF {
  const doc = initializeUSPTODocument();
  let y = USPTO_CONSTANTS.MARGINS.top;
  
  const { title, independent, dependent } = config;
  
  // ========== TITLE ==========
  y = addCenteredHeader(doc, title.toUpperCase(), y, 14);
  y += 10;
  
  // ========== CLAIMS HEADER ==========
  y = addCenteredHeader(doc, "CLAIMS", y, 14);
  y += 5;
  
  // ========== "WHAT IS CLAIMED" LEAD-IN ==========
  y = checkPageBreak(doc, y);
  doc.setFont(USPTO_CONSTANTS.FONT, "bold");
  doc.text("What is claimed is:", USPTO_CONSTANTS.MARGINS.left, y);
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  y += USPTO_CONSTANTS.LINE_HEIGHT + 10;
  
  // ========== HELPER TO FORMAT AND RENDER CLAIM ==========
  const renderClaim = (claimNumber: number, claimText: string) => {
    y = checkPageBreak(doc, y, 40);
    
    // Claim number on left
    doc.setFont(USPTO_CONSTANTS.FONT, "bold");
    doc.text(`${claimNumber}.`, USPTO_CONSTANTS.MARGINS.left, y);
    doc.setFont(USPTO_CONSTANTS.FONT, "normal");
    
    // Calculate available width (after claim number)
    const claimIndent = 30; // Space for claim number "1. "
    const maxWidth = calculateMaxWidth(false, claimIndent);
    
    // Wrap claim text
    const lines = wrapText(doc, claimText, maxWidth);
    
    lines.forEach((line, idx) => {
      if (idx > 0) {
        y = checkPageBreak(doc, y);
      }
      doc.text(line, USPTO_CONSTANTS.MARGINS.left + claimIndent, y);
      y += USPTO_CONSTANTS.LINE_HEIGHT;
    });
    
    y += 8; // Spacing between claims
  };
  
  // ========== INDEPENDENT CLAIMS ==========
  independent.forEach((claim) => {
    // Build claim text as single sentence
    let claimText = `${claim.preamble}, comprising:`;
    
    // Add elements with proper punctuation
    claim.elements.forEach((element, idx) => {
      const isLast = idx === claim.elements.length - 1;
      
      if (isLast && !claim.wherein) {
        // Last element, no wherein clause
        claimText += ` ${element}.`;
      } else {
        // More elements or wherein clause follows
        claimText += ` ${element};`;
      }
    });
    
    // Add wherein clause if present
    if (claim.wherein) {
      claimText += ` wherein ${claim.wherein}.`;
    }
    
    renderClaim(claim.number, claimText);
  });
  
  // ========== DEPENDENT CLAIMS ==========
  dependent.forEach((claim) => {
    // Format: "The [system/method] of claim X, wherein [limitation]."
    // Extract what we're referring to from the parent claim
    const parentClaim = independent.find(c => c.number === claim.dependsOn) || 
                       dependent.find(c => c.number === claim.dependsOn);
    
    let referenceType = "system";
    if (parentClaim && 'preamble' in parentClaim) {
      // Extract "system" or "method" from independent claim preamble
      const match = parentClaim.preamble.match(/^A (system|method|apparatus|device)/i);
      if (match) {
        referenceType = match[1].toLowerCase();
      }
    } else if (parentClaim && 'limitation' in parentClaim) {
      // For dependent claims depending on other dependent claims
      const match = parentClaim.limitation.match(/^The (system|method|apparatus|device)/i);
      if (match) {
        referenceType = match[1].toLowerCase();
      }
    }
    
    const claimText = `The ${referenceType} of claim ${claim.dependsOn}, ${claim.limitation}.`;
    
    renderClaim(claim.number, claimText);
  });
  
  // ========== FOOTER NOTE ==========
  y += 10;
  y = checkPageBreak(doc, y, 40);
  
  doc.setFont(USPTO_CONSTANTS.FONT, "italic");
  doc.setFontSize(10);
  
  const totalClaims = independent.length + dependent.length;
  const noteText = `Total Claims: ${totalClaims} (${independent.length} Independent + ${dependent.length} Dependent)`;
  
  doc.text(noteText, USPTO_CONSTANTS.MARGINS.left, y);
  
  // Reset formatting
  doc.setFont(USPTO_CONSTANTS.FONT, "normal");
  doc.setFontSize(USPTO_CONSTANTS.FONT_SIZE);
  
  return doc;
}
