import { useState } from "react";
import { type PatentIdea } from "@shared/schema";
import { PatentCard } from "./PatentCard";
import { DeepResearchModal } from "./DeepResearchModal";
import { Button } from "@/components/ui/button";
import { RefreshCw, FileText } from "lucide-react";

interface PatentResultsProps {
  ideas: PatentIdea[];
  patentId?: string | null;
  onDownloadPDF: (idea: PatentIdea) => void;
  onDownloadAll?: () => void;
  onReset?: () => void;
  onGenerateUSPTO?: (patentId: string, ideaId: string) => void;
  onPriorArtSearch?: (idea: PatentIdea) => void;
  assignedToExpert?: string | null;
  assignedExpertName?: string | null;
  assignedAt?: string | null;
  estimatedCompletionDate?: string | null;
  isAdmin?: boolean;
}

export function PatentResults({ ideas, patentId, onDownloadPDF, onDownloadAll, onReset, onGenerateUSPTO, onPriorArtSearch, assignedToExpert, assignedExpertName, assignedAt, estimatedCompletionDate, isAdmin }: PatentResultsProps) {
  const [deepResearchIdea, setDeepResearchIdea] = useState<PatentIdea | null>(null);
  const [deepResearchOpen, setDeepResearchOpen] = useState(false);
  
  const totalMarketValue = ideas.reduce((sum, idea) => {
    const value = parseInt(idea.scores.marketValue.replace(/[^0-9]/g, ''));
    return sum + (isNaN(value) ? 0 : value);
  }, 0);

  const avgNovelty = (ideas.reduce((sum, idea) => sum + idea.scores.novelty, 0) / ideas.length).toFixed(1);
  const avgDefensibility = (ideas.reduce((sum, idea) => sum + idea.scores.defensibility, 0) / ideas.length).toFixed(1);

  const handleDeepResearch = (idea: PatentIdea) => {
    setDeepResearchIdea(idea);
    setDeepResearchOpen(true);
  };

  return (
    <div className="space-y-6" data-testid="container-results">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold">Your Patent Portfolio</h2>
          <p className="text-muted-foreground mt-1">
            {ideas.length} patent {ideas.length === 1 ? 'idea' : 'ideas'} generated
          </p>
        </div>
        <div className="flex gap-2">
          {onDownloadAll && (
            <Button variant="outline" onClick={onDownloadAll} data-testid="button-download-all">
              <FileText className="mr-2 h-4 w-4" />
              Download All
            </Button>
          )}
          {onReset && (
            <Button variant="outline" onClick={onReset} data-testid="button-reset">
              <RefreshCw className="mr-2 h-4 w-4" />
              New Search
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg border">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground font-medium">Total Market Potential</p>
          <p className="text-2xl font-bold text-accent" data-testid="text-total-value">
            ${totalMarketValue}M+
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground font-medium">Avg. Novelty Score</p>
          <p className="text-2xl font-bold text-secondary" data-testid="text-avg-novelty">
            {avgNovelty}/10
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground font-medium">Avg. Defensibility</p>
          <p className="text-2xl font-bold" data-testid="text-avg-defensibility">
            {avgDefensibility}/10
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ideas.map((idea, index) => (
          <PatentCard
            key={idea.id}
            idea={idea}
            index={index}
            patentId={patentId || undefined}
            onDownloadPDF={onDownloadPDF}
            onGenerateUSPTO={patentId && onGenerateUSPTO ? onGenerateUSPTO : undefined}
            onPriorArtSearch={onPriorArtSearch}
            onDeepResearch={handleDeepResearch}
            assignedToExpert={assignedToExpert}
            assignedExpertName={assignedExpertName}
            assignedAt={assignedAt}
            estimatedCompletionDate={estimatedCompletionDate}
            isAdmin={isAdmin}
          />
        ))}
      </div>
      
      <DeepResearchModal
        open={deepResearchOpen}
        onOpenChange={setDeepResearchOpen}
        idea={deepResearchIdea}
      />
    </div>
  );
}
