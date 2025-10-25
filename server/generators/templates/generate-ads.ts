import { jsPDF } from "jspdf";
import type { InventorProfile } from "@shared/schema";
import {
  initializeUSPTODocument,
  addCenteredHeader,
  addSimpleLine,
  formatEntityStatus,
  formatDate,
  wrapText,
  checkPageBreak,
  USPTO_CONSTANTS,
} from "./shared-utils";

export interface ADSConfig {
  title: string;
  inventor: InventorProfile;
  filingDate: Date | string;
  applicationType: "provisional" | "non-provisional";
  classification?: string;
  priority?: {
    applicationNumber: string;
    filingDate: Date | string;
    title: string;
  };
}

/**
 * Generate Application Data Sheet (ADS) PDF
 * 
 * This is the official USPTO form with applicant information,
 * priority claims, entity status, and signature block.
 * 
 * Structure:
 * - Application Information (type, classification)
 * - Title of Invention
 * - Priority Claim (if applicable)
 * - Applicant Information (name, address)
 * - Correspondence Information
 * - Entity Status
 * - Signature Block
 */
export function generateADS(config: ADSConfig): jsPDF {
  const doc = initializeUSPTODocument();
  let y = USPTO_CONSTANTS.MARGINS.top;
  
  const { title, inventor, filingDate, applicationType, classification, priority } = config;
  
  // ========== HEADER ==========
  y = addCenteredHeader(doc, "APPLICATION DATA SHEET", y, 16);
  y = addCenteredHeader(doc, `${applicationType === "provisional" ? "PROVISIONAL" : "NON-PROVISIONAL"} APPLICATION FOR PATENT`, y, 14);
  y += 10;
  
  // ========== APPLICATION INFORMATION ==========
  y = addSimpleLine(doc, "APPLICATION INFORMATION", y, undefined, true);
  y += 5;
  
  y = addSimpleLine(doc, "Application Type:", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y = addSimpleLine(doc, applicationType === "provisional" ? "Provisional Patent Application" : "Utility Patent Application", y, USPTO_CONSTANTS.MARGINS.left + 40);
  y += 5;
  
  if (classification) {
    y = addSimpleLine(doc, "Suggested Classification:", y, USPTO_CONSTANTS.MARGINS.left + 20);
    y = addSimpleLine(doc, classification, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y += 5;
  }
  
  y = addSimpleLine(doc, "Filing Date:", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y = addSimpleLine(doc, formatDate(filingDate), y, USPTO_CONSTANTS.MARGINS.left + 40);
  y += 15;
  
  // ========== TITLE OF INVENTION ==========
  y = addSimpleLine(doc, "TITLE OF INVENTION", y, undefined, true);
  y += 5;
  
  const titleLines = wrapText(doc, title);
  titleLines.forEach(line => {
    y = checkPageBreak(doc, y);
    y = addSimpleLine(doc, line, y, USPTO_CONSTANTS.MARGINS.left + 20);
  });
  y += 15;
  
  // ========== PRIORITY CLAIM (if applicable) ==========
  if (priority) {
    y = addSimpleLine(doc, "PRIORITY CLAIM", y, undefined, true);
    y += 5;
    
    y = addSimpleLine(doc, "☑ This application claims priority to:", y, USPTO_CONSTANTS.MARGINS.left + 20);
    y += 5;
    
    y = addSimpleLine(doc, `Prior Application Number: ${priority.applicationNumber}`, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y = addSimpleLine(doc, `Filing Date: ${formatDate(priority.filingDate)}`, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y = addSimpleLine(doc, `Title: ${priority.title}`, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y += 15;
  }
  
  // ========== APPLICANT INFORMATION ==========
  y = addSimpleLine(doc, "APPLICANT INFORMATION", y, undefined, true);
  y += 5;
  
  y = addSimpleLine(doc, "Applicant is the inventor", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 5;
  
  y = addSimpleLine(doc, "Legal Name:", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y = addSimpleLine(doc, inventor.inventorName, y, USPTO_CONSTANTS.MARGINS.left + 40);
  y += 5;
  
  y = addSimpleLine(doc, "Residence:", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y = addSimpleLine(doc, inventor.residence, y, USPTO_CONSTANTS.MARGINS.left + 40);
  y += 15;
  
  // ========== CORRESPONDENCE INFORMATION ==========
  y = addSimpleLine(doc, "CORRESPONDENCE INFORMATION", y, undefined, true);
  y += 5;
  
  y = addSimpleLine(doc, "Mailing Address:", y, USPTO_CONSTANTS.MARGINS.left + 20);
  const addressLines = wrapText(doc, inventor.correspondenceAddress);
  addressLines.forEach(line => {
    y = checkPageBreak(doc, y);
    y = addSimpleLine(doc, line, y, USPTO_CONSTANTS.MARGINS.left + 40);
  });
  y += 5;
  
  if (inventor.email) {
    y = addSimpleLine(doc, "Email:", y, USPTO_CONSTANTS.MARGINS.left + 20);
    y = addSimpleLine(doc, inventor.email, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y += 5;
  }
  
  if (inventor.phone) {
    y = addSimpleLine(doc, "Telephone:", y, USPTO_CONSTANTS.MARGINS.left + 20);
    y = addSimpleLine(doc, inventor.phone, y, USPTO_CONSTANTS.MARGINS.left + 40);
    y += 5;
  }
  y += 10;
  
  // ========== ENTITY STATUS ==========
  y = addSimpleLine(doc, "ENTITY STATUS", y, undefined, true);
  y += 5;
  
  const entityStatusText = formatEntityStatus(inventor.entityStatus);
  y = addSimpleLine(doc, `Applicant certifies ${entityStatusText} status`, y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 5;
  
  // Entity status details
  if (inventor.entityStatus === "micro") {
    y = addSimpleLine(doc, "Filing Fee: $60 (80% discount)", y, USPTO_CONSTANTS.MARGINS.left + 40);
    y = addSimpleLine(doc, "Qualifications: ≤4 prior applications, income <3× median household", y, USPTO_CONSTANTS.MARGINS.left + 40);
  } else if (inventor.entityStatus === "small") {
    y = addSimpleLine(doc, "Filing Fee: $140 (60% discount)", y, USPTO_CONSTANTS.MARGINS.left + 40);
    y = addSimpleLine(doc, "Qualifications: Small business (<500 employees) or nonprofit", y, USPTO_CONSTANTS.MARGINS.left + 40);
  } else {
    y = addSimpleLine(doc, "Filing Fee: $140 (60% discount)", y, USPTO_CONSTANTS.MARGINS.left + 40);
    y = addSimpleLine(doc, "Qualifications: Independent inventor qualifying as small entity", y, USPTO_CONSTANTS.MARGINS.left + 40);
  }
  y += 15;
  
  // ========== SIGNATURE BLOCK ==========
  y = checkPageBreak(doc, y, 100);
  
  y = addSimpleLine(doc, "SIGNATURE", y, undefined, true);
  y += 5;
  
  y = addSimpleLine(doc, "I hereby declare that all statements made herein are true and correct.", y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 15;
  
  y = addSimpleLine(doc, `Signature: /${inventor.inventorName}/`, y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 10;
  
  y = addSimpleLine(doc, `Name: ${inventor.inventorName}`, y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 10;
  
  y = addSimpleLine(doc, `Date: ${formatDate(filingDate)}`, y, USPTO_CONSTANTS.MARGINS.left + 20);
  y += 10;
  
  // Signature line
  doc.text("_".repeat(60), USPTO_CONSTANTS.MARGINS.left + 20, y);
  y += USPTO_CONSTANTS.LINE_HEIGHT;
  y = addSimpleLine(doc, "Inventor Signature", y, USPTO_CONSTANTS.MARGINS.left + 20);
  
  return doc;
}
