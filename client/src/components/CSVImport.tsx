import { useState, type ChangeEvent } from "react";
import Papa from "papaparse";
import { Upload, X, FileSpreadsheet, Check, CheckSquare, Square, ClipboardPaste, FileText, Lightbulb, FlaskConical, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PatentGenerationRequest } from "@shared/schema";

interface CSVImportProps {
  onQueriesImported: (queries: PatentGenerationRequest[], contextNotes?: string) => void;
}

interface ParseResult {
  queries: PatentGenerationRequest[];
  contextNotes?: string;
}

function parseMarkdownTable(text: string): { rows: any[], tableEndIndex: number } {
  const lines = text.split('\n');
  const rows: any[] = [];
  let headers: string[] = [];
  let tableStartIndex = -1;
  let tableEndIndex = -1;
  
  // Find the markdown table
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for header row with pipes
    if (line.includes('|') && !line.startsWith('|---') && !line.startsWith('|-') && tableStartIndex === -1) {
      // Extract headers
      headers = line
        .split('|')
        .map(h => h.trim())
        .filter(h => h.length > 0)
        .map(h => h.toLowerCase());
      
      if (headers.length > 0) {
        tableStartIndex = i;
        continue;
      }
    }
    
    // Skip alignment row (e.g., |---|---|)
    if (tableStartIndex !== -1 && line.match(/^\|?[\s-:|]+\|[\s-:|]+/)) {
      continue;
    }
    
    // Parse data rows
    if (tableStartIndex !== -1 && line.includes('|')) {
      const cells = line
        .split('|')
        .map(c => c.trim())
        .filter((_, idx, arr) => {
          // Filter out empty cells at the start/end (from leading/trailing pipes)
          return idx > 0 && idx < arr.length - 1 || arr.length === headers.length;
        });
      
      if (cells.length === headers.length) {
        const row: any = {};
        headers.forEach((header, idx) => {
          row[header] = cells[idx];
        });
        rows.push(row);
      }
    } else if (tableStartIndex !== -1 && rows.length > 0) {
      // Table ended
      tableEndIndex = i;
      break;
    }
  }
  
  return { rows, tableEndIndex: tableEndIndex === -1 ? lines.length : tableEndIndex };
}

function parseCSV(text: string): ParseResult {
  const queries: PatentGenerationRequest[] = [];
  let contextNotes: string | undefined;
  let additionalContext: string[] = [];
  
  const lines = text.split('\n');
  let tableEndIndex = -1;
  
  // Check if this is a markdown table (has pipe delimiters)
  const hasMarkdownTable = lines.some(line => 
    line.includes('|') && 
    (line.toLowerCase().includes('industry') || line.toLowerCase().includes('subdomain'))
  );
  
  if (hasMarkdownTable) {
    // Parse markdown table
    const { rows, tableEndIndex: mdTableEnd } = parseMarkdownTable(text);
    tableEndIndex = mdTableEnd;
    
    for (const row of rows) {
      // Try different column name variations
      const industry = row.industry || row['industry'] || '';
      const subdomain = row.subdomain || row['sub-domain'] || row['sub domain'] || '';
      const problem = row.problem || row['problem description'] || '';
      const patentableSolution = row['patentable solution?'] || row['patentable solution'] || row['patentable idea'] || '';
      const whyValued = row["why he'd value it"] || row['why valued'] || row['value'] || '';
      
      if (industry && subdomain && problem && problem.length >= 10) {
        // Build enhanced problem description with "Why He'd Value It" context
        let enhancedProblem = problem.trim();
        if (whyValued) {
          additionalContext.push(`**${industry} - ${subdomain}**: ${whyValued}`);
        }
        
        queries.push({
          industry: industry.trim(),
          subdomain: subdomain.trim(),
          problem: enhancedProblem,
          patentableSolution: patentableSolution ? patentableSolution.trim() : undefined,
          numIdeas: 5, // Default, will be overridden at submission with user's selection
        });
      }
    }
  } else {
    // Use PapaParse for CSV/TSV
    const result = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.toLowerCase().trim(),
    });

    if (result.errors.length > 0) {
      console.warn("CSV parsing warnings:", result.errors);
    }

    for (const row of result.data) {
      const rowData = row as any;
      
      // Try different column name variations
      const industry = rowData.industry || rowData['industry'] || '';
      const subdomain = rowData.subdomain || rowData['sub-domain'] || rowData['sub domain'] || '';
      const problem = rowData.problem || rowData['problem description'] || rowData['problem_description'] || rowData['description'] || '';
      const patentableSolution = rowData['patentable solution?'] || rowData['patentable solution'] || rowData['patentablesolution'] || rowData['patentable idea'] || rowData['solution'] || '';
      
      if (industry && subdomain && problem && problem.length >= 10) {
        queries.push({
          industry: industry.trim(),
          subdomain: subdomain.trim(),
          problem: problem.trim(),
          patentableSolution: patentableSolution ? patentableSolution.trim() : undefined,
          numIdeas: 5, // Default, will be overridden at submission with user's selection
        });
      }
    }
  }
  
  // Extract context notes from lines after the table
  // Find where the table ends by looking for markdown headers or paragraph blocks
  if (tableEndIndex === -1) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      // Detect markdown headers like "### Deeper Analysis" or "## Summary"
      if (line.match(/^#{1,6}\s+/)) {
        tableEndIndex = i;
        break;
      }
      // Detect paragraph blocks (lines starting with "- **" or just "**")
      if (line.match(/^[-\*]\s+\*\*/) || (line.startsWith('**') && !line.includes('|'))) {
        tableEndIndex = i;
        break;
      }
    }
  }
  
  // Build context notes
  let contextParts: string[] = [];
  
  // Add "Why He'd Value It" context if available
  if (additionalContext.length > 0) {
    contextParts.push('### Strategic Value Context\n');
    contextParts.push(additionalContext.join('\n\n'));
    contextParts.push('\n');
  }
  
  // Add extracted context notes from the document
  if (tableEndIndex !== -1) {
    const contextLines = lines.slice(tableEndIndex);
    const extractedContext = contextLines.join('\n').trim();
    if (extractedContext) {
      contextParts.push(extractedContext);
    }
  }
  
  if (contextParts.length > 0) {
    contextNotes = contextParts.join('\n').trim();
  }
  
  return { queries, contextNotes };
}

// Parse concatenated table format like "IndustrySubdomainProblemPatentable Solution?Why..."
function parseConcatenatedTable(text: string): ParseResult {
  const queries: PatentGenerationRequest[] = [];
  const additionalContext: string[] = [];
  
  const industryPrefixes = [
    'Pharma/CGT', 'MedTech/AI', 'BME/Pharma', 'Life Sciences',
    'Health Tech / IoT', 'Health Tech / AI', 'Health Tech/IoT', 'Health Tech/AI',
    'Longevity/Wellness', 'Biomedical Engineering', 'Data Infrastructure',
    'Computer Vision', 'Wellness Optimization', 'Distributed AI',
    'Pharma', 'MedTech', 'Diagnostics', 'BME', 'Robotics',
    'NeuroTech', 'BioProcessing', 'Biotech', 'AI/ML', 'Healthcare', 'AgTech',
    'Telehealth', 'FinTech', 'EdTech', 'CleanTech', 'SpaceTech',
    'Quantum Computing', 'Cybersecurity', 'Energy', 'Agriculture',
    'Manufacturing', 'Transportation', 'Aerospace', 'Defense',
  ];
  
  let cleanText = text
    .replace(/^Patent Opportunity Matrix\s*\n?/i, '')
    .replace(/^Industry\s*Subdomain\s*Problem\s*Patentable\s*Solution\??\s*Why[^\n]*\n?/i, '')
    .replace(/IndustrySubdomainProblemPatentable Solution\??Why[^A-Z]*/i, '')
    .trim();
  
  // Split by known industry patterns
  const industryPattern = new RegExp(
    `(${industryPrefixes.map(p => p.replace(/\//g, '\\/')).join('|')})`,
    'g'
  );
  
  // Find all industry markers and their positions
  const markers: { industry: string; startIndex: number }[] = [];
  let match;
  while ((match = industryPattern.exec(cleanText)) !== null) {
    markers.push({
      industry: match[1],
      startIndex: match.index
    });
  }
  
  // Extract entries between industry markers
  for (let i = 0; i < markers.length; i++) {
    const current = markers[i];
    const next = markers[i + 1];
    
    const entryStart = current.startIndex + current.industry.length;
    const entryEnd = next ? next.startIndex : cleanText.length;
    const entryText = cleanText.substring(entryStart, entryEnd).trim();
    
    if (!entryText) continue;
    
    // Parse: Subdomain followed by Problem followed by optional Solution and Why
    // Look for patterns like "ImmunotherapyHigh cost..." where subdomain runs into problem
    // Match subdomain: starts with capital, can have multiple words, ends when lowercase followed by capital
    const subdomainMatch = entryText.match(/^([A-Z][a-zA-Z\s&\/\-]+?)([A-Z][a-z])/);
    
    let subdomain = '';
    let restText = entryText;
    
    if (subdomainMatch) {
      subdomain = subdomainMatch[1].trim();
      // Get the rest starting from the second capture group (the start of problem)
      const matchEndPos = subdomainMatch.index! + subdomainMatch[1].length;
      restText = entryText.substring(matchEndPos);
    } else {
      // Fallback: try to extract first word as subdomain
      const firstWordMatch = entryText.match(/^([A-Z][a-zA-Z]+)\s*/);
      if (firstWordMatch) {
        subdomain = firstWordMatch[1];
        restText = entryText.substring(firstWordMatch[0].length);
      }
    }
    
    if (!subdomain || !restText) {
      // Ultimate fallback: use industry as subdomain, full text as problem
      queries.push({
        industry: current.industry,
        subdomain: current.industry,
        problem: entryText.substring(0, 200),
        numIdeas: 5,
      });
      continue;
    }
    
    // Find the patentable solution marker (Title followed by colon)
    // Pattern: "Solution Title: description text"
    const solutionPattern = /([A-Z][a-zA-Z\s\-]+):\s*([^A-Z].+?)(?=\s+[A-Z][a-z]|$)/;
    const solutionMatch = restText.match(solutionPattern);
    
    let problem = '';
    let solution = '';
    let whyValued = '';
    
    if (solutionMatch && solutionMatch.index !== undefined) {
      problem = restText.substring(0, solutionMatch.index).trim();
      solution = `${solutionMatch[1].trim()}: ${solutionMatch[2].trim()}`;
      whyValued = restText.substring(solutionMatch.index + solutionMatch[0].length).trim();
    } else {
      // No clear solution pattern found, use entire rest as problem
      problem = restText.substring(0, 300).trim();
    }
    
    if (problem.length >= 10) {
      if (whyValued && whyValued.length > 10) {
        additionalContext.push(`**${current.industry} - ${subdomain}**: ${whyValued}`);
      }
      
      queries.push({
        industry: current.industry,
        subdomain: subdomain,
        problem: problem,
        patentableSolution: solution || undefined,
        numIdeas: 5,
      });
    }
  }
  
  let contextNotes: string | undefined;
  if (additionalContext.length > 0) {
    contextNotes = '### Strategic Value Context\n' + additionalContext.join('\n\n');
  }
  
  return { queries, contextNotes };
}

function parseScientificProblems(text: string, defaultIndustry: string = "Science & Technology"): ParseResult {
  const queries: PatentGenerationRequest[] = [];
  
  const tableIndicators = [
    'Pharma/CGT', 'MedTech/AI', 'Diagnostics', 'BME/Pharma',
    'Longevity/Wellness', 'Health Tech', 'Biomedical Engineering',
    'Computer Vision', 'Wellness Optimization', 'Distributed AI',
    'Data Infrastructure', 'Telehealth',
  ];
  if (tableIndicators.some(ind => text.includes(ind))) {
    return parseConcatenatedTable(text);
  }
  
  // Remove the header if present
  let cleanText = text.replace(/^Top \d+ Scientific Problems[^:]*\d{4}/i, '').trim();
  
  // Split by pattern: Look for "Title Words Here:" followed by description
  // Each entry ends when we hit the next "Title:" pattern or end of text
  const entries: { title: string; description: string }[] = [];
  
  // Pattern to find all "Title: " markers (2+ capitalized words followed by colon)
  const titlePattern = /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*(?:\s+[a-z]+)*)\s*:\s*/g;
  
  const matches: { title: string; startIndex: number; endIndex: number }[] = [];
  let match;
  
  while ((match = titlePattern.exec(cleanText)) !== null) {
    matches.push({
      title: match[1].trim(),
      startIndex: match.index,
      endIndex: match.index + match[0].length
    });
  }
  
  // Extract descriptions between titles
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const next = matches[i + 1];
    
    const descStart = current.endIndex;
    const descEnd = next ? next.startIndex : cleanText.length;
    const description = cleanText.substring(descStart, descEnd).trim();
    
    if (current.title.length > 3 && description.length > 20) {
      entries.push({
        title: current.title,
        description: description
      });
    }
  }
  
  // Convert to queries
  for (const entry of entries) {
    queries.push({
      industry: defaultIndustry,
      subdomain: entry.title,
      problem: entry.description,
      numIdeas: 5,
    });
  }
  
  return { queries };
}

export function CSVImport({ onQueriesImported }: CSVImportProps) {
  const [queries, setQueries] = useState<PatentGenerationRequest[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [fileName, setFileName] = useState<string>("");
  const [pastedText, setPastedText] = useState<string>("");
  const [scientificProblemsText, setScientificProblemsText] = useState<string>("");
  const [contextNotes, setContextNotes] = useState<string | undefined>();
  const [ideasPerQuery, setIdeasPerQuery] = useState<number>(5);
  const [isAIParsing, setIsAIParsing] = useState(false);
  const { toast } = useToast();

  const processImportedData = async (text: string, sourceName: string) => {
    const parsed = parseCSV(text);
    
    if (parsed.queries.length === 0) {
      toast({
        title: "Standard parsing found no results",
        description: "Trying AI-powered smart parsing...",
      });
      setPastedText(text);
      await handleAIParse(text);
      return;
    }

    setQueries(parsed.queries);
    setContextNotes(parsed.contextNotes);
    setSelectedIndices(new Set(Array.from({ length: parsed.queries.length }, (_, i) => i)));
    setFileName(sourceName);
    
    const contextInfo = parsed.contextNotes ? " (with context notes)" : "";
    toast({
      title: "Data Imported Successfully",
      description: `Parsed ${parsed.queries.length} patent ${parsed.queries.length === 1 ? 'query' : 'queries'}${contextInfo}`,
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.csv', '.txt', '.tsv'];
    const isValid = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    
    if (!isValid) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a CSV, TXT, or TSV file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      processImportedData(text, file.name);
    };

    reader.onerror = () => {
      toast({
        title: "Error Reading File",
        description: "Failed to read file. Please try again.",
        variant: "destructive",
      });
    };

    reader.readAsText(file);
  };

  const handlePasteImport = () => {
    if (!pastedText.trim()) {
      toast({
        title: "No Data to Import",
        description: "Please paste some data first",
        variant: "destructive",
      });
      return;
    }

    processImportedData(pastedText, "Pasted Data");
    setPastedText("");
  };

  const handleAIParse = async (inputText?: string) => {
    const textToProcess = inputText || pastedText;
    if (!textToProcess.trim()) {
      toast({
        title: "No Data to Import",
        description: "Please paste some data first",
        variant: "destructive",
      });
      return;
    }

    setIsAIParsing(true);
    try {
      const response = await apiRequest("POST", "/api/parse-patent-text", { text: textToProcess });
      const data = await response.json();

      if (!data.entries || data.entries.length === 0) {
        toast({
          title: "No Entries Found",
          description: "AI could not extract any patent opportunities from the pasted text. Try rewording or restructuring.",
          variant: "destructive",
        });
        return;
      }

      const parsed: PatentGenerationRequest[] = data.entries
        .filter((e: any) => e.industry && e.subdomain && e.problem && e.problem.length >= 10)
        .map((e: any) => ({
          industry: e.industry.trim(),
          subdomain: e.subdomain.trim(),
          problem: e.problem.trim(),
          patentableSolution: e.patentableSolution?.trim() || undefined,
          numIdeas: 5,
        }));

      if (parsed.length === 0) {
        toast({
          title: "No Valid Entries",
          description: "Entries were found but none had sufficient data (industry, subdomain, and problem of at least 10 characters required).",
          variant: "destructive",
        });
        return;
      }

      const contextParts: string[] = [];
      const strategicValues = data.entries
        .filter((e: any) => e.strategicValue)
        .map((e: any) => `**${e.industry} - ${e.subdomain}**: ${e.strategicValue}`);

      if (strategicValues.length > 0) {
        contextParts.push('### Strategic Value Context\n');
        contextParts.push(strategicValues.join('\n\n'));
      }

      if (data.contextNotes) {
        contextParts.push('\n' + data.contextNotes);
      }

      setQueries(parsed);
      setContextNotes(contextParts.length > 0 ? contextParts.join('\n').trim() : undefined);
      setSelectedIndices(new Set(Array.from({ length: parsed.length }, (_, i) => i)));
      setFileName("AI-Parsed Data");
      setPastedText("");

      toast({
        title: "AI Parsing Complete",
        description: `Extracted ${parsed.length} patent ${parsed.length === 1 ? 'opportunity' : 'opportunities'} from your text`,
      });
    } catch (error: any) {
      toast({
        title: "AI Parsing Failed",
        description: error.message || "Could not parse text with AI. Try the standard import instead.",
        variant: "destructive",
      });
    } finally {
      setIsAIParsing(false);
    }
  };

  const handleScientificProblemsImport = () => {
    if (!scientificProblemsText.trim()) {
      toast({
        title: "No Data to Import",
        description: "Please paste scientific problems first",
        variant: "destructive",
      });
      return;
    }

    const parsed = parseScientificProblems(scientificProblemsText);
    
    if (parsed.queries.length === 0) {
      toast({
        title: "No Problems Found",
        description: "Could not parse scientific problems. Ensure format is 'Title: Description' with proper capitalization.",
        variant: "destructive",
      });
      return;
    }

    setQueries(parsed.queries);
    setContextNotes(undefined);
    setSelectedIndices(new Set(Array.from({ length: parsed.queries.length }, (_, i) => i)));
    setFileName("Scientific Problems");
    
    toast({
      title: "Problems Imported Successfully",
      description: `Parsed ${parsed.queries.length} scientific ${parsed.queries.length === 1 ? 'problem' : 'problems'}`,
    });
    
    setScientificProblemsText("");
  };

  const handleToggleQuery = (index: number) => {
    const newSelected = new Set(selectedIndices);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedIndices(newSelected);
  };

  const handleSelectAll = () => {
    setSelectedIndices(new Set(Array.from({ length: queries.length }, (_, i) => i)));
  };

  const handleDeselectAll = () => {
    setSelectedIndices(new Set());
  };

  const handleRemoveQuery = (index: number) => {
    const newQueries = queries.filter((_, i) => i !== index);
    setQueries(newQueries);
    
    const newSelected = new Set<number>();
    selectedIndices.forEach(i => {
      if (i < index) {
        newSelected.add(i);
      } else if (i > index) {
        newSelected.add(i - 1);
      }
    });
    setSelectedIndices(newSelected);
  };

  const handleSubmit = () => {
    const selectedQueries = queries
      .filter((_, index) => selectedIndices.has(index))
      .map(query => ({
        ...query,
        numIdeas: ideasPerQuery,
      }));
    
    if (selectedQueries.length === 0) {
      toast({
        title: "No Queries Selected",
        description: "Please select at least one query to process",
        variant: "destructive",
      });
      return;
    }
    
    onQueriesImported(selectedQueries, contextNotes);
  };

  const handleClear = () => {
    setQueries([]);
    setSelectedIndices(new Set());
    setFileName("");
    setPastedText("");
    setScientificProblemsText("");
    setContextNotes(undefined);
  };

  const selectedCount = selectedIndices.size;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Bulk Import
          </CardTitle>
          <CardDescription>
            Upload a file or paste data with columns: <strong>Industry, Subdomain, Problem, Patentable Solution?</strong>
            <br />
            <span className="text-xs">Supports CSV, TSV, and Markdown tables with context notes</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs defaultValue="file" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="file" data-testid="tab-file-upload">
                <Upload className="mr-2 h-4 w-4" />
                Upload File
              </TabsTrigger>
              <TabsTrigger value="paste" data-testid="tab-paste-data">
                <ClipboardPaste className="mr-2 h-4 w-4" />
                Paste Data
              </TabsTrigger>
              <TabsTrigger value="scientific" data-testid="tab-scientific-problems">
                <FlaskConical className="mr-2 h-4 w-4" />
                Problems List
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="file" className="space-y-4">
              <div className="flex items-center gap-4">
                <label
                  htmlFor="csv-upload"
                  className="flex-1 cursor-pointer"
                >
                  <div className="border-2 border-dashed rounded-lg p-6 hover:border-primary/50 transition-colors text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm font-medium">
                      {fileName || "Click to upload CSV, TXT, or TSV file"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Supports comma or tab delimiters
                    </p>
                  </div>
                  <input
                    id="csv-upload"
                    type="file"
                    accept=".csv,.txt,.tsv"
                    onChange={handleFileChange}
                    className="hidden"
                    data-testid="input-csv-upload"
                  />
                </label>
              </div>
            </TabsContent>

            <TabsContent value="paste" className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Paste data from Excel, Google Sheets, matrices, or any text format
                  </label>
                  <Textarea
                    placeholder="Paste any format — structured tables, matrices, concatenated text, or free-form lists of patent opportunities. AI will automatically parse and organize them.

Example formats that work:
• CSV/TSV with columns: Industry, Subdomain, Problem
• Markdown tables with | delimiters
• Concatenated text like: IndustrySubdomainProblemSolution...
• Free-form lists of problems and solutions"
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    rows={10}
                    className="font-mono text-xs p-4 touch-manipulation min-h-[250px]"
                    data-testid="textarea-paste-data"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Tip: Use "Smart Parse with AI" for messy or concatenated text. Use "Standard Import" for clean CSV/TSV data.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button
                    onClick={() => handleAIParse()}
                    className="flex-1 h-12 text-base touch-manipulation"
                    disabled={!pastedText.trim() || isAIParsing}
                    data-testid="button-ai-parse"
                  >
                    {isAIParsing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        AI Parsing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="mr-2 h-4 w-4" />
                        Smart Parse with AI
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handlePasteImport}
                    variant="outline"
                    className="flex-1 h-12 text-base touch-manipulation"
                    disabled={!pastedText.trim() || isAIParsing}
                    data-testid="button-import-pasted"
                  >
                    <ClipboardPaste className="mr-2 h-4 w-4" />
                    Standard Import
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="scientific" className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Paste a list of scientific problems or research topics
                  </label>
                  <Textarea
                    placeholder="Controlled Human Torpor: Scientists are investigating hibernation triggers to lower metabolism for space travel.

Personalized Physiology Avatars: Researchers are using patient data to create digital twins for hyper-personalized care.

In Vivo CAR-T Engineering: The goal is to engineer immune cells directly inside the human body."
                    value={scientificProblemsText}
                    onChange={(e) => setScientificProblemsText(e.target.value)}
                    rows={10}
                    className="font-mono text-xs p-4 touch-manipulation min-h-[250px]"
                    data-testid="textarea-scientific-problems"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Format: Each problem as "Title: Description". Problems will be parsed automatically.
                  </p>
                </div>
                <Button
                  onClick={handleScientificProblemsImport}
                  className="w-full h-12 text-base touch-manipulation"
                  disabled={!scientificProblemsText.trim()}
                  data-testid="button-import-scientific"
                >
                  <FlaskConical className="mr-2 h-4 w-4" />
                  Import Scientific Problems
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          {queries.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  <span data-testid="text-selected-count">{selectedCount}</span> of {queries.length} selected
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 px-2 py-1 bg-muted/50 rounded-md">
                    <Lightbulb className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="ideas-per-query" className="text-xs text-muted-foreground whitespace-nowrap">
                      Ideas per question:
                    </Label>
                    <Select
                      value={ideasPerQuery.toString()}
                      onValueChange={(value) => setIdeasPerQuery(parseInt(value, 10))}
                    >
                      <SelectTrigger 
                        id="ideas-per-query"
                        className="w-20 h-8"
                        data-testid="select-ideas-per-query"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                          <SelectItem key={num} value={num.toString()}>
                            {num}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    data-testid="button-select-all"
                  >
                    <CheckSquare className="mr-1 h-4 w-4" />
                    Select All
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeselectAll}
                    data-testid="button-deselect-all"
                  >
                    <Square className="mr-1 h-4 w-4" />
                    Deselect All
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    data-testid="button-clear-csv"
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg max-h-96 overflow-y-auto">
                <div className="divide-y">
                  {queries.map((query, index) => (
                    <div
                      key={index}
                      className="p-3 hover:bg-muted/50 transition-colors"
                      data-testid={`csv-query-${index}`}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedIndices.has(index)}
                          onCheckedChange={() => handleToggleQuery(index)}
                          className="mt-1 flex-shrink-0"
                          data-testid={`checkbox-query-${index}`}
                        />
                        <div className="flex-1 space-y-1 min-w-0 overflow-hidden">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-xs font-medium text-muted-foreground flex-shrink-0">#{index + 1}</span>
                            <span className="text-sm font-semibold break-words">{query.industry}</span>
                            <span className="text-muted-foreground flex-shrink-0">→</span>
                            <span className="text-sm break-words">{query.subdomain}</span>
                          </div>
                          <p className="text-xs text-muted-foreground break-words">
                            {query.problem}
                          </p>
                          {query.patentableSolution && (
                            <p className="text-xs text-primary/80 break-words mt-1">
                              💡 {query.patentableSolution}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 flex-shrink-0"
                          onClick={() => handleRemoveQuery(index)}
                          data-testid={`button-remove-query-${index}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {contextNotes && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Context Notes
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Strategic analysis and summary for this batch
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-48 overflow-y-auto p-3 bg-background rounded border">
                      {contextNotes}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Button
                onClick={handleSubmit}
                className="w-full"
                size="lg"
                disabled={selectedCount === 0}
                data-testid="button-process-batch"
              >
                <Check className="mr-2 h-5 w-5" />
                Process {selectedCount} {selectedCount === 1 ? 'Query' : 'Queries'} ({selectedCount * ideasPerQuery} ideas total)
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="bg-muted/50 rounded-lg p-4 space-y-3">
        <p className="text-sm font-medium">Supported Formats:</p>
        <div className="space-y-2">
          <div>
            <p className="text-xs font-medium mb-1">CSV (Comma-separated):</p>
            <pre className="text-xs bg-background p-2 rounded border overflow-x-auto">
Industry,Subdomain,Problem,Patentable Solution?
Quantum Computing,Encryption,Need quantum-resistant cryptography,High probability - novel method
Healthcare,Diagnostics,Real-time AI medical imaging analysis,Medium - needs differentiation
            </pre>
          </div>
          <div>
            <p className="text-xs font-medium mb-1">TSV/Pasted from Excel (Tab-separated):</p>
            <pre className="text-xs bg-background p-2 rounded border overflow-x-auto">
Industry        Subdomain       Problem Patentable Solution?
Quantum Computing       Encryption      Need quantum-resistant cryptography High probability - novel method
Healthcare      Diagnostics     Real-time AI medical imaging analysis  Medium - needs differentiation
            </pre>
          </div>
          <div>
            <p className="text-xs font-medium mb-1">Markdown Table (from career analysis tools):</p>
            <pre className="text-xs bg-background p-2 rounded border overflow-x-auto">
| Industry | Subdomain | Problem | Patentable Solution? | Why He'd Value It |
|----------|-----------|---------|----------------------|-------------------|
| Finance | Wealth Management | 30% lack real-time tax optimization | Yes | Enhances client value |
| Healthcare | Diagnostics | 40% misunderstand social security options | Yes | Boosts impact |

### Deeper Analysis
Additional context and strategic insights...
            </pre>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          <strong>Pro tip:</strong> Copy entire output from career analysis tools (including tables and context notes), or select cells in Excel/Sheets and paste directly into the "Paste Data" tab!
        </p>
      </div>
    </div>
  );
}
