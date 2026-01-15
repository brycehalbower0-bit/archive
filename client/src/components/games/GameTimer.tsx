import { useState, useEffect, useRef, useMemo } from "react";
import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { GameSession } from "@shared/schema";

interface GameTimerProps {
  session: GameSession;
}

export function GameTimer({ session }: GameTimerProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Memoize start time to prevent recalculation on every render
  const startTime = useMemo(() => {
    return session.startedAt ? new Date(session.startedAt).getTime() : Date.now();
  }, [session.startedAt]);
  
  // Memoize session ID to detect session changes
  const sessionId = useMemo(() => session.id, [session.id]);

  useEffect(() => {
    // Clear any existing interval when session changes
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (session.completed) {
      // If game is completed, use the stored duration
      if (session.duration !== null && session.duration >= 0) {
        setElapsedSeconds(session.duration);
      } else if (session.completedAt && session.startedAt) {
        // Calculate from timestamps if duration not set
        const start = new Date(session.startedAt).getTime();
        const end = new Date(session.completedAt).getTime();
        const calculated = Math.floor((end - start) / 1000);
        setElapsedSeconds(Math.max(0, calculated));
      }
      return;
    }

    // Live timer for active games
    // Update immediately to avoid delay
    const now = Date.now();
    const initialElapsed = Math.floor((now - startTime) / 1000);
    setElapsedSeconds(Math.max(0, initialElapsed));

    // Set up interval for ongoing updates
    intervalRef.current = setInterval(() => {
      const currentTime = Date.now();
      const elapsed = Math.floor((currentTime - startTime) / 1000);
      setElapsedSeconds(Math.max(0, elapsed));
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [session.completed, session.duration, session.completedAt, startTime, sessionId]);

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
