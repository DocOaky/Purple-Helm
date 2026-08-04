import { useEffect, useState } from "react";
import {
  computeStandings,
  computeAllTimeRecords,
  getChampion,
  rosterOwner,
  managerLabel,
} from "../api/leagueData";
import { getAllPlayers, playerName } from "../api/sleeper";
import { SectionHeading, Card } from "../components/Section";
import ManagerAvatar from "../components/ManagerAvatar";
import { Crown } from "lucide-react";

export default function History({ leagueData }) {
  const { seasons, managers } = leagueData;
  const managerAvatar = (ownerId) => managers.get(ownerId)?.avatar;
  const records = computeAllTimeRecords(leagueData);
  const orderedSeasons = [...seasons].reverse();

  return (
    <div className="space-y-12">
      <section>
        <SectionHeading eyebrow="League Lore" title="Notable Records" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <RecordCard
            label="Highest Single-Week Score"
            value={records.highestWeekScore ? `${records.highestWeekScore.points.toFixed(1)} pts` : "—"}
            sub={records.highestWeekScore ? `${managerLabel(managers, records.highestWeekScore.ownerId)} · ${records.highestWeekScore.season} Wk ${records.highestWeekScore.week}` : ""}
          />
          <RecordCard
            label="Longest Win Streak"
            value={records.longestWinStreak ? `${records.longestWinStreak.length} games` : "—"}
            sub={records.longestWinStreak ? `${managerLabel(managers, records.longestWinStreak.ownerId)} · ${records.longestWinStreak.season}` : ""}
          />
          <RecordCard
            label="Biggest Blowout"
            value={records.biggestBlowout ? `${records.biggestBlowout.diff.toFixed(1)} pt margin` : "—"}
            sub={records.biggestBlowout ? `${records.biggestBlowout.season} Wk ${records.biggestBlowout.week}` : ""}
          />
          <RecordCard
            label="Closest Game"
            value={records.closestGame ? `${records.closestGame.diff.toFixed(1)} pt margin` : "—"}
            sub={records.closestGame ? `${records.closestGame.season} Wk ${records.closestGame.week}` : ""}
          />
          <RecordCard
            label="Biggest Upset"
            value={records.biggestUpset ? `+${(records.biggestUpset.gap * 100).toFixed(0)} pt win-% gap` : "—"}
            sub={
              records.biggestUpset
                ? `${managerLabel(managers, records.biggestUpset.winner.ownerId)} beat ${managerLabel(managers, records.biggestUpset.loser.ownerId)}`
                : ""
            }
          />
        </div>
      </section>

      <section>
        <SectionHeading eyebrow="Every Year" title="Champions" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {orderedSeasons.map((season) => {
            const champion = getChampion(season, managers);
            return (
              <Card key={season.leagueId} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-helm-surface2 flex items-center justify-center text-helm-gold shrink-0">
                  <Crown size={18} strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-helm-muted">{season.season}</p>
                  {champion ? (
                    <p className="text-sm font-semibold truncate">{champion.manager}</p>
                  ) : (
                    <p className="text-sm text-helm-muted">In progress</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {orderedSeasons.map((season) => (
        <SeasonDetail key={season.leagueId} season={season} managers={managers} managerAvatar={managerAvatar} />
      ))}
    </div>
  );
}

function RecordCard({ label, value, sub }) {
  return (
    <Card>
      <p className="text-[11px] font-mono uppercase tracking-wide text-helm-muted mb-1">{label}</p>
      <p className="font-display text-2xl text-helm-gold tracking-wide">{value}</p>
      <p className="text-xs text-helm-muted mt-0.5">{sub}</p>
    </Card>
  );
}

function SeasonDetail({ season, managers, managerAvatar }) {
  const standings = computeStandings(season, managers);
  const [players, setPlayers] = useState(null);
  const [draftOpen, setDraftOpen] = useState(false);

  useEffect(() => {
    if (draftOpen && !players) {
      getAllPlayers().then(setPlayers).catch(() => setPlayers({}));
    }
  }, [draftOpen, players]);

  const rounds = groupBracketByRound(season.winnersBracket);

  return (
    <section className="border-t border-helm-border pt-8">
      <SectionHeading eyebrow="Season Detail" title={season.season} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <p className="text-sm font-semibold mb-3">Final Standings</p>
          <ol className="space-y-2">
            {standings.map((r, i) => (
              <li key={r.ownerId} className="flex items-center gap-2.5 text-sm">
                <span className="font-mono text-helm-muted w-4">{i + 1}</span>
                <ManagerAvatar manager={r.manager} avatarId={managerAvatar(r.ownerId)} size={22} />
                <span className="flex-1 truncate">{r.manager}</span>
                <span className="font-mono text-xs text-helm-muted">{r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <p className="text-sm font-semibold mb-3">Playoff Bracket</p>
          {rounds.length === 0 ? (
            <p className="text-xs text-helm-muted">No playoff bracket available for this season yet.</p>
          ) : (
            <div className="space-y-4">
              {rounds.map(([roundNum, matches]) => (
                <div key={roundNum}>
                  <p className="text-[11px] font-mono uppercase tracking-wide text-helm-goldDim mb-1.5">
                    Round {roundNum}
                  </p>
                  <div className="space-y-1.5">
                    {matches.map((m) => (
                      <div key={m.m} className="flex items-center justify-between text-xs bg-helm-surface2 rounded-lg px-3 py-2">
                        <span className={m.w === m.t1 ? "text-helm-gold" : "text-helm-muted"}>
                          {teamLabel(season, managers, m.t1)}
                        </span>
                        <span className="text-helm-muted font-mono">vs</span>
                        <span className={m.w === m.t2 ? "text-helm-gold" : "text-helm-muted"}>
                          {teamLabel(season, managers, m.t2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <button
          onClick={() => setDraftOpen((v) => !v)}
          className="text-xs font-mono text-helm-goldDim hover:text-helm-gold"
        >
          {draftOpen ? "Hide" : "Show"} {season.season} draft board →
        </button>
        {draftOpen && (
          <Card className="mt-3 overflow-x-auto">
            {!players ? (
              <p className="text-xs text-helm-muted">Loading player data...</p>
            ) : season.draftPicks?.length ? (
              <DraftBoard picks={season.draftPicks} players={players} managers={managers} season={season} />
            ) : (
              <p className="text-xs text-helm-muted">No draft data available for this season.</p>
            )}
          </Card>
        )}
      </div>
    </section>
  );
}

function DraftBoard({ picks, players, managers, season }) {
  const rounds = new Map();
  for (const p of picks) {
    if (!rounds.has(p.round)) rounds.set(p.round, []);
    rounds.get(p.round).push(p);
  }
  const sortedRounds = [...rounds.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <div className="space-y-4 min-w-[500px]">
      {sortedRounds.map(([round, roundPicks]) => (
        <div key={round}>
          <p className="text-[11px] font-mono uppercase tracking-wide text-helm-goldDim mb-1.5">Round {round}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {roundPicks
              .sort((a, b) => a.pick_no - b.pick_no)
              .map((p) => (
                <div key={p.pick_no} className="flex items-center gap-2 text-xs bg-helm-surface2 rounded-lg px-3 py-2">
                  <span className="font-mono text-helm-muted w-8">#{p.pick_no}</span>
                  <span className="text-helm-text truncate flex-1">{playerName(players, p.player_id)}</span>
                  <span className="text-helm-muted truncate">{managerLabel(managers, p.picked_by)}</span>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function groupBracketByRound(bracket) {
  if (!bracket?.length) return [];
  const byRound = new Map();
  for (const m of bracket) {
    if (m.p) continue; // skip 3rd-place/placement-only entries for the primary view
    if (!byRound.has(m.r)) byRound.set(m.r, []);
    byRound.get(m.r).push(m);
  }
  return [...byRound.entries()].sort((a, b) => a[0] - b[0]);
}

function teamLabel(season, managers, rosterId) {
  if (rosterId == null) return "TBD";
  const ownerId = rosterOwner(season, rosterId);
  return managerLabel(managers, ownerId);
}
