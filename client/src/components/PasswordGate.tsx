import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, Lightbulb, Loader2 } from "lucide-react";

const STORAGE_KEY = "patenthunt_access_v3";

interface PasswordGateProps {
  children: React.ReactNode;
}

export function PasswordGate({ children }: PasswordGateProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    localStorage.removeItem("patenthunt_access");
    localStorage.removeItem("patenthunt_access_v2");
    
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "granted") {
      setIsUnlocked(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    try {
      const response = await fetch("/api/verify-gate-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      
      const data = await response.json();
      
      if (data.valid) {
        localStorage.setItem(STORAGE_KEY, "granted");
        setIsUnlocked(true);
      } else {
        setError("Incorrect password. Please try again.");
        setPassword("");
      }
    } catch (err) {
      setError("Failed to verify password. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isUnlocked) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="p-4 rounded-xl animate-color-cycle animate-glow-pulse">
              <Lightbulb className="h-12 w-12 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
            </div>
          </div>
          <h1 className="text-4xl font-bold">PatentHunt.AI</h1>
          <p className="text-muted-foreground text-lg">
            AI-Powered Patent Discovery
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Access Required
            </CardTitle>
            <CardDescription>
              Enter the password to access the patent discovery tool
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="text-base"
                  autoFocus
                  data-testid="input-gate-password"
                />
                {error && (
                  <p className="text-sm text-destructive" data-testid="text-password-error">
                    {error}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={isLoading} data-testid="button-gate-submit">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Unlock Access"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Transform industry problems into defensible patents
          </p>
        </div>
      </div>
    </div>
  );
}
