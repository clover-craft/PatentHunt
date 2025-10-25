import { jsPDF } from "jspdf";
import JSZip from "jszip";
import type { PatentIdea, InventorProfile } from "@shared/schema";
import {
  generateADS,
  type ADSConfig,
} from "./templates/generate-ads";
import {
  generateAbstract,
  type AbstractConfig,
} from "./templates/generate-abstract";
import {
  generateDrawingsDescription,
  type DrawingsConfig,
} from "./templates/generate-drawings";
import {
  generateClaims,
  type ClaimsConfig,
} from "./templates/generate-claims";
import {
  generateSpecification,
  type SpecificationConfig,
} from "./templates/generate-specification";

export type DocumentFormat = "individual" | "combined" | "both";
export type DocumentType = "ads" | "specification" | "claims" | "abstract" | "drawings";

export interface USPTOGenerationConfig {
  patentIdea: PatentIdea;
  inventor: InventorProfile;
  filingDate?: Date;
  format: DocumentFormat;
  documents?: DocumentType[]; // Optional filter for which documents to generate
}

export interface GeneratedDocument {
  name: string;
  pdf: jsPDF;
  buffer: Buffer;
}

export interface USPTOGenerationResult {
  individual?: GeneratedDocument[];
  combined?: GeneratedDocument;
  zip?: Buffer;
  format: DocumentFormat;
}

/**
 * Main orchestrator for generating USPTO patent documents
 * 
 * Generates 5 individual PDFs and optionally combines them:
 * 1. Application Data Sheet (ADS)
 * 2. Specification
 * 3. Claims
 * 4. Abstract
 * 5. Drawings Description
 * 
 * Supports three output formats:
 * - individual: 5 separate PDFs in a ZIP file
 * - combined: Single merged PDF with all documents
 * - both: ZIP file containing 5 individual PDFs + 1 combined PDF
 */
export class USPTODocumentsGenerator {
  private config: USPTOGenerationConfig;
  private filingDate: Date;
  
  constructor(config: USPTOGenerationConfig) {
    this.config = config;
    this.filingDate = config.filingDate || new Date();
  }
  
  /**
   * Generate all requested USPTO documents
   */
  async generate(): Promise<USPTOGenerationResult> {
    const { format } = this.config;
    
    // Generate individual documents
    const individual = await this.generateIndividualDocuments();
    
    let combined: GeneratedDocument | undefined;
    let zip: Buffer | undefined;
    
    // Handle different format options
    if (format === "combined" || format === "both") {
      combined = await this.mergePDFs(individual);
    }
    
    if (format === "individual" || format === "both") {
      zip = await this.createZip(individual, combined);
    }
    
    return {
      individual: format === "individual" || format === "both" ? individual : undefined,
      combined: format === "combined" ? combined : undefined,
      zip,
      format,
    };
  }
  
  /**
   * Generate all 5 individual PDF documents
   */
  private async generateIndividualDocuments(): Promise<GeneratedDocument[]> {
    const { patentIdea, inventor, documents } = this.config;
    const { usptoDocuments } = patentIdea;
    
    if (!usptoDocuments) {
      throw new Error("Patent idea missing USPTO documents configuration");
    }
    
    const generatedDocs: GeneratedDocument[] = [];
    const shouldGenerate = (type: DocumentType) => !documents || documents.includes(type);
    
    // 1. Application Data Sheet (ADS)
    if (shouldGenerate("ads")) {
      const adsConfig: ADSConfig = {
        title: patentIdea.title,
        inventor,
        filingDate: this.filingDate,
        applicationType: "provisional",
        classification: usptoDocuments.classification,
        priority: usptoDocuments.priority ? {
          applicationNumber: usptoDocuments.priority.applicationNumber,
          filingDate: new Date(usptoDocuments.priority.filingDate),
          title: usptoDocuments.priority.title,
        } : undefined,
      };
      
      const pdf = generateADS(adsConfig);
      generatedDocs.push({
        name: "ApplicationDataSheet.pdf",
        pdf,
        buffer: Buffer.from(pdf.output("arraybuffer")),
      });
    }
    
    // 2. Specification
    if (shouldGenerate("specification")) {
      const specConfig: SpecificationConfig = {
        title: patentIdea.title,
        field: usptoDocuments.fieldOfInvention,
        background: usptoDocuments.background,
        summary: usptoDocuments.summary,
        detailedSections: usptoDocuments.detailedSections,
      };
      
      const pdf = generateSpecification(specConfig);
      generatedDocs.push({
        name: "Specification.pdf",
        pdf,
        buffer: Buffer.from(pdf.output("arraybuffer")),
      });
    }
    
    // 3. Claims
    if (shouldGenerate("claims")) {
      const claimsConfig: ClaimsConfig = {
        title: patentIdea.title,
        independent: usptoDocuments.claims.independent,
        dependent: usptoDocuments.claims.dependent,
      };
      
      const pdf = generateClaims(claimsConfig);
      generatedDocs.push({
        name: "Claims.pdf",
        pdf,
        buffer: Buffer.from(pdf.output("arraybuffer")),
      });
    }
    
    // 4. Abstract
    if (shouldGenerate("abstract")) {
      const abstractConfig: AbstractConfig = {
        title: patentIdea.title,
        abstract: usptoDocuments.abstract,
      };
      
      const pdf = generateAbstract(abstractConfig);
      generatedDocs.push({
        name: "Abstract.pdf",
        pdf,
        buffer: Buffer.from(pdf.output("arraybuffer")),
      });
    }
    
    // 5. Drawings Description
    if (shouldGenerate("drawings")) {
      const drawingsConfig: DrawingsConfig = {
        title: patentIdea.title,
        figures: usptoDocuments.figures,
      };
      
      const pdf = generateDrawingsDescription(drawingsConfig);
      generatedDocs.push({
        name: "DrawingsDescription.pdf",
        pdf,
        buffer: Buffer.from(pdf.output("arraybuffer")),
      });
    }
    
    return generatedDocs;
  }
  
  /**
   * Generate combined PDF using existing single-PDF generator
   * 
   * Note: We use the existing generateSingleUSPTOPDF function instead of merging
   * the 5 individual PDFs because jsPDF doesn't support true PDF merging.
   * For future improvement, consider using pdf-lib library for PDF manipulation.
   */
  private async mergePDFs(documents: GeneratedDocument[]): Promise<GeneratedDocument> {
    const { generateSingleUSPTOPDF } = await import("../uspto-single-pdf");
    const { patentIdea, inventor } = this.config;
    const { usptoDocuments } = patentIdea;
    
    if (!usptoDocuments) {
      throw new Error("Patent idea missing USPTO documents configuration");
    }
    
    // Transform claims to string format
    const independentClaimStrings = usptoDocuments.claims.independent.map(c =>
      `${c.preamble}, comprising: ${c.elements.join('; ')}${c.wherein ? '; wherein ' + c.wherein : ''}.`
    );
    
    const dependentClaimStrings = usptoDocuments.claims.dependent.map(d =>
      `The system of claim ${d.dependsOn}, ${d.limitation}.`
    );
    
    // Use existing single-PDF generator for combined document
    const combinedPDF = generateSingleUSPTOPDF(
      patentIdea.title,
      inventor,
      {
        fieldOfInvention: usptoDocuments.fieldOfInvention,
        background: usptoDocuments.background,
        summary: usptoDocuments.summary,
        detailedDescription: usptoDocuments.detailedSections,
        claims: [...independentClaimStrings, ...dependentClaimStrings],
        abstract: usptoDocuments.abstract,
        drawingDescriptions: usptoDocuments.figures.map(f => ({
          figNumber: f.number,
          description: `${f.title}: ${f.description}`,
        })),
      },
      this.filingDate.toLocaleDateString()
    );
    
    return {
      name: "Complete-Patent-Application.pdf",
      pdf: combinedPDF,
      buffer: Buffer.from(combinedPDF.output("arraybuffer")),
    };
  }
  
  /**
   * Create ZIP file containing individual PDFs and optionally the combined PDF
   */
  private async createZip(
    individual: GeneratedDocument[],
    combined?: GeneratedDocument
  ): Promise<Buffer> {
    const zip = new JSZip();
    
    // Add individual documents
    individual.forEach(doc => {
      zip.file(doc.name, doc.buffer);
    });
    
    // Add combined document if provided
    if (combined) {
      zip.file(combined.name, combined.buffer);
    }
    
    // Generate ZIP buffer
    return zip.generateAsync({ type: "nodebuffer" });
  }
  
  /**
   * Generate filename based on patent title and format
   */
  static generateFilename(patentTitle: string, format: DocumentFormat, extension: "pdf" | "zip"): string {
    const sanitized = patentTitle
      .replace(/[^a-zA-Z0-9\s-]/g, "")
      .replace(/\s+/g, "_")
      .substring(0, 50);
    
    const timestamp = Date.now();
    
    if (format === "combined") {
      return `${sanitized}_USPTO_Complete_${timestamp}.pdf`;
    } else if (format === "individual") {
      return `${sanitized}_USPTO_Individual_${timestamp}.zip`;
    } else {
      return `${sanitized}_USPTO_All_Documents_${timestamp}.zip`;
    }
  }
}
