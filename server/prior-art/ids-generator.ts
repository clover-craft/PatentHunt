/**
 * IDS (Information Disclosure Statement) Generator
 *
 * Generates USPTO-compliant IDS form (SB/08) data
 * for filing with patent applications.
 */

import { type PriorArtResult } from "./search-engine";

export interface IDSCitation {
  documentNumber: string;
  countryCode: string;
  publicationDate: string;
  patentee: string; // Inventor or assignee name
  pagesColumnsLines?: string;
  relevantFigures?: string;
  translationAttached?: boolean;
  examinerInitial?: string;
}

export interface IDSDocument {
  formType: 'SB08';
  formVersion: '2024-01'; // USPTO form version

  // Application Information
  applicationNumber?: string;
  filingDate?: string;
  confirmationNumber?: string;

  // Inventor Information
  firstNamedInventor: string;
  artUnitNumber?: string;
  examinerName?: string;
  docketNumber?: string;

  // Citations
  usPatentDocuments: IDSCitation[];
  usPgPubDocuments: IDSCitation[]; // US Patent Application Publications
  foreignPatentDocuments: IDSCitation[];
  nonPatentLiterature: IDSNPLCitation[];

  // Certification
  certificationDate: string;
  signatureName: string;
  registrationNumber?: string;

  // Metadata
  totalCitations: number;
  generatedAt: string;
}

export interface IDSNPLCitation {
  documentDescription: string;
  author?: string;
  publicationDate?: string;
  publisher?: string;
  relevantPages?: string;
}

export interface InventorProfile {
  firstName: string;
  lastName: string;
  middleName?: string;
  registrationNumber?: string;
}

/**
 * Generate IDS document from prior art results
 */
export function generateIDS(
  selectedPriorArt: PriorArtResult[],
  inventorProfile: InventorProfile,
  applicationInfo?: {
    applicationNumber?: string;
    filingDate?: string;
    artUnitNumber?: string;
    examinerName?: string;
    docketNumber?: string;
  }
): IDSDocument {
  const usPatentDocuments: IDSCitation[] = [];
  const usPgPubDocuments: IDSCitation[] = [];
  const foreignPatentDocuments: IDSCitation[] = [];
  const nonPatentLiterature: IDSNPLCitation[] = [];

  // Sort prior art into appropriate categories
  for (const result of selectedPriorArt) {
    if (!result.patentNumber) {
      // Non-patent literature
      nonPatentLiterature.push({
        documentDescription: result.title,
        publicationDate: result.publicationDate,
        relevantPages: result.matchedClaims.join(', ') || undefined,
      });
      continue;
    }

    const citation = mapToIDSCitation(result);

    if (isUSPatent(result.patentNumber)) {
      usPatentDocuments.push(citation);
    } else if (isUSPGPub(result.patentNumber)) {
      usPgPubDocuments.push(citation);
    } else {
      foreignPatentDocuments.push(citation);
    }
  }

  // Sort by document number
  usPatentDocuments.sort((a, b) => a.documentNumber.localeCompare(b.documentNumber));
  usPgPubDocuments.sort((a, b) => a.documentNumber.localeCompare(b.documentNumber));
  foreignPatentDocuments.sort((a, b) => a.countryCode.localeCompare(b.countryCode));

  const fullName = [inventorProfile.firstName, inventorProfile.middleName, inventorProfile.lastName]
    .filter(Boolean)
    .join(' ');

  return {
    formType: 'SB08',
    formVersion: '2024-01',

    applicationNumber: applicationInfo?.applicationNumber,
    filingDate: applicationInfo?.filingDate,
    confirmationNumber: undefined,

    firstNamedInventor: fullName,
    artUnitNumber: applicationInfo?.artUnitNumber,
    examinerName: applicationInfo?.examinerName,
    docketNumber: applicationInfo?.docketNumber,

    usPatentDocuments,
    usPgPubDocuments,
    foreignPatentDocuments,
    nonPatentLiterature,

    certificationDate: new Date().toISOString().split('T')[0],
    signatureName: fullName,
    registrationNumber: inventorProfile.registrationNumber,

    totalCitations:
      usPatentDocuments.length +
      usPgPubDocuments.length +
      foreignPatentDocuments.length +
      nonPatentLiterature.length,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Map PriorArtResult to IDS citation format
 */
function mapToIDSCitation(result: PriorArtResult): IDSCitation {
  const patentNumber = result.patentNumber || '';
  const countryCode = extractCountryCode(patentNumber);

  return {
    documentNumber: formatDocumentNumber(patentNumber),
    countryCode,
    publicationDate: formatIDSDate(result.publicationDate),
    patentee: result.assignee || result.inventors?.join('; ') || 'Unknown',
    pagesColumnsLines: result.matchedClaims.length > 0
      ? `Claims: ${result.matchedClaims.join(', ')}`
      : undefined,
    translationAttached: countryCode !== 'US' && !isEnglishCountry(countryCode) ? false : undefined,
  };
}

/**
 * Check if patent number is a US patent
 */
function isUSPatent(patentNumber: string): boolean {
  // US patents: US1234567, US1234567B1, US1234567B2, USRE12345
  return /^US\d{6,8}[A-Z]?\d?$/.test(patentNumber) ||
    /^USRE\d{5,6}$/.test(patentNumber);
}

/**
 * Check if patent number is a US Pre-Grant Publication
 */
function isUSPGPub(patentNumber: string): boolean {
  // US PGPub: US2024/0123456, US20240123456A1
  return /^US20\d{2}\/?\d{6,7}/.test(patentNumber);
}

/**
 * Extract country code from patent number
 */
function extractCountryCode(patentNumber: string): string {
  const match = patentNumber.match(/^([A-Z]{2})/);
  return match ? match[1] : 'US';
}

/**
 * Format document number for IDS
 */
function formatDocumentNumber(patentNumber: string): string {
  // Remove country code prefix for US patents
  if (patentNumber.startsWith('US')) {
    return patentNumber.substring(2);
  }
  return patentNumber;
}

/**
 * Format date for IDS (MM-DD-YYYY)
 */
function formatIDSDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const year = date.getFullYear();
    return `${month}-${day}-${year}`;
  } catch {
    return dateString;
  }
}

/**
 * Check if country uses English as primary patent language
 */
function isEnglishCountry(countryCode: string): boolean {
  return ['US', 'GB', 'AU', 'CA', 'NZ', 'IN', 'SG'].includes(countryCode);
}

/**
 * Generate IDS form data as formatted text (for PDF generation)
 */
export function generateIDSFormText(ids: IDSDocument): string {
  const lines: string[] = [];

  // Header
  lines.push('INFORMATION DISCLOSURE STATEMENT BY APPLICANT');
  lines.push('(Not for submission under 37 CFR 1.99)');
  lines.push('');
  lines.push(`Form PTO/SB/08 (${ids.formVersion})`);
  lines.push('');

  // Application Information
  lines.push('─'.repeat(60));
  lines.push('APPLICATION INFORMATION');
  lines.push('─'.repeat(60));
  if (ids.applicationNumber) lines.push(`Application Number: ${ids.applicationNumber}`);
  if (ids.filingDate) lines.push(`Filing Date: ${ids.filingDate}`);
  lines.push(`First Named Inventor: ${ids.firstNamedInventor}`);
  if (ids.artUnitNumber) lines.push(`Art Unit: ${ids.artUnitNumber}`);
  if (ids.examinerName) lines.push(`Examiner Name: ${ids.examinerName}`);
  if (ids.docketNumber) lines.push(`Docket Number: ${ids.docketNumber}`);
  lines.push('');

  // U.S. Patents
  if (ids.usPatentDocuments.length > 0) {
    lines.push('─'.repeat(60));
    lines.push('U.S. PATENTS');
    lines.push('─'.repeat(60));
    lines.push('');
    lines.push('| Cite | Document Number | Publication Date | Name of Patentee |');
    lines.push('|------|-----------------|------------------|------------------|');

    ids.usPatentDocuments.forEach((doc, index) => {
      lines.push(`| ${index + 1}    | ${doc.documentNumber.padEnd(15)} | ${doc.publicationDate} | ${doc.patentee.substring(0, 18)} |`);
    });
    lines.push('');
  }

  // U.S. Patent Application Publications
  if (ids.usPgPubDocuments.length > 0) {
    lines.push('─'.repeat(60));
    lines.push('U.S. PATENT APPLICATION PUBLICATIONS');
    lines.push('─'.repeat(60));
    lines.push('');
    lines.push('| Cite | Document Number | Publication Date | Name of Patentee |');
    lines.push('|------|-----------------|------------------|------------------|');

    ids.usPgPubDocuments.forEach((doc, index) => {
      const citeNum = ids.usPatentDocuments.length + index + 1;
      lines.push(`| ${citeNum}    | ${doc.documentNumber.padEnd(15)} | ${doc.publicationDate} | ${doc.patentee.substring(0, 18)} |`);
    });
    lines.push('');
  }

  // Foreign Patent Documents
  if (ids.foreignPatentDocuments.length > 0) {
    lines.push('─'.repeat(60));
    lines.push('FOREIGN PATENT DOCUMENTS');
    lines.push('─'.repeat(60));
    lines.push('');
    lines.push('| Cite | Country | Document Number | Publication Date | Name of Patentee |');
    lines.push('|------|---------|-----------------|------------------|------------------|');

    ids.foreignPatentDocuments.forEach((doc, index) => {
      const citeNum = ids.usPatentDocuments.length + ids.usPgPubDocuments.length + index + 1;
      lines.push(`| ${citeNum}    | ${doc.countryCode.padEnd(7)} | ${doc.documentNumber.padEnd(15)} | ${doc.publicationDate} | ${doc.patentee.substring(0, 18)} |`);
    });
    lines.push('');
  }

  // Non-Patent Literature
  if (ids.nonPatentLiterature.length > 0) {
    lines.push('─'.repeat(60));
    lines.push('NON-PATENT LITERATURE DOCUMENTS');
    lines.push('─'.repeat(60));
    lines.push('');

    ids.nonPatentLiterature.forEach((doc, index) => {
      const citeNum = ids.usPatentDocuments.length + ids.usPgPubDocuments.length +
        ids.foreignPatentDocuments.length + index + 1;
      lines.push(`${citeNum}. ${doc.documentDescription}`);
      if (doc.author) lines.push(`   Author: ${doc.author}`);
      if (doc.publicationDate) lines.push(`   Date: ${doc.publicationDate}`);
      if (doc.publisher) lines.push(`   Publisher: ${doc.publisher}`);
      lines.push('');
    });
  }

  // Certification
  lines.push('─'.repeat(60));
  lines.push('EXAMINER SIGNATURE');
  lines.push('─'.repeat(60));
  lines.push('');
  lines.push('Examiner Initial: ____________    Date: ____________');
  lines.push('');
  lines.push('');
  lines.push('─'.repeat(60));
  lines.push('CERTIFICATION STATEMENT');
  lines.push('─'.repeat(60));
  lines.push('');
  lines.push('I hereby certify that this Information Disclosure Statement is');
  lines.push('being filed in compliance with the requirements of 37 CFR 1.97');
  lines.push('and 1.98.');
  lines.push('');
  lines.push(`Signature: /s/ ${ids.signatureName}`);
  lines.push(`Date: ${ids.certificationDate}`);
  if (ids.registrationNumber) {
    lines.push(`Registration Number: ${ids.registrationNumber}`);
  }
  lines.push('');
  lines.push(`Total Citations: ${ids.totalCitations}`);
  lines.push(`Generated: ${ids.generatedAt}`);

  return lines.join('\n');
}

/**
 * Generate IDS as CSV for easy import
 */
export function generateIDSCSV(ids: IDSDocument): string {
  const rows: string[] = [];

  // Header
  rows.push('Type,Cite No,Country,Document Number,Publication Date,Name of Patentee,Relevant Pages');

  let citeNum = 1;

  // U.S. Patents
  for (const doc of ids.usPatentDocuments) {
    rows.push([
      'US Patent',
      citeNum++,
      'US',
      doc.documentNumber,
      doc.publicationDate,
      `"${doc.patentee.replace(/"/g, '""')}"`,
      doc.pagesColumnsLines || '',
    ].join(','));
  }

  // U.S. PGPub
  for (const doc of ids.usPgPubDocuments) {
    rows.push([
      'US PGPub',
      citeNum++,
      'US',
      doc.documentNumber,
      doc.publicationDate,
      `"${doc.patentee.replace(/"/g, '""')}"`,
      doc.pagesColumnsLines || '',
    ].join(','));
  }

  // Foreign Patents
  for (const doc of ids.foreignPatentDocuments) {
    rows.push([
      'Foreign Patent',
      citeNum++,
      doc.countryCode,
      doc.documentNumber,
      doc.publicationDate,
      `"${doc.patentee.replace(/"/g, '""')}"`,
      doc.pagesColumnsLines || '',
    ].join(','));
  }

  // NPL
  for (const doc of ids.nonPatentLiterature) {
    rows.push([
      'NPL',
      citeNum++,
      '',
      `"${doc.documentDescription.replace(/"/g, '""')}"`,
      doc.publicationDate || '',
      doc.author || '',
      doc.relevantPages || '',
    ].join(','));
  }

  return rows.join('\n');
}

/**
 * Validate IDS document completeness
 */
export interface IDSValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateIDS(ids: IDSDocument): IDSValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required fields
  if (!ids.firstNamedInventor) {
    errors.push('First named inventor is required');
  }

  if (ids.totalCitations === 0) {
    errors.push('At least one citation is required');
  }

  // Check for duplicate citations
  const allDocNumbers = [
    ...ids.usPatentDocuments.map(d => d.documentNumber),
    ...ids.usPgPubDocuments.map(d => d.documentNumber),
    ...ids.foreignPatentDocuments.map(d => d.documentNumber),
  ];

  const seen = new Set<string>();
  for (const num of allDocNumbers) {
    if (seen.has(num)) {
      warnings.push(`Duplicate citation: ${num}`);
    }
    seen.add(num);
  }

  // Check for missing dates
  const allCitations = [...ids.usPatentDocuments, ...ids.usPgPubDocuments, ...ids.foreignPatentDocuments];
  for (const citation of allCitations) {
    if (!citation.publicationDate || citation.publicationDate === 'Unknown') {
      warnings.push(`Missing publication date for: ${citation.documentNumber}`);
    }
  }

  // Check for foreign patent translation requirement
  for (const citation of ids.foreignPatentDocuments) {
    if (!isEnglishCountry(citation.countryCode) && citation.translationAttached === false) {
      warnings.push(`Translation may be required for: ${citation.countryCode} ${citation.documentNumber}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

export default {
  generateIDS,
  generateIDSFormText,
  generateIDSCSV,
  validateIDS,
};
