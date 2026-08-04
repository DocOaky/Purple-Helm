import {
  getSeasonChain,
  getRosters,
  getUsers,
  getMatchups,
  getWinnersBracket,
  getLosersBracket,
  getDrafts,
  getDraftPicks,
  getNFLState,
  getTransactions,
} from "./sleeper";

// A "season" here means one entry in the previous_league_id chain, i.e. one
// Sleeper league_id, which is one fantasy year.

const MAX_WEEKS = 18;

/** TTL for a given season's weekly data: long if the season is over, short if live. */
function weekTtl(isCurrentSeason, week, nflState) {
  if (!isCurrentSeason) return 30 * 24 * 60 * 60 * 1000; // completed season, effectively static
  if (nflState && Number(week) < Number(nflState.week)) {
    return 6 * 60 * 60 * 1000; // past week of current season, rarely changes
  }
  return 3 * 60 * 1000; // this week — refresh every few minutes for live scoring
}

async function loadSeasonMatchups(leagueId, isCurrentSeason, nflState) {
  const byWeek = {};
  for (let week = 1; week <= MAX_WEEKS; week++) {
    try {
      const data = await getMatchups(leagueId, week, {
        ttlMs: weekTtl(isCurrentSeason, week, nflState),
      });
      if (!data || data.length === 0) {
        // Sleeper returns [] for weeks that haven't happened yet.
        if (!isCurrentSeason) break; // completed season: no more weeks to find
        // current season: could be a bye between regular season & playoffs, keep scanning
        byWeek[week] = [];
        continue;
      }
      byWeek[week] = data;
    } catch {
      byWeek[week] = [];
    }
  }
  return byWeek;
}

/** Group a single week's flat roster entries into head-to-head pairs by matchup_id. */
export function pairMatchups(weekEntries) {
  const groups = new Map();
  for (const entry of weekEntries || []) {
    if (entry.matchup_id == null) continue;
    if (!groups.has(entry.matchup_id)) groups.set(entry.matchup_id, []);
    groups.get(entry.matchup_id).push(entry);
  }
  return [...groups.values()];
}

export async function loadLeagueData(rootLeagueId, { onProgress } = {}) {
  const report = (msg) => onProgress && onProgress(msg);

  report("Finding league seasons...");
  const nflState = await getNFLState();
  const seasonLeagues = await getSeasonChain(rootLeagueId);
  const currentLeagueId = seasonLeagues[seasonLeagues.length - 1]?.league_id ?? rootLeagueId;

  const seasons = [];
  for (const league of seasonLeagues) {
    const isCurrentSeason = league.league_id === currentLeagueId;
    report(`Loading ${league.season} season...`);

    const [users, rosters, draftsRaw] = await Promise.all([
      getUsers(league.league_id, { ttlMs: isCurrentSeason ? 10 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000 }),
      getRosters(league.league_id, { ttlMs: isCurrentSeason ? 3 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000 }),
      getDrafts(league.league_id, { ttlMs: 30 * 24 * 60 * 60 * 1000 }),
    ]);

    const matchupsByWeek = await loadSeasonMatchups(league.league_id, isCurrentSeason, nflState);

    let winnersBracket = [];
    let losersBracket = [];
    if (league.status === "complete" || isCurrentSeason) {
      try {
        [winnersBracket, losersBracket] = await Promise.all([
          getWinnersBracket(league.league_id, { ttlMs: isCurrentSeason ? 5 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000 }),
          getLosersBracket(league.league_id, { ttlMs: isCurrentSeason ? 5 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000 }),
        ]);
      } catch {
        // brackets may not exist yet (e.g. pre-playoffs)
      }
    }

    let draft = draftsRaw?.[0] ?? null;
    let draftPicks = [];
    if (draft) {
      try {
        draftPicks = await getDraftPicks(draft.draft_id, { ttlMs: 30 * 24 * 60 * 60 * 1000 });
      } catch {
        draftPicks = [];
      }
    }

    seasons.push({
      leagueId: league.league_id,
      season: league.season,
      status: league.status,
      settings: league.settings || {},
      isCurrentSeason,
      users: users || [],
      rosters: rosters || [],
      matchupsByWeek,
      winnersBracket: winnersBracket || [],
      losersBracket: losersBracket || [],
      draft,
      draftPicks: draftPicks || [],
    });
  }

  report("Crunching stats...");

  return {
    rootLeagueId,
    currentLeagueId,
    nflState,
    seasons,
    managers: buildManagerDirectory(seasons),
  };
}

// ---- manager identity across seasons --------------------------------------

/**
 * Managers are identified by Sleeper's stable user_id (roster.owner_id).
 * We merge their display name/avatar from the most recent season they
 * appear in, since people update their Sleeper profile over time.
 */
export function buildManagerDirectory(seasons) {
  const byId = new Map();
  for (const season of seasons) {
    for (const user of season.users) {
      const existing = byId.get(user.user_id) || { userId: user.user_id, seasons: [] };
      existing.displayName = user.display_name || user.metadata?.team_name || existing.displayName || "Unknown Manager";
      existing.teamName = user.metadata?.team_name || existing.teamName;
      existing.avatar = user.avatar || existing.avatar;
      existing.seasons.push(season.season);
      byId.set(user.user_id, existing);
    }
  }
  return byId;
}

export function rosterOwner(season, rosterId) {
  const roster = season.rosters.find((r) => r.roster_id === rosterId);
  return roster?.owner_id ?? null;
}

export function managerLabel(managers, userId) {
  const m = managers.get(userId);
  return m?.teamName || m?.displayName || "Unknown Manager";
}

// ---- standings ---------------------------------------------------------------

export function computeStandings(season, managers) {
  const rows = season.rosters.map((r) => {
    const wins = r.settings?.wins ?? 0;
    const losses = r.settings?.losses ?? 0;
    const ties = r.settings?.ties ?? 0;
    const fpts = (r.settings?.fpts ?? 0) + (r.settings?.fpts_decimal ?? 0) / 100;
    const fptsAgainst = (r.settings?.fpts_against ?? 0) + (r.settings?.fpts_against_decimal ?? 0) / 100;
    return {
      rosterId: r.roster_id,
      ownerId: r.owner_id,
      manager: managerLabel(managers, r.owner_id),
      wins,
      losses,
      ties,
      fpts: round1(fpts),
      fptsAgainst: round1(fptsAgainst),
      streak: r.metadata?.streak || null,
    };
  });

  rows.sort((a, b) => b.wins - a.wins || b.fpts - a.fpts);
  return rows;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

// ---- current week matchups (dashboard) ----------------------------------------

export function getCurrentSeason(leagueData) {
  return leagueData.seasons.find((s) => s.leagueId === leagueData.currentLeagueId);
}

export function currentWeekPairs(leagueData) {
  const season = getCurrentSeason(leagueData);
  if (!season) return { week: null, pairs: [] };
  const week = Number(leagueData.nflState?.week ?? 1);
  const entries = season.matchupsByWeek[week] || [];
  const pairs = pairMatchups(entries).map((pair) => enrichPair(season, leagueData.managers, pair));
  return { week, season, pairs };
}

function enrichPair(season, managers, pairEntries) {
  const sides = pairEntries.map((e) => {
    const ownerId = rosterOwner(season, e.roster_id);
    return {
      rosterId: e.roster_id,
      ownerId,
      manager: managerLabel(managers, ownerId),
      points: round1(e.points ?? 0),
      starters: e.starters || [],
      startersPoints: e.starters_points || [],
      players: e.players || [],
      playersPoints: e.players_points || {},
    };
  });
  const benchPoints = sides.map((s) => {
    const startersSum = (s.startersPoints || []).reduce((a, b) => a + (b || 0), 0);
    const allPlayersSum = Object.values(s.playersPoints || {}).reduce((a, b) => a + (b || 0), 0);
    return round1(allPlayersSum - startersSum);
  });
  return { sides, benchPoints, matchupId: pairEntries[0]?.matchup_id };
}

// ---- highlights (dashboard) -----------------------------------------------------

export function computeWeekHighlights(pairs) {
  if (!pairs.length) return null;
  let topScore = null;
  let closest = null;
  let blowout = null;

  for (const p of pairs) {
    if (p.sides.length < 2) continue;
    const [a, b] = p.sides;
    const diff = Math.abs(a.points - b.points);
    for (const side of p.sides) {
      if (!topScore || side.points > topScore.points) topScore = side;
    }
    if (!closest || diff < closest.diff) closest = { pair: p, diff };
    if (!blowout || diff > blowout.diff) blowout = { pair: p, diff };
  }

  return { topScore, closest, blowout };
}

// ---- all-time / cross-season records --------------------------------------------

export function computeAllTimeRecords(leagueData) {
  const { seasons, managers } = leagueData;
  const totals = new Map(); // ownerId -> {wins, losses, ties, fpts, fptsAgainst}
  const h2h = new Map(); // "id1|id2" sorted -> {wins:{id:count}, games:[]}
  let highestWeekScore = null;
  let longestWinStreak = null;
  let biggestBlowout = null;
  let biggestUpset = null; // requires standings-at-time proxy: use season win% at time of matchup as proxy for "expected"
  let closestGame = null;

  const streakTracker = new Map(); // ownerId -> {current, best, bestSeason}

  for (const season of seasons) {
    const weeks = Object.keys(season.matchupsByWeek)
      .map(Number)
      .sort((x, y) => x - y);

    // running record within this season, used as an "expected favorite" proxy for upsets
    const runningRecord = new Map(); // ownerId -> {w,l}

    for (const week of weeks) {
      const entries = season.matchupsByWeek[week];
      if (!entries || entries.length === 0) continue;
      const pairs = pairMatchups(entries);

      for (const pairEntries of pairs) {
        if (pairEntries.length < 2) continue; // bye
        const sides = pairEntries.map((e) => ({
          ownerId: rosterOwner(season, e.roster_id),
          points: round1(e.points ?? 0),
        }));
        const [a, b] = sides;
        if (a.points === 0 && b.points === 0) continue; // not yet played

        for (const s of sides) {
          if (!totals.has(s.ownerId)) totals.set(s.ownerId, { wins: 0, losses: 0, ties: 0, fpts: 0, fptsAgainst: 0 });
        }
        const ta = totals.get(a.ownerId);
        const tb = totals.get(b.ownerId);
        ta.fpts += a.points;
        ta.fptsAgainst += b.points;
        tb.fpts += b.points;
        tb.fptsAgainst += a.points;

        const diff = round1(Math.abs(a.points - b.points));
        const winner = a.points === b.points ? null : a.points > b.points ? a : b;
        const loser = a.points === b.points ? null : a.points > b.points ? b : a;

        if (winner) {
          totals.get(winner.ownerId).wins += 1;
          totals.get(loser.ownerId).losses += 1;
        } else {
          ta.ties += 1;
          tb.ties += 1;
        }

        // head-to-head
        const key = [a.ownerId, b.ownerId].sort().join("|");
        if (!h2h.has(key)) h2h.set(key, { games: [] });
        h2h.get(key).games.push({
          season: season.season,
          week,
          a: { ownerId: a.ownerId, points: a.points },
          b: { ownerId: b.ownerId, points: b.points },
        });

        // notable records
        for (const s of sides) {
          if (!highestWeekScore || s.points > highestWeekScore.points) {
            highestWeekScore = { ownerId: s.ownerId, points: s.points, season: season.season, week };
          }
        }
        if (!closestGame || (diff < closestGame.diff && diff > 0)) {
          closestGame = { season: season.season, week, diff, a, b };
        }
        if (!biggestBlowout || diff > biggestBlowout.diff) {
          biggestBlowout = { season: season.season, week, diff, a, b };
        }

        // upset: underdog (worse running record) wins by using pre-game win% as proxy
        if (winner && loser) {
          const wr = runningRecord.get(winner.ownerId) || { w: 0, l: 0 };
          const lr = runningRecord.get(loser.ownerId) || { w: 0, l: 0 };
          const wrPct = wr.w + wr.l > 0 ? wr.w / (wr.w + wr.l) : 0.5;
          const lrPct = lr.w + lr.l > 0 ? lr.w / (lr.w + lr.l) : 0.5;
          if (lrPct - wrPct > 0.001) {
            const gap = round1(lrPct - wrPct);
            if (!biggestUpset || gap > biggestUpset.gap) {
              biggestUpset = { season: season.season, week, winner, loser, gap };
            }
          }
        }

        // update running record + streaks after this game
        for (const s of sides) {
          const isWinner = winner && s.ownerId === winner.ownerId;
          const isLoser = loser && s.ownerId === loser.ownerId;
          const rr = runningRecord.get(s.ownerId) || { w: 0, l: 0 };
          if (isWinner) rr.w += 1;
          if (isLoser) rr.l += 1;
          runningRecord.set(s.ownerId, rr);

          const st = streakTracker.get(s.ownerId) || { current: 0, best: 0 };
          if (isWinner) {
            st.current = st.current > 0 ? st.current + 1 : 1;
          } else if (isLoser) {
            st.current = st.current < 0 ? st.current - 1 : -1;
          }
          if (st.current > st.best) {
            st.best = st.current;
            st.bestSeason = season.season;
          }
          streakTracker.set(s.ownerId, st);
        }
      }
    }
  }

  for (const [ownerId, st] of streakTracker.entries()) {
    if (!longestWinStreak || st.best > longestWinStreak.length) {
      longestWinStreak = { ownerId, length: st.best, season: st.bestSeason };
    }
  }

  const allTimeStandings = [...totals.entries()]
    .map(([ownerId, t]) => ({
      ownerId,
      manager: managerLabel(managers, ownerId),
      ...t,
      fpts: round1(t.fpts),
      fptsAgainst: round1(t.fptsAgainst),
    }))
    .sort((x, y) => y.wins - x.wins || y.fpts - x.fpts);

  return {
    allTimeStandings,
    h2h,
    highestWeekScore,
    longestWinStreak,
    biggestBlowout,
    biggestUpset,
    closestGame,
  };
}

export function headToHead(records, managers, ownerA, ownerB) {
  const key = [ownerA, ownerB].sort().join("|");
  const entry = records.h2h.get(key);
  if (!entry) return { games: [], wins: {} };
  const wins = { [ownerA]: 0, [ownerB]: 0 };
  const games = entry.games.map((g) => {
    const winnerOwnerId = g.a.points === g.b.points ? null : g.a.points > g.b.points ? g.a.ownerId : g.b.ownerId;
    if (winnerOwnerId) wins[winnerOwnerId] = (wins[winnerOwnerId] || 0) + 1;
    return { ...g, winnerOwnerId };
  });
  games.sort((x, y) => (x.season === y.season ? x.week - y.week : x.season.localeCompare(y.season)));
  return { games, wins };
}

// ---- trophies ---------------------------------------------------------------------

/**
 * Auto-calculated trophy set per season. Each trophy: {id, label, ownerId, manager, value, valueLabel}
 */
export function computeSeasonTrophies(season, managers) {
  const trophies = [];
  const standings = computeStandings(season, managers);
  if (!standings.length) return trophies;

  const champion = getChampion(season, managers);
  if (champion) {
    trophies.push({ id: "champion", label: "League Champion", tone: "gold", ...champion });
  }

  const lastPlace = standings[standings.length - 1];
  if (lastPlace) {
    trophies.push({
      id: "toilet-bowl",
      label: "Toilet Bowl",
      tone: "sad",
      ownerId: lastPlace.ownerId,
      manager: lastPlace.manager,
      valueLabel: `${lastPlace.wins}-${lastPlace.losses}${lastPlace.ties ? `-${lastPlace.ties}` : ""}`,
    });
  }

  // Cursed: best regular-season record among teams that did NOT win the title
  const nonChampionStandings = standings.filter((s) => s.ownerId !== champion?.ownerId);
  if (nonChampionStandings.length) {
    const cursed = nonChampionStandings[0];
    trophies.push({
      id: "cursed",
      label: "Cursed (Best Record, No Title)",
      tone: "violet",
      ownerId: cursed.ownerId,
      manager: cursed.manager,
      valueLabel: `${cursed.wins}-${cursed.losses}${cursed.ties ? `-${cursed.ties}` : ""}`,
    });
  }

  // Highest scorer of the season (regular season total points)
  const topScorer = [...standings].sort((a, b) => b.fpts - a.fpts)[0];
  if (topScorer) {
    trophies.push({
      id: "top-scorer",
      label: "Highest Scorer of the Season",
      tone: "gold",
      ownerId: topScorer.ownerId,
      manager: topScorer.manager,
      valueLabel: `${topScorer.fpts} pts`,
    });
  }

  // Biggest upset / closest loss / most bench points — computed from weekly matchups
  const weeks = Object.keys(season.matchupsByWeek)
    .map(Number)
    .sort((a, b) => a - b);
  let closestLoss = null;
  let mostBenchPoints = null;
  const runningRecord = new Map();
  let biggestSeasonUpset = null;

  for (const week of weeks) {
    const entries = season.matchupsByWeek[week];
    if (!entries?.length) continue;
    for (const pairEntries of pairMatchups(entries)) {
      if (pairEntries.length < 2) continue;
      const sides = pairEntries.map((e) => {
        const ownerId = rosterOwner(season, e.roster_id);
        const startersSum = (e.starters_points || []).reduce((a, b) => a + (b || 0), 0);
        const allSum = Object.values(e.players_points || {}).reduce((a, b) => a + (b || 0), 0);
        return {
          ownerId,
          points: round1(e.points ?? 0),
          benchPoints: round1(allSum - startersSum),
        };
      });
      const [a, b] = sides;
      if (a.points === 0 && b.points === 0) continue;

      for (const s of sides) {
        if (!mostBenchPoints || s.benchPoints > mostBenchPoints.benchPoints) {
          mostBenchPoints = { ...s, week };
        }
      }

      const winner = a.points === b.points ? null : a.points > b.points ? a : b;
      const loser = a.points === b.points ? null : a.points > b.points ? b : a;
      if (winner && loser) {
        const diff = round1(winner.points - loser.points);
        if (!closestLoss || diff < closestLoss.diff) {
          closestLoss = { ownerId: loser.ownerId, diff, week };
        }
        const wr = runningRecord.get(winner.ownerId) || { w: 0, l: 0 };
        const lr = runningRecord.get(loser.ownerId) || { w: 0, l: 0 };
        const wrPct = wr.w + wr.l > 0 ? wr.w / (wr.w + wr.l) : 0.5;
        const lrPct = lr.w + lr.l > 0 ? lr.w / (lr.w + lr.l) : 0.5;
        if (lrPct - wrPct > 0.001) {
          const gap = round1(lrPct - wrPct);
          if (!biggestSeasonUpset || gap > biggestSeasonUpset.gap) {
            biggestSeasonUpset = { ownerId: winner.ownerId, beat: loser.ownerId, gap, week };
          }
        }
        for (const s of sides) {
          const rr = runningRecord.get(s.ownerId) || { w: 0, l: 0 };
          if (s.ownerId === winner.ownerId) rr.w += 1;
          else rr.l += 1;
          runningRecord.set(s.ownerId, rr);
        }
      }
    }
  }

  if (closestLoss) {
    trophies.push({
      id: "closest-loss",
      label: "Closest Loss",
      tone: "violet",
      ownerId: closestLoss.ownerId,
      manager: managerLabel(managers, closestLoss.ownerId),
      valueLabel: `Lost by ${closestLoss.diff} (Wk ${closestLoss.week})`,
    });
  }
  if (mostBenchPoints) {
    trophies.push({
      id: "bench-points",
      label: "Most Points Left on Bench",
      tone: "violet",
      ownerId: mostBenchPoints.ownerId,
      manager: managerLabel(managers, mostBenchPoints.ownerId),
      valueLabel: `${mostBenchPoints.benchPoints} pts (Wk ${mostBenchPoints.week})`,
    });
  }
  if (biggestSeasonUpset) {
    trophies.push({
      id: "biggest-upset",
      label: "Biggest Upset",
      tone: "gold",
      ownerId: biggestSeasonUpset.ownerId,
      manager: managerLabel(managers, biggestSeasonUpset.ownerId),
      valueLabel: `Upset ${managerLabel(managers, biggestSeasonUpset.beat)} (Wk ${biggestSeasonUpset.week})`,
    });
  }

  return trophies;
}

export function getChampion(season, managers) {
  if (!season.winnersBracket?.length) return null;
  const final = season.winnersBracket.find((m) => m.p === 1 && m.w != null);
  if (!final) return null;
  const ownerId = rosterOwner(season, final.w);
  return { ownerId, manager: managerLabel(managers, ownerId), valueLabel: season.season };
}

// ---- power rankings (simple composite: record + recent form + points) ------------

export function computePowerRankings(season, managers, throughWeek) {
  const standings = computeStandings(season, managers);
  const weeks = Object.keys(season.matchupsByWeek)
    .map(Number)
    .filter((w) => w <= (throughWeek ?? MAX_WEEKS))
    .sort((a, b) => a - b);

  const recentWeeks = weeks.slice(-3); // last 3 weeks of form
  const recentPoints = new Map();
  for (const week of recentWeeks) {
    const entries = season.matchupsByWeek[week];
    if (!entries) continue;
    for (const e of entries) {
      const ownerId = rosterOwner(season, e.roster_id);
      if (!ownerId) continue;
      const arr = recentPoints.get(ownerId) || [];
      if (e.points) arr.push(e.points);
      recentPoints.set(ownerId, arr);
    }
  }

  const maxFpts = Math.max(1, ...standings.map((s) => s.fpts));

  const ranked = standings.map((s) => {
    const recent = recentPoints.get(s.ownerId) || [];
    const recentAvg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
    const winPct = s.wins + s.losses + s.ties > 0 ? s.wins / (s.wins + s.losses + s.ties) : 0;
    const score = winPct * 60 + (s.fpts / maxFpts) * 25 + Math.min(recentAvg / 15, 1) * 15;
    return { ...s, recentAvg: round1(recentAvg), score: round1(score) };
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked;
}
