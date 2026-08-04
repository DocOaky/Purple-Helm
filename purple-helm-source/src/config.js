// The current/most-recent Sleeper league ID for the league.
// If the league re-ups next year under a new league_id, update this —
// the app will still walk backward through previous_league_id to find
// every prior season automatically.
export const LEAGUE_ID = "1366536901804199936";

export const LEAGUE_NAME = "The Purple Helm";

// How often the current week's live data is refetched, in milliseconds.
export const REFRESH_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
