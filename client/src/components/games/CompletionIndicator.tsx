import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Trophy, Award, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CompletionIndicatorProps {
  won: boolean;
  attempts?: number;
  message?: string;
  showAnimation?: boolean;
  className?: string;
}

export function CompletionIndicator({ 
  won, 
  attempts, 
  message, 
  showAnimation = true,
  className 
}: CompletionIndicatorProps) {
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (won && showAnimation) {
      setShowCelebration(true);
      // Hide animation after a few seconds
      const timer = setTimeout(() => setShowCelebration(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [won, showAnimation]);

  if (won) {
    return (
      <Card className={cn(
        "border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/50 dark:to-emerald-950/50",
        showCelebration && "animate-pulse",
        className
      )}>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative">
              <Trophy className="h-16 w-16 text-green-500" />
              {showCelebration && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="h-8 w-8 text-yellow-400 animate-spin" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-green-700 dark:text-green-300 flex items-center gap-2 justify-center">
                <CheckCircle2 className="h-6 w-6" />
                {message || "Congratulations!"}
              </h3>
              {attempts !== undefined && (
                <p className="text-muted-foreground">
                  Completed in {attempts} attempt{attempts !== 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn(
      "border-orange-500 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/50 dark:to-red-950/50",
      className
    )}>
      <CardContent className="pt-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <XCircle className="h-16 w-16 text-orange-500" />
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-orange-700 dark:text-orange-300 flex items-center gap-2 justify-center">
              <Award className="h-6 w-6" />
              {message || "Game Over"}
            </h3>
            {attempts !== undefined && (
              <p className="text-muted-foreground">
                {attempts} attempt{attempts !== 1 ? 's' : ''} used
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              Keep practicing! You'll get it next time.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
