// Thin client around the public Sleeper API (https://docs.sleeper.com/)
// No auth required. We cache aggressively in-memory + localStorage since
// league/roster/draft/user data changes rarely, while matchups/scores
// during live windows are refetched on a timer by the hooks layer.

const BASE = "https://api.sleeper.app/v1";

// ---- low-level fetch with in-memory + localStorage cache -----------------

const memCache = new Map();

function cacheKey(path) {
  return `sleeper:${path}`;
}

async function getJSON(path, { ttlMs = 5 * 60 * 1000, force = false } = {}) {
  const key = cacheKey(path);
  const now = Date.now();

  if (!force && memCache.has(key)) {
    const hit = memCache.get(key);
    if (now - hit.ts < ttlMs) return hit.data;
  }

  if (!force) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (now - parsed.ts < ttlMs) {
          memCache.set(key, parsed);
          return parsed.data;
        }
      }
    } catch {
      // localStorage unavailable or corrupt entry — ignore, fall through to network
    }
  }

  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    throw new Error(`Sleeper API ${path} failed: ${res.status}`);
  }
  const data = await res.json();
  const entry = { ts: now, data };
  memCache.set(key, entry);
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // storage full or unavailable — in-memory cache still works for this session
  }
  return data;
}

// ---- core endpoints --------------------------------------------------------

export function getLeague(leagueId, opts) {
  return getJSON(`/league/${leagueId}`, opts);
}

export function getRosters(leagueId, opts) {
  return getJSON(`/league/${leagueId}/rosters`, opts);
}

export function getUsers(leagueId, opts) {
  return getJSON(`/league/${leagueId}/users`, opts);
}

export function getMatchups(leagueId, week, opts) {
  return getJSON(`/league/${leagueId}/matchups/${week}`, opts);
}

export function getTransactions(leagueId, week, opts) {
  return getJSON(`/league/${leagueId}/transactions/${week}`, opts);
}

export function getWinnersBracket(leagueId, opts) {
  return getJSON(`/league/${leagueId}/winners_bracket`, opts);
}

export function getLosersBracket(leagueId, opts) {
  return getJSON(`/league/${leagueId}/losers_bracket`, opts);
}

export function getDrafts(leagueId, opts) {
  return getJSON(`/league/${leagueId}/drafts`, opts);
}

export function getDraftPicks(draftId, opts) {
  return getJSON(`/draft/${draftId}/picks`, opts);
}

export function getNFLState(opts) {
  // { week, season, season_type, ... } — long TTL, changes ~weekly
  return getJSON(`/state/nfl`, { ttlMs: 60 * 60 * 1000, ...opts });
}

// ---- season chain -----------------------------------------------------------

/**
 * Sleeper links re-upped leagues year over year via `previous_league_id`.
 * Walk the chain backward from the given (current) league id to discover
 * every season the league has existed under, oldest first.
 */
export async function getSeasonChain(currentLeagueId) {
  const seasons = [];
  let id = currentLeagueId;
  const seen = new Set();

  while (id && id !== "0" && !seen.has(id)) {
    seen.add(id);
    const league = await getLeague(id, { ttlMs: 24 * 60 * 60 * 1000 });
    if (!league) break;
    seasons.push(league);
    id = league.previous_league_id;
  }

  return seasons.reverse(); // oldest -> newest
}

// ---- players (for draft names / bench points) --------------------------------

let playersPromise = null;

/**
 * The full NFL player dictionary is large (~5MB) and only changes daily.
 * Sleeper explicitly asks callers to fetch it at most once per day.
 */
export function getAllPlayers() {
  if (!playersPromise) {
    playersPromise = getJSON("/players/nfl", { ttlMs: 24 * 60 * 60 * 1000 });
  }
  return playersPromise;
}

export function playerName(playersDict, playerId) {
  const p = playersDict?.[playerId];
  if (!p) return playerId || "Unknown";
  return p.full_name || `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() || playerId;
}

export function avatarUrl(avatarId, isThumb = true) {
  if (!avatarId) return null;
  return `https://sleepercdn.com/avatars/${isThumb ? "thumbs/" : ""}${avatarId}`;
}

export function clearCache() {
  memCache.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("sleeper:"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
