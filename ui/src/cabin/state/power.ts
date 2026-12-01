/**
 * The screen's power sequence, driven by the truck's electrics:
 *
 *   off ──electrics on──▶ splash ──SPLASH_MS──▶ connecting ──CONNECTING_MS──▶ on
 *    ▲                                                                       │
 *    └────────────────────────────── electrics off ◀─────────────────────────┘
 *
 * `splash` is the truck's own boot screen (brand logo); `connecting` is the phone connecting, like CarPlay
 * starting up. If WestPlay first sees the truck with the electrics already on (the app or plugin started
 * mid-drive), it skips the brand splash and only reconnects. A screen that isn't the truck's own (WestPlay's
 * tablet: owner 2026-10-24) skips it too: it boots no truck. The game says which screen it has drawn only after the
 * electrics are on, so right after a truck with the tablet the screen still looks like the tablet's when a truck with
 * a screen of its own comes on: the layout arriving then (`screen`) turns that boot into the brand splash.
 *
 * The game itself hides the screen while the electrics are off, so `off` is mostly bookkeeping.
 * The pairing step ("Connect your phone?") will sit between `connecting` and `on` once there is input (M2).
 */
export type PowerPhase = 'off' | 'splash' | 'connecting' | 'on'

export interface PowerState {
  phase: PowerPhase
  /** When the current phase started (ms, from the caller's clock). */
  since: number
  /** Whether the electrics state has been observed yet. */
  observed: boolean
  /** This boot went without the brand splash only because the screen looked like the tablet's (`connecting`). */
  tablet?: true
}

/** The electrics switched (`truckScreen`: on a screen of the truck's own, which shows its brand as it boots;
 * not given, it is), or a tick of the clock. */
export type PowerEvent =
  | { type: 'electrics'; on: boolean; at: number; truckScreen?: boolean }
  | { type: 'tick'; at: number }
  /** The game has said which screen it draws WestPlay on (`truckScreen`: one of the truck's own, not the tablet). */
  | { type: 'screen'; truckScreen: boolean; at: number }

export const SPLASH_MS = 2400
export const CONNECTING_MS = 2600

export const INITIAL_POWER: PowerState = { phase: 'off', since: 0, observed: false }

export function power(state: PowerState, event: PowerEvent): PowerState {
  switch (event.type) {
    case 'electrics': {
      if (!event.on) {
        return state.phase === 'off' && state.observed ? state : { phase: 'off', since: event.at, observed: true }
      }
      if (state.phase !== 'off') return state.observed ? state : { ...state, observed: true }
      const splash = state.observed && event.truckScreen !== false
      const tablet = state.observed && event.truckScreen === false
      return { phase: splash ? 'splash' : 'connecting', since: event.at, observed: true, ...(tablet && { tablet }) }
    }
    case 'screen': {
      // The brand splash a tablet boot skipped, for a screen that turns out to be a truck's own, while it connects.
      if (state.phase !== 'connecting' || !state.tablet || !event.truckScreen) return state
      if (event.at >= state.since + CONNECTING_MS) return state
      return { phase: 'splash', since: event.at, observed: true }
    }
    case 'tick': {
      // Against the moment the phase is due (nextPhaseAt), computed the same way, so a tick sent for that
      // moment always advances it.
      const due = nextPhaseAt(state)
      if (due === null || event.at < due) return state
      return { phase: state.phase === 'splash' ? 'connecting' : 'on', since: event.at, observed: state.observed }
    }
  }
}

/** When (on the caller's clock) the current phase advances by itself, or `null` if it doesn't. */
export function nextPhaseAt(state: PowerState): number | null {
  if (state.phase === 'splash') return state.since + SPLASH_MS
  if (state.phase === 'connecting') return state.since + CONNECTING_MS
  return null
}
