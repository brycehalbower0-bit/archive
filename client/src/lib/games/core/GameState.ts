/**
 * Client-side game state management utilities.
 * These utilities help manage game state transitions and validation.
 */

export interface GameStateTransition<TState = Record<string, unknown>> {
  from: TState;
  to: TState;
  move: unknown;
  feedback?: unknown;
  won?: boolean;
  lost?: boolean;
}

/**
 * Create a state transition object for tracking game state changes.
 */
export function createStateTransition<TState = Record<string, unknown>>(
  from: TState,
  to: TState,
  move: unknown,
  feedback?: unknown,
  won?: boolean,
  lost?: boolean
): GameStateTransition<TState> {
  return {
    from,
    to,
    move,
    feedback,
    won,
    lost,
  };
}

/**
 * Deep clone game state to avoid mutations.
 */
export function cloneGameState<TState = Record<string, unknown>>(state: TState): TState {
  return JSON.parse(JSON.stringify(state)) as TState;
}

/**
 * Check if two game states are equal (deep comparison).
 */
export function areStatesEqual<TState = Record<string, unknown>>(
  state1: TState,
  state2: TState
): boolean {
  return JSON.stringify(state1) === JSON.stringify(state2);
}
