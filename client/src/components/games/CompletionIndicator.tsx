import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Trophy, Award, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import "./CompletionIndicator.css";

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
      const timer = setTimeout(() => setShowCelebration(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [won, showAnimation]);

  if (won) {
    return (
      <Card className={cn(
        "completion-indicator--won",
        showCelebration && "completion-indicator--celebrating",
        className
      )}>
        <CardContent className="completion-indicator__content">
          <div className="completion-indicator__inner">
            <div className="completion-indicator__icon-wrapper">
              <Trophy className="completion-indicator__trophy" />
              {showCelebration && (
                <div className="completion-indicator__sparkles-wrapper">
                  <Sparkles className="completion-indicator__sparkles" />
                </div>
              )}
            </div>
            <div className="completion-indicator__text">
              <h3 className={cn("completion-indicator__title", "completion-indicator__title--won")}>
                <CheckCircle2 className="completion-indicator__check-icon" />
                {message || "Congratulations!"}
              </h3>
              {attempts !== undefined && (
                <p className="completion-indicator__attempts">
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
    <Card className={cn("completion-indicator--lost", className)}>
      <CardContent className="completion-indicator__content">
        <div className="completion-indicator__inner">
          <XCircle className="completion-indicator__xcircle" />
          <div className="completion-indicator__text">
            <h3 className={cn("completion-indicator__title", "completion-indicator__title--lost")}>
              <Award className="completion-indicator__award-icon" />
              {message || "Game Over"}
            </h3>
            {attempts !== undefined && (
              <p className="completion-indicator__attempts">
                {attempts} attempt{attempts !== 1 ? 's' : ''} used
              </p>
            )}
            <p className="completion-indicator__encouragement">
              Keep practicing! You'll get it next time.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
