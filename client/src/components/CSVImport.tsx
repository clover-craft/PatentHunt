import { useState, type ChangeEvent } from "react";
import Papa from "papaparse";
import { Upload, X, FileSpreadsheet, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { PatentGenerationRequest } from "@shared/schema";

interface CSVImportProps {
  onQueriesImported: (queries: PatentGenerationRequest[]) => void;
}

function parseCSV(text: string): PatentGenerationRequest[] {
  const queries: PatentGenerationRequest[] = [];
  
  // Use Papa Parse for robust CSV parsing (handles quoted commas, various delimiters)
  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.toLowerCase().trim(),
  });

  if (result.errors.length > 0) {
    console.error("CSV parsing errors:", result.errors);
  }

  for (const row of result.data) {
    const rowData = row as any;
    
    // Try different column name variations
    const industry = rowData.industry || rowData['industry'] || '';
    const subdomain = rowData.subdomain || rowData['sub-domain'] || rowData['sub domain'] || '';
    const problem = rowData.problem || rowData['problem description'] || rowData['problem_description'] || '';
    
    if (industry && subdomain && problem && problem.length >= 10) {
      queries.push({
        industry: industry.trim(),
        subdomain: subdomain.trim(),
        problem: problem.trim(),
        numIdeas: 3, // Default to 3 ideas per query for batch processing
      });
    }
  }
  
  return queries;
}

export function CSVImport({ onQueriesImported }: CSVImportProps) {
  const [queries, setQueries] = useState<PatentGenerationRequest[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const { toast } = useToast();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      
      if (parsed.length === 0) {
        toast({
          title: "No Valid Queries",
          description: "Could not find valid patent queries in CSV. Ensure columns are: Industry, Subdomain, Problem",
          variant: "destructive",
        });
        return;
      }

      setQueries(parsed);
      setFileName(file.name);
      toast({
        title: "CSV Imported",
        description: `Successfully parsed ${parsed.length} patent ${parsed.length === 1 ? 'query' : 'queries'}`,
      });
    };

    reader.onerror = () => {
      toast({
        title: "Error Reading File",
        description: "Failed to read CSV file. Please try again.",
        variant: "destructive",
      });
    };

    reader.readAsText(file);
  };

  const handleRemoveQuery = (index: number) => {
    setQueries(queries.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    onQueriesImported(queries);
  };

  const handleClear = () => {
    setQueries([]);
    setFileName("");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            CSV Import
          </CardTitle>
          <CardDescription>
            Upload a CSV file with columns: <strong>Industry, Subdomain, Problem Description</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <label
              htmlFor="csv-upload"
              className="flex-1 cursor-pointer"
            >
              <div className="border-2 border-dashed rounded-lg p-6 hover:border-primary/50 transition-colors text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {fileName || "Click to upload CSV file"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  or drag and drop
                </p>
              </div>
              <input
                id="csv-upload"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                data-testid="input-csv-upload"
              />
            </label>
          </div>

          {queries.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  {queries.length} {queries.length === 1 ? 'Query' : 'Queries'} Loaded
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  data-testid="button-clear-csv"
                >
                  Clear All
                </Button>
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
                        <div className="flex-1 space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-muted-foreground">#{index + 1}</span>
                            <span className="text-sm font-semibold truncate">{query.industry}</span>
                            <span className="text-muted-foreground">→</span>
                            <span className="text-sm truncate">{query.subdomain}</span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {query.problem}
                          </p>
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

              <Button
                onClick={handleSubmit}
                className="w-full"
                size="lg"
                data-testid="button-process-batch"
              >
                <Check className="mr-2 h-5 w-5" />
                Process {queries.length} {queries.length === 1 ? 'Query' : 'Queries'} as Batch
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="bg-muted/50 rounded-lg p-4 space-y-2">
        <p className="text-sm font-medium">CSV Format Example:</p>
        <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
Industry,Subdomain,Problem Description{'\n'}
Quantum Computing,Post-Quantum Cryptography,"Preparing for Q-Day when quantum computers will break current encryption"{'\n'}
Healthcare,Wearable Sensors,"Real-time monitoring of patient vitals with low power consumption"
        </pre>
      </div>
    </div>
  );
}
