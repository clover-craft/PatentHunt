import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UserCheck } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { User } from "@shared/schema";

interface PatentAssignmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patentId: string;
  currentExpertId?: string | null;
  onAssignmentComplete?: () => void;
}

export function PatentAssignmentModal({
  open,
  onOpenChange,
  patentId,
  currentExpertId,
  onAssignmentComplete,
}: PatentAssignmentModalProps) {
  const { toast } = useToast();
  const [selectedExpertId, setSelectedExpertId] = useState<string>(currentExpertId || "");

  // Sync selectedExpertId whenever patent or current expert changes
  // This ensures the modal reflects the correct expert even if patent switches while modal is open
  useEffect(() => {
    setSelectedExpertId(currentExpertId || "");
  }, [currentExpertId, patentId]);

  const { data: experts, isLoading: expertsLoading } = useQuery<User[]>({
    queryKey: ["/api/experts"],
    enabled: open,
  });

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!selectedExpertId) {
        throw new Error("Please select an expert");
      }

      const expert = experts?.find((e) => e.id === selectedExpertId);
      if (!expert) {
        throw new Error("Expert not found");
      }

      await apiRequest("POST", `/api/patents/${patentId}/assign`, {
        expertUserId: selectedExpertId,
        expertName: expert.username,
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Patent assigned to expert successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patents", patentId] });
      onAssignmentComplete?.();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Assignment Failed",
        description: error.message || "Failed to assign patent to expert",
      });
    },
  });

  const unassignMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/patents/${patentId}/unassign`, {});
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Patent unassigned successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/patents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patents", patentId] });
      setSelectedExpertId("");
      onAssignmentComplete?.();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Unassignment Failed",
        description: error.message || "Failed to unassign patent",
      });
    },
  });

  const handleAssign = () => {
    assignMutation.mutate();
  };

  const handleUnassign = () => {
    unassignMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="modal-assignment">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Assign to Expert
          </DialogTitle>
          <DialogDescription>
            Assign this patent to an approved expert for technical validation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {expertsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : experts && experts.length > 0 ? (
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Expert</label>
              <Select
                value={selectedExpertId}
                onValueChange={setSelectedExpertId}
                data-testid="select-expert"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose an expert" />
                </SelectTrigger>
                <SelectContent>
                  {experts.map((expert) => (
                    <SelectItem
                      key={expert.id}
                      value={expert.id}
                      data-testid={`option-expert-${expert.id}`}
                    >
                      {expert.username}
                      {expert.industry && (
                        <span className="text-muted-foreground ml-2">
                          ({expert.industry})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No approved experts available</p>
              <p className="text-sm">Contact admin to approve experts first</p>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          {currentExpertId && (
            <Button
              variant="outline"
              onClick={handleUnassign}
              disabled={unassignMutation.isPending}
              data-testid="button-unassign"
            >
              {unassignMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Unassign
            </Button>
          )}
          <Button
            onClick={handleAssign}
            disabled={!selectedExpertId || assignMutation.isPending}
            data-testid="button-assign"
          >
            {assignMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Assign to Expert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
