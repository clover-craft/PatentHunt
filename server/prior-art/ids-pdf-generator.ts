/**
 * IDS-1449 / SB/08 PDF Generator
 *
 * Generates USPTO-compliant Information Disclosure Statement (IDS) PDF
 * following Form PTO/SB/08a and PTO/SB/08b format.
 *
 * USPTO Requirements:
 * - Form PTO/SB/08a: U.S. Patents and Patent Application Publications
 * - Form PTO/SB/08b: Foreign Patents, Non-Patent Literature
 * - 37 CFR 1.56 Duty of Candor and Good Faith
 * - 37 CFR 1.97-1.98 Information Disclosure Statement requirements
 */

import { jsPDF } from "jspdf";
import type { IDSDocument, IDSCitation, IDSNPLCitation } from "./ids-generator";
import type { InventorProfile } from "@shared/schema";

// ============================================
// CONSTANTS
// ============================================

const MARGINS = {
  top: 36,      // 0.5 inch
  left: 36,     // 0.5 inch
  right: 36,    // 0.5 inch
  bottom: 36,   // 0.5 inch
};

const PAGE_WIDTH = 612;  // 8.5 inches in points (letter size)
const PAGE_HEIGHT = 792; // 11 inches in points (letter size)
const LINE_HEIGHT = 12;
const SMALL_LINE = 10;

// Column widths for citation tables
const COL_WIDTHS = {
  examinerInit: 30,
  cite: 25,
  documentNumber: 90,
  publicationDate: 65,
  patentee: 130,
  pagesColumns: 80,
  translation: 55,
};

// ============================================
// MAIN PDF GENERATORS
// ============================================

/**
 * Generate complete IDS PDF package (Forms SB/08a and SB/08b)
 */
export function generateIDSPDF(
  ids: IDSDocument,
  inventor?: InventorProfile
): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter');

  // Page 1: Form PTO/SB/08a (US Patents and Publications)
  addFormHeader(doc, 'PTO/SB/08a', ids);
  addUSPatentsSection(doc, ids);

  // Page 2: Form PTO/SB/08b (Foreign and NPL) if needed
  if (ids.foreignPatentDocuments.length > 0 || ids.nonPatentLiterature.length > 0) {
    doc.addPage();
    addFormHeader(doc, 'PTO/SB/08b', ids);
    addForeignPatentsSection(doc, ids);
    addNPLSection(doc, ids);
  }

  // Add certification page
  doc.addPage();
  addCertificationPage(doc, ids, inventor);

  return doc;
}

/**
 * Generate only Form SB/08a (US Patents)
 */
export function generateIDSFormA(ids: IDSDocument): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter');
  addFormHeader(doc, 'PTO/SB/08a', ids);
  addUSPatentsSection(doc, ids);
  return doc;
}

/**
 * Generate only Form SB/08b (Foreign + NPL)
 */
export function generateIDSFormB(ids: IDSDocument): jsPDF {
  const doc = new jsPDF('p', 'pt', 'letter');
  addFormHeader(doc, 'PTO/SB/08b', ids);
  addForeignPatentsSection(doc, ids);
  addNPLSection(doc, ids);
  return doc;
}

// ============================================
// FORM SECTIONS
// ============================================

/**
 * Add form header with application info
 */
function addFormHeader(doc: jsPDF, formId: string, ids: IDSDocument): void {
  let y = MARGINS.top;

  // Form ID in top right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(formId, PAGE_WIDTH - MARGINS.right, y, { align: "right" });
  doc.text("(Rev. 01/2024)", PAGE_WIDTH - MARGINS.right, y + 10, { align: "right" });

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("INFORMATION DISCLOSURE STATEMENT BY APPLICANT", PAGE_WIDTH / 2, y + 5, { align: "center" });
  doc.setFontSize(10);
  doc.text("(Not for submission under 37 CFR 1.99)", PAGE_WIDTH / 2, y + 18, { align: "center" });

  y += 40;

  // Application Information Box
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.rect(MARGINS.left, y, PAGE_WIDTH - MARGINS.left - MARGINS.right, 70);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  // Left column
  const leftX = MARGINS.left + 5;
  doc.text("Application Number:", leftX, y + 15);
  doc.text(ids.applicationNumber || "_________________", leftX + 85, y + 15);

  doc.text("Filing Date:", leftX, y + 30);
  doc.text(ids.filingDate || "_________________", leftX + 85, y + 30);

  doc.text("First Named Inventor:", leftX, y + 45);
  doc.text(ids.firstNamedInventor || "_________________", leftX + 85, y + 45);

  doc.text("Art Unit:", leftX, y + 60);
  doc.text(ids.artUnitNumber || "_______", leftX + 85, y + 60);

  // Right column
  const rightX = PAGE_WIDTH / 2 + 20;
  doc.text("Confirmation Number:", rightX, y + 15);
  doc.text(ids.confirmationNumber || "_________________", rightX + 95, y + 15);

  doc.text("Examiner Name:", rightX, y + 30);
  doc.text(ids.examinerName || "_________________", rightX + 95, y + 30);

  doc.text("Attorney Docket No.:", rightX, y + 45);
  doc.text(ids.docketNumber || "_________________", rightX + 95, y + 45);
}

/**
 * Add U.S. Patents and Patent Application Publications section
 */
function addUSPatentsSection(doc: jsPDF, ids: IDSDocument): void {
  let y = 170;

  // Section header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("U.S. PATENTS", MARGINS.left, y);
  y += 15;

  // Table header
  drawTableHeader(doc, y, [
    { text: "Examiner\nInitials", width: COL_WIDTHS.examinerInit },
    { text: "Cite\nNo.", width: COL_WIDTHS.cite },
    { text: "Patent Number", width: COL_WIDTHS.documentNumber },
    { text: "Kind\nCode", width: 35 },
    { text: "Issue Date", width: COL_WIDTHS.publicationDate },
    { text: "Name of Patentee or Applicant", width: COL_WIDTHS.patentee },
    { text: "Pages, Columns,\nLines", width: COL_WIDTHS.pagesColumns },
  ]);
  y += 30;

  // Add US Patent rows
  let citeNo = 1;
  for (const citation of ids.usPatentDocuments) {
    if (y > PAGE_HEIGHT - 150) {
      doc.addPage();
      y = MARGINS.top + 20;
      drawTableHeader(doc, y, [
        { text: "Examiner\nInitials", width: COL_WIDTHS.examinerInit },
        { text: "Cite\nNo.", width: COL_WIDTHS.cite },
        { text: "Patent Number", width: COL_WIDTHS.documentNumber },
        { text: "Kind\nCode", width: 35 },
        { text: "Issue Date", width: COL_WIDTHS.publicationDate },
        { text: "Name of Patentee or Applicant", width: COL_WIDTHS.patentee },
        { text: "Pages, Columns,\nLines", width: COL_WIDTHS.pagesColumns },
      ]);
      y += 30;
    }

    drawCitationRow(doc, y, citeNo, citation, 'us_patent');
    y += LINE_HEIGHT + 2;
    citeNo++;
  }

  // Add empty rows if needed
  while (citeNo <= 5) {
    drawEmptyRow(doc, y);
    y += LINE_HEIGHT + 2;
    citeNo++;
  }

  y += 20;

  // U.S. Patent Application Publications section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("U.S. PATENT APPLICATION PUBLICATIONS", MARGINS.left, y);
  y += 15;

  // Table header for publications
  drawTableHeader(doc, y, [
    { text: "Examiner\nInitials", width: COL_WIDTHS.examinerInit },
    { text: "Cite\nNo.", width: COL_WIDTHS.cite },
    { text: "Publication Number", width: COL_WIDTHS.documentNumber },
    { text: "Kind\nCode", width: 35 },
    { text: "Publication Date", width: COL_WIDTHS.publicationDate },
    { text: "Name of Patentee or Applicant", width: COL_WIDTHS.patentee },
    { text: "Pages, Columns,\nLines", width: COL_WIDTHS.pagesColumns },
  ]);
  y += 30;

  // Add US PG Pub rows
  citeNo = 1;
  for (const citation of ids.usPgPubDocuments) {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top + 20;
    }
    drawCitationRow(doc, y, citeNo, citation, 'us_pgpub');
    y += LINE_HEIGHT + 2;
    citeNo++;
  }

  // Add empty rows
  while (citeNo <= 3) {
    drawEmptyRow(doc, y);
    y += LINE_HEIGHT + 2;
    citeNo++;
  }
}

/**
 * Add Foreign Patent Documents section
 */
function addForeignPatentsSection(doc: jsPDF, ids: IDSDocument): void {
  let y = 170;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("FOREIGN PATENT DOCUMENTS", MARGINS.left, y);
  y += 15;

  // Table header
  drawTableHeader(doc, y, [
    { text: "Examiner\nInitials", width: COL_WIDTHS.examinerInit },
    { text: "Cite\nNo.", width: COL_WIDTHS.cite },
    { text: "Foreign Document\nNumber", width: 100 },
    { text: "Country\nCode", width: 45 },
    { text: "Kind\nCode", width: 35 },
    { text: "Publication\nDate", width: 60 },
    { text: "Name of Patentee or\nApplicant", width: 110 },
    { text: "Translation\nYes/No", width: COL_WIDTHS.translation },
  ]);
  y += 30;

  let citeNo = 1;
  for (const citation of ids.foreignPatentDocuments) {
    if (y > PAGE_HEIGHT - 200) {
      doc.addPage();
      y = MARGINS.top + 20;
    }
    drawForeignCitationRow(doc, y, citeNo, citation);
    y += LINE_HEIGHT + 2;
    citeNo++;
  }

  // Add empty rows
  while (citeNo <= 3) {
    drawEmptyRow(doc, y);
    y += LINE_HEIGHT + 2;
    citeNo++;
  }
}

/**
 * Add Non-Patent Literature section
 */
function addNPLSection(doc: jsPDF, ids: IDSDocument): void {
  let y = doc.internal.pageSize.height / 2; // Start in middle of page

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("NON-PATENT LITERATURE DOCUMENTS", MARGINS.left, y);
  y += 15;

  // Table header
  drawTableHeader(doc, y, [
    { text: "Examiner\nInitials", width: COL_WIDTHS.examinerInit },
    { text: "Cite\nNo.", width: COL_WIDTHS.cite },
    { text: "Include name of the author (in CAPITAL LETTERS), title of the article (when appropriate),\ntitle of the item (book, magazine, journal, serial, symposium, catalog, etc.), date,\npage(s), volume-issue number(s), publisher, city and/or country where published.", width: 450 },
  ]);
  y += 40;

  let citeNo = 1;
  for (const citation of ids.nonPatentLiterature) {
    if (y > PAGE_HEIGHT - 100) {
      doc.addPage();
      y = MARGINS.top + 20;
    }
    drawNPLRow(doc, y, citeNo, citation);
    y += LINE_HEIGHT * 2;
    citeNo++;
  }
}

/**
 * Add certification page
 */
function addCertificationPage(doc: jsPDF, ids: IDSDocument, inventor?: InventorProfile): void {
  let y = MARGINS.top + 40;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("CERTIFICATION STATEMENT", PAGE_WIDTH / 2, y, { align: "center" });
  y += 30;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const certText = `The undersigned (the applicant or the applicant's representative) hereby certifies that:

(1) Each item of information contained in this Information Disclosure Statement was first cited in any communication from a foreign patent office in a counterpart foreign application not more than three months prior to the filing of this Information Disclosure Statement, or

(2) No item of information contained in this Information Disclosure Statement was cited in a communication from a foreign patent office in a counterpart foreign application, and, to the knowledge of the person signing this certification after making reasonable inquiry, no item of information contained in this Information Disclosure Statement was known to any individual designated in 37 CFR 1.56(c) more than three months prior to the filing of this Information Disclosure Statement.

This statement is a certification under 37 CFR 1.97(e)(1) or (2).`;

  const lines = doc.splitTextToSize(certText, PAGE_WIDTH - MARGINS.left - MARGINS.right);
  lines.forEach((line: string) => {
    doc.text(line, MARGINS.left, y);
    y += LINE_HEIGHT;
  });

  y += 30;

  // Fee statement
  doc.setFont("helvetica", "bold");
  doc.text("FEE STATEMENT", MARGINS.left, y);
  y += 15;

  doc.setFont("helvetica", "normal");
  doc.text("[ ] A fee is not required under 37 CFR 1.97(b)(1) or (2).", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("[ ] A fee is required under 37 CFR 1.17(p).", MARGINS.left, y);
  y += LINE_HEIGHT;
  doc.text("[ ] A request for consideration under 37 CFR 1.97(c) or (d) is submitted.", MARGINS.left, y);

  y += 40;

  // Signature block
  doc.setFont("helvetica", "bold");
  doc.text("SIGNATURE", MARGINS.left, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.text("Signature: _______________________________________", MARGINS.left, y);
  y += 20;

  doc.text(`Typed or printed name: ${ids.signatureName || '_______________________________________'}`, MARGINS.left, y);
  y += 20;

  doc.text(`Date: ${ids.certificationDate || '_______________________________________'}`, MARGINS.left, y);
  y += 20;

  if (ids.registrationNumber) {
    doc.text(`Registration Number: ${ids.registrationNumber}`, MARGINS.left, y);
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Draw table header row
 */
function drawTableHeader(
  doc: jsPDF,
  y: number,
  columns: { text: string; width: number }[]
): void {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);

  let x = MARGINS.left;
  const headerHeight = 25;

  // Draw header box
  doc.rect(x, y, PAGE_WIDTH - MARGINS.left - MARGINS.right, headerHeight);

  for (const col of columns) {
    // Draw column border
    doc.line(x, y, x, y + headerHeight);

    // Draw text (handle multi-line)
    const lines = col.text.split('\n');
    const textY = y + (headerHeight / 2) - ((lines.length - 1) * 4);
    lines.forEach((line, i) => {
      doc.text(line, x + col.width / 2, textY + (i * 8), { align: "center" });
    });

    x += col.width;
  }
}

/**
 * Draw a citation row
 */
function drawCitationRow(
  doc: jsPDF,
  y: number,
  citeNo: number,
  citation: IDSCitation,
  type: 'us_patent' | 'us_pgpub'
): void {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  let x = MARGINS.left;

  // Examiner initials (empty box)
  doc.rect(x, y - 8, COL_WIDTHS.examinerInit, LINE_HEIGHT);
  x += COL_WIDTHS.examinerInit;

  // Cite number
  doc.text(String(citeNo), x + 12, y, { align: "center" });
  x += COL_WIDTHS.cite;

  // Document number
  const docNum = citation.documentNumber.replace(/^US/, '');
  doc.text(docNum, x + 5, y);
  x += COL_WIDTHS.documentNumber;

  // Kind code
  const kindCode = extractKindCode(citation.documentNumber);
  doc.text(kindCode, x + 17, y, { align: "center" });
  x += 35;

  // Publication date
  doc.text(formatDate(citation.publicationDate), x + 5, y);
  x += COL_WIDTHS.publicationDate;

  // Patentee (truncate if too long)
  const patentee = truncateText(citation.patentee, 25);
  doc.text(patentee, x + 5, y);
  x += COL_WIDTHS.patentee;

  // Pages/columns
  doc.text(citation.pagesColumnsLines || '', x + 5, y);
}

/**
 * Draw a foreign citation row
 */
function drawForeignCitationRow(
  doc: jsPDF,
  y: number,
  citeNo: number,
  citation: IDSCitation
): void {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  let x = MARGINS.left;

  // Examiner initials
  doc.rect(x, y - 8, COL_WIDTHS.examinerInit, LINE_HEIGHT);
  x += COL_WIDTHS.examinerInit;

  // Cite number
  doc.text(String(citeNo), x + 12, y, { align: "center" });
  x += COL_WIDTHS.cite;

  // Document number
  doc.text(citation.documentNumber, x + 5, y);
  x += 100;

  // Country code
  doc.text(citation.countryCode, x + 22, y, { align: "center" });
  x += 45;

  // Kind code
  const kindCode = extractKindCode(citation.documentNumber);
  doc.text(kindCode, x + 17, y, { align: "center" });
  x += 35;

  // Publication date
  doc.text(formatDate(citation.publicationDate), x + 5, y);
  x += 60;

  // Patentee
  const patentee = truncateText(citation.patentee, 20);
  doc.text(patentee, x + 5, y);
  x += 110;

  // Translation
  doc.text(citation.translationAttached ? 'Yes' : 'No', x + 27, y, { align: "center" });
}

/**
 * Draw NPL citation row
 */
function drawNPLRow(
  doc: jsPDF,
  y: number,
  citeNo: number,
  citation: IDSNPLCitation
): void {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  let x = MARGINS.left;

  // Examiner initials
  doc.rect(x, y - 8, COL_WIDTHS.examinerInit, LINE_HEIGHT * 2);
  x += COL_WIDTHS.examinerInit;

  // Cite number
  doc.text(String(citeNo), x + 12, y, { align: "center" });
  x += COL_WIDTHS.cite;

  // Format NPL description
  let description = '';
  if (citation.author) {
    description += citation.author.toUpperCase() + ', ';
  }
  description += '"' + citation.documentDescription + '"';
  if (citation.publisher) {
    description += ', ' + citation.publisher;
  }
  if (citation.publicationDate) {
    description += ', ' + citation.publicationDate;
  }
  if (citation.relevantPages) {
    description += ', pp. ' + citation.relevantPages;
  }

  const lines = doc.splitTextToSize(description, 440);
  lines.slice(0, 2).forEach((line: string, i: number) => {
    doc.text(line, x + 5, y + (i * LINE_HEIGHT));
  });
}

/**
 * Draw an empty row for user to fill in
 */
function drawEmptyRow(doc: jsPDF, y: number): void {
  doc.setDrawColor(200);
  doc.setLineWidth(0.25);
  doc.line(MARGINS.left, y + 4, PAGE_WIDTH - MARGINS.right, y + 4);
}

/**
 * Extract kind code from patent number
 */
function extractKindCode(patentNumber: string): string {
  const match = patentNumber.match(/([A-Z]\d?)$/);
  return match ? match[1] : '';
}

/**
 * Format date for display
 */
function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

/**
 * Truncate text to fit in column
 */
function truncateText(text: string, maxLen: number): string {
  if (!text) return '';
  if (text.length <= maxLen) return text;
  return text.substring(0, maxLen - 2) + '..';
}

// ============================================
// EXPORTS
// ============================================

export default {
  generateIDSPDF,
  generateIDSFormA,
  generateIDSFormB,
};
