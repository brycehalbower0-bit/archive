import { useRef, useCallback, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { buildUrl, api } from "@shared/routes";

interface PendingSync {
  sessionId: number;
  state: Record<string, unknown>;
  guesses: unknown[];
  attempts: number;
  completed: boolean;
  won: boolean;
  completedAt: string | null;
  timestamp: number;
}

/**
 * Hook for debounced and batched server sync of game state.
 * Queues state updates and syncs them to the server in batches.
 */
export function useDebouncedSync() {
  const pendingSyncs = useRef<Map<number, PendingSync>>(new Map());
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryQueue = useRef<PendingSync[]>([]);
  const isSyncing = useRef(false);

  const DEBOUNCE_DELAY = 2000; // 2 seconds
  const MAX_RETRIES = 3;
  const RETRY_DELAY = 5000; // 5 seconds

  const syncToServer = useCallback(async (sync: PendingSync, retryCount = 0): Promise<void> => {
    try {
      const url = buildUrl(api.games.sessions.update.path, { sessionId: sync.sessionId });
      const res = await apiRequest("PUT", url, {
        state: sync.state,
        guesses: sync.guesses,
        attempts: sync.attempts,
        completed: sync.completed,
        won: sync.won,
        completedAt: sync.completedAt,
      });

      if (!res.ok) {
        throw new Error(`Sync failed: ${res.status}`);
      }

      // Success - remove from pending
      pendingSyncs.current.delete(sync.sessionId);
    } catch (error) {
      console.error(`[DEBOUNCED_SYNC] Failed to sync session ${sync.sessionId}:`, error);
      
      // Add to retry queue if retries remaining
      if (retryCount < MAX_RETRIES) {
        retryQueue.current.push({ ...sync, timestamp: Date.now() });
      } else {
        console.error(`[DEBOUNCED_SYNC] Max retries reached for session ${sync.sessionId}`);
        // Could store in localStorage as backup here
      }
    }
  }, []);

  const processSyncQueue = useCallback(async () => {
    if (isSyncing.current || pendingSyncs.current.size === 0) return;
    
    isSyncing.current = true;
    const syncs = Array.from(pendingSyncs.current.values());
    
    // Sync all pending updates (fire-and-forget)
    await Promise.allSettled(syncs.map(sync => syncToServer(sync)));
    
    isSyncing.current = false;
    pendingSyncs.current.clear();
  }, [syncToServer]);

  const scheduleSync = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    syncTimeoutRef.current = setTimeout(() => {
      processSyncQueue();
      syncTimeoutRef.current = null;
    }, DEBOUNCE_DELAY);
  }, [processSyncQueue]);

  const queueSync = useCallback((sync: PendingSync) => {
    // Update or add to pending syncs (latest state wins)
    pendingSyncs.current.set(sync.sessionId, sync);
    scheduleSync();
  }, [scheduleSync]);

  // Process retry queue periodically
  const processRetryQueue = useCallback(async () => {
    if (retryQueue.current.length === 0) return;

    const now = Date.now();
    const readyToRetry = retryQueue.current.filter(
      sync => now - sync.timestamp >= RETRY_DELAY
    );

    if (readyToRetry.length > 0) {
      await Promise.allSettled(readyToRetry.map(sync => syncToServer(sync, 1)));
      retryQueue.current = retryQueue.current.filter(
        sync => !readyToRetry.includes(sync)
      );
    }
  }, [syncToServer]);

  // Set up retry queue processing
  const retryIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const startRetryProcessor = useCallback(() => {
    if (retryIntervalRef.current) return;
    
    retryIntervalRef.current = setInterval(() => {
      processRetryQueue();
    }, RETRY_DELAY);
  }, [processRetryQueue]);

  const stopRetryProcessor = useCallback(() => {
    if (retryIntervalRef.current) {
      clearInterval(retryIntervalRef.current);
      retryIntervalRef.current = null;
    }
  }, []);

  // Start retry processor on mount
  useEffect(() => {
    startRetryProcessor();
    return () => {
      stopRetryProcessor();
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [startRetryProcessor, stopRetryProcessor]);

  return {
    queueSync,
    flushSync: processSyncQueue, // For immediate sync when needed (e.g., game completion)
  };
}
