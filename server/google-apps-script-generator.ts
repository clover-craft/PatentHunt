import type { PatentIdea, InventorProfile } from "../shared/schema";

export function generateGoogleAppsScript(
  idea: PatentIdea,
  inventor: InventorProfile,
  usptoContent: any
): string {
  const inventionName = idea.title.replace(/[^a-zA-Z0-9]/g, '_');
  const docketNumber = `AIVH-2025-${Math.floor(Math.random() * 900) + 100}`;
  
  // Escape special characters for JavaScript strings
  const escapeQuotes = (str: string) => str.replace(/"/g, '\\"').replace(/\n/g, '\\n');
  
  // Generate numbered paragraphs for specification
  let paragraphNumber = 1;
  
  const script = `/**
 * ${escapeQuotes(idea.title)} - USPTO PATENT APPLICATION GENERATOR
 * Creates complete USPTO provisional patent application
 * 
 * INSTRUCTIONS:
 * 1. Open Google Apps Script: script.google.com
 * 2. Create new project, paste this code
 * 3. Run function: createCompletePatentDocument()
 * 4. Grant permissions when prompted
 * 5. Find doc in your Google Drive: "USPTO_Patent_${inventionName}"
 */

function createCompletePatentDocument() {
  const doc = DocumentApp.create("USPTO_Patent_${inventionName}");
  const body = doc.getBody();
  
  // Set document-wide formatting
  const style = {};
  style[DocumentApp.Attribute.FONT_FAMILY] = 'Times New Roman';
  style[DocumentApp.Attribute.FONT_SIZE] = 12;
  style[DocumentApp.Attribute.LINE_SPACING] = 2.0;
  body.setAttributes(style);
  
  let paragraphNumber = 1;
  
  addCoverSheet(body);
  body.appendPageBreak();
  
  paragraphNumber = addSpecification(body, paragraphNumber);
  body.appendPageBreak();
  
  addApplicationDataSheet(body);
  
  Logger.log("✅ Complete patent document created!");
  Logger.log("📄 Open document: " + doc.getUrl());
  
  return doc;
}

// Helper functions
function addNumberedPara(body, number, text) {
  const para = body.appendParagraph("[" + String(number).padStart(4, '0') + "] " + text);
  para.setAttributes({
    [DocumentApp.Attribute.FONT_FAMILY]: 'Times New Roman',
    [DocumentApp.Attribute.FONT_SIZE]: 12,
    [DocumentApp.Attribute.LINE_SPACING]: 2.0
  });
  return number + 1;
}

function addSectionTitle(body, text) {
  const para = body.appendParagraph(text);
  para.setBold(true);
  para.setAttributes({
    [DocumentApp.Attribute.FONT_FAMILY]: 'Times New Roman',
    [DocumentApp.Attribute.FONT_SIZE]: 14
  });
  return para;
}

function addSubsectionTitle(body, text) {
  const para = body.appendParagraph(text);
  para.setBold(true);
  para.setItalic(true);
  para.setAttributes({
    [DocumentApp.Attribute.FONT_FAMILY]: 'Times New Roman',
    [DocumentApp.Attribute.FONT_SIZE]: 12
  });
  return para;
}

// Cover Sheet
function addCoverSheet(body) {
  addSectionTitle(body, "PROVISIONAL APPLICATION FOR PATENT COVER SHEET");
  body.appendParagraph("");
  
  // Create bordered sections using tables
  const inventorTable = body.appendTable();
  const inventorRow = inventorTable.appendTableRow();
  const inventorCell = inventorRow.appendTableCell();
  
  inventorCell.appendParagraph("INVENTOR(S)");
  inventorCell.appendParagraph("Name: ${escapeQuotes(inventor.inventorName || 'Michael J. Morgan')}");
  inventorCell.appendParagraph("Address: ${escapeQuotes(inventor.correspondenceAddress || 'AI Venture Holdings LLC, 7262 South Walker Park Lane, Midvale, UT 84047')}");
  inventorCell.appendParagraph("Citizenship: United States");
  
  body.appendParagraph("");
  
  const titleTable = body.appendTable();
  const titleRow = titleTable.appendTableRow();
  const titleCell = titleRow.appendTableCell();
  titleCell.appendParagraph("TITLE OF INVENTION");
  titleCell.appendParagraph("${escapeQuotes(idea.title)}");
  
  body.appendParagraph("");
  
  const correspondenceTable = body.appendTable();
  const correspondenceRow = correspondenceTable.appendTableRow();
  const correspondenceCell = correspondenceRow.appendTableCell();
  correspondenceCell.appendParagraph("CORRESPONDENCE ADDRESS");
  correspondenceCell.appendParagraph("${escapeQuotes(inventor.correspondenceAddress || 'AI Venture Holdings LLC, 7262 South Walker Park Lane, Midvale, UT 84047')}");
  if ("${inventor.email}" !== "") {
    correspondenceCell.appendParagraph("Email: ${escapeQuotes(inventor.email || '')}");
  }
  if ("${inventor.phone}" !== "") {
    correspondenceCell.appendParagraph("Phone: ${escapeQuotes(inventor.phone || '')}");
  }
  
  body.appendParagraph("");
  
  const enclosedTable = body.appendTable();
  const enclosedRow = enclosedTable.appendTableRow();
  const enclosedCell = enclosedRow.appendTableCell();
  enclosedCell.appendParagraph("ENCLOSED APPLICATION PARTS");
  enclosedCell.appendParagraph("☑ Specification Pages: [TO BE DETERMINED]");
  enclosedCell.appendParagraph("☑ Drawing Sheets: 10");
  enclosedCell.appendParagraph("☑ Application Data Sheet (ADS)");
  
  body.appendParagraph("");
  
  const paymentTable = body.appendTable();
  const paymentRow = paymentTable.appendTableRow();
  const paymentCell = paymentRow.appendTableCell();
  paymentCell.appendParagraph("METHOD OF PAYMENT");
  paymentCell.appendParagraph("☑ Electronic Payment via EFS-Web");
  
  body.appendParagraph("");
  
  const entityTable = body.appendTable();
  const entityRow = entityTable.appendTableRow();
  const entityCell = entityRow.appendTableCell();
  entityCell.appendParagraph("ENTITY STATUS");
  const entityStatus = "${inventor.entityStatus || 'small'}";
  entityCell.appendParagraph("☑ Small Entity");
  if (entityStatus === "micro") {
    entityCell.appendParagraph("   ☑ Micro Entity (Fee: $60)");
  } else if (entityStatus === "small") {
    entityCell.appendParagraph("   ☑ Small Entity (Fee: $140)");
  } else {
    entityCell.appendParagraph("   ☑ Individual Inventor (Fee: $140)");
  }
  
  body.appendParagraph("");
  
  const docketTable = body.appendTable();
  const docketRow = docketTable.appendTableRow();
  const docketCell = docketRow.appendTableCell();
  docketCell.appendParagraph("DOCKET NUMBER");
  docketCell.appendParagraph("${docketNumber}");
  
  body.appendParagraph("");
  body.appendParagraph("Date: " + new Date().toLocaleDateString());
}

// Specification Section
function addSpecification(body, paragraphNumber) {
  addSectionTitle(body, "SPECIFICATION");
  body.appendParagraph("");
  
  // Metadata Table
  const metadataTable = body.appendTable();
  const titleRow = metadataTable.appendTableRow();
  titleRow.appendTableCell().setText("Title:");
  titleRow.appendTableCell().setText("${escapeQuotes(idea.title)}");
  
  const inventorRow = metadataTable.appendTableRow();
  inventorRow.appendTableCell().setText("Inventor:");
  inventorRow.appendTableCell().setText("${escapeQuotes(inventor.inventorName || 'Michael J. Morgan')}");
  
  const fieldRow = metadataTable.appendTableRow();
  fieldRow.appendTableCell().setText("Field:");
  fieldRow.appendTableCell().setText("${escapeQuotes(usptoContent.fieldOfInvention || '')}");
  
  body.appendParagraph("");
  
  // Title
  addSubsectionTitle(body, "Title of Invention");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(idea.title)}");
  body.appendParagraph("");
  
  // Abstract
  addSubsectionTitle(body, "Abstract");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(usptoContent.abstract || '')}");
  body.appendParagraph("");
  
  // Background of Invention
  addSubsectionTitle(body, "Background of Invention");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "Field of Invention");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(usptoContent.fieldOfInvention || '')}");
  
  paragraphNumber = addNumberedPara(body, paragraphNumber, "Description of Related Art");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(usptoContent.background?.currentState || '')}");
  
  // Add problems
  ${usptoContent.background?.problems?.map((problem: string) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(problem)}");`
  ).join('\n  ') || ''}
  
  // Add limitations
  ${usptoContent.background?.limitations?.map((limitation: string) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(limitation)}");`
  ).join('\n  ') || ''}
  
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(usptoContent.background?.need || '')}");
  body.appendParagraph("");
  
  // Summary of Invention
  addSubsectionTitle(body, "Summary of Invention");
  paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(usptoContent.briefSummary || '')}");
  body.appendParagraph("");
  
  // Brief Description of Drawings
  addSubsectionTitle(body, "Brief Description of Drawings");
  ${usptoContent.drawingDescriptions?.map((drawing: any) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "FIG. ${drawing.figNumber}: ${escapeQuotes(drawing.description)}");`
  ).join('\n  ') || ''}
  body.appendParagraph("");
  
  // Detailed Description
  addSubsectionTitle(body, "Detailed Description of the Invention");
  ${usptoContent.detailedDescription?.map((section: any) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(section.section + ': ' + section.content)}");`
  ).join('\n  ') || ''}
  body.appendParagraph("");
  
  // Claims
  addSubsectionTitle(body, "Claims");
  ${usptoContent.claims?.map((claim: string, index: number) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "Claim ${index + 1}: ${escapeQuotes(claim)}");`
  ).join('\n  ') || ''}
  body.appendParagraph("");
  
  // Industrial Applicability
  addSubsectionTitle(body, "Industrial Applicability");
  ${usptoContent.industrialApplicability?.industries?.map((industry: any) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(industry.industry + ': ' + industry.application)}");`
  ).join('\n  ') || ''}
  paragraphNumber = addNumberedPara(body, paragraphNumber, "ROI Metrics: ${escapeQuotes(usptoContent.industrialApplicability?.roiMetrics || '')}");
  body.appendParagraph("");
  
  // Risk Mitigation
  addSubsectionTitle(body, "Risk Mitigation");
  ${usptoContent.riskMitigation?.risks?.map((risk: any) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(risk.risk + ': ' + risk.mitigation)}");`
  ).join('\n  ') || ''}
  body.appendParagraph("");
  
  // Example Embodiments
  addSubsectionTitle(body, "Example Embodiments");
  ${usptoContent.exampleEmbodiments?.map((example: any, index: number) => 
    `paragraphNumber = addNumberedPara(body, paragraphNumber, "Example ${index + 1}: ${escapeQuotes(example.scenario)}");
    paragraphNumber = addNumberedPara(body, paragraphNumber, "${escapeQuotes(example.implementation)}");
    paragraphNumber = addNumberedPara(body, paragraphNumber, "Outcome: ${escapeQuotes(example.outcome)}");`
  ).join('\n  ') || ''}
  
  return paragraphNumber;
}

// Application Data Sheet
function addApplicationDataSheet(body) {
  addSectionTitle(body, "APPLICATION DATA SHEET (ADS)");
  body.appendParagraph("");
  
  addSubsectionTitle(body, "Application Information");
  body.appendParagraph("Application Type: Provisional");
  body.appendParagraph("Docket Number: ${docketNumber}");
  body.appendParagraph("Title: ${escapeQuotes(idea.title)}");
  body.appendParagraph("");
  
  addSubsectionTitle(body, "Inventor Information");
  body.appendParagraph("Given Name: ${escapeQuotes((inventor.inventorName || 'Michael J. Morgan').split(' ')[0] || '')}");
  body.appendParagraph("Family Name: ${escapeQuotes((inventor.inventorName || 'Michael J. Morgan').split(' ').slice(1).join(' ') || '')}");
  body.appendParagraph("Residence City: ${escapeQuotes(inventor.residence?.split(',')[0] || 'Midvale')}");
  body.appendParagraph("Residence State: ${escapeQuotes(inventor.residence?.split(',')[1]?.trim() || 'UT')}");
  body.appendParagraph("Country of Citizenship: United States");
  body.appendParagraph("");
  
  addSubsectionTitle(body, "Correspondence Information");
  body.appendParagraph("Name: ${escapeQuotes(inventor.inventorName || 'Michael J. Morgan')}");
  body.appendParagraph("Address: ${escapeQuotes(inventor.correspondenceAddress || 'AI Venture Holdings LLC, 7262 South Walker Park Lane, Midvale, UT 84047')}");
  if ("${inventor.email}" !== "") {
    body.appendParagraph("Email: ${escapeQuotes(inventor.email || '')}");
  }
  if ("${inventor.phone}" !== "") {
    body.appendParagraph("Phone: ${escapeQuotes(inventor.phone || '')}");
  }
  body.appendParagraph("");
  
  addSubsectionTitle(body, "Entity Status");
  const entityStatus = "${inventor.entityStatus || 'small'}";
  if (entityStatus === "micro") {
    body.appendParagraph("☑ Micro Entity Status Claimed");
    body.appendParagraph("Basis: Applicant's gross income is less than three times the median household income");
  } else if (entityStatus === "small") {
    body.appendParagraph("☑ Small Entity Status Claimed");
    body.appendParagraph("Type: Small Business Concern");
  } else {
    body.appendParagraph("☑ Small Entity Status Claimed");
    body.appendParagraph("Type: Individual Inventor");
  }
  body.appendParagraph("");
  
  addSubsectionTitle(body, "Signature");
  body.appendParagraph("Signature: /s/ ${escapeQuotes(inventor.inventorName || 'Michael J. Morgan')}/");
  body.appendParagraph("Name: ${escapeQuotes(inventor.inventorName || 'Michael J. Morgan')}");
  body.appendParagraph("Date: " + new Date().toLocaleDateString());
}`;

  return script;
}