import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";

interface GameTimerProps {
  session: GameSession;
}

export function GameTimer({ session }: GameTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (session.completed) {
      // If game is completed, use the stored duration
      if (session.duration !== null) {
        setElapsedSeconds(session.duration);
      } else if (session.completedAt && session.startedAt) {
        // Calculate from timestamps if duration not set
        const start = new Date(session.startedAt).getTime();
        const end = new Date(session.completedAt).getTime();
        setElapsedSeconds(Math.floor((end - start) / 1000));
      }
      return;
    }

    // Live timer for active games
    const startTime = new Date(session.startedAt).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.floor((now - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [session.completed, session.duration, session.completedAt, session.startedAt]);

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="p-3 bg-muted/50">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium text-muted-foreground">Time:</span>
        <span className="text-lg font-bold font-mono">{formatTime(elapsedSeconds)}</span>
      </div>
    </Card>
  );
}
