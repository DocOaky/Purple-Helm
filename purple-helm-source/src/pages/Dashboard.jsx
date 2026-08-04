import { Link } from "react-router-dom";
import { Flame, Swords, Zap } from "lucide-react";
import {
  currentWeekPairs,
  computeWeekHighlights,
  computeStandings,
  computePowerRankings,
  computeAllTimeRecords,
  headToHead,
} from "../api/leagueData";
import { SectionHeading, Card } from "../components/Section";
import ScoreboardStrip from "../components/ScoreboardStrip";
import StandingsTable from "../components/StandingsTable";
import ManagerAvatar from "../components/ManagerAvatar";

export default function Dashboard({ leagueData }) {
  const { managers } = leagueData;
  const managerAvatar = (ownerId) => managers.get(ownerId)?.avatar;

  const { week, season, pairs } = currentWeekPairs(leagueData);
  const highlights = computeWeekHighlights(pairs);
  const standings = season ? computeStandings(season, managers) : [];
  const powerRankings = season ? computePowerRankings(season, managers, week).slice(0, 3) : [];
  const records = computeAllTimeRecords(leagueData);

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading eyebrow={season ? `${season.season} Season` : ""} title={week ? `Week ${week} Matchups` : "Matchups"} />
        <ScoreboardStrip week={week} pairs={pairs} managerAvatar={managerAvatar} />
      </section>

      {highlights && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <HighlightCard
            icon={Flame}
            label="Top Score"
            manager={highlights.topScore?.manager}
            avatarId={managerAvatar(highlights.topScore?.ownerId)}
            value={highlights.topScore ? `${highlights.topScore.points.toFixed(1)} pts` : "—"}
          />
          <HighlightCard
            icon={Zap}
            label="Closest Game"
            manager={
              highlights.closest
                ? `${highlights.closest.pair.sides[0].manager} vs ${highlights.closest.pair.sides[1].manager}`
                : null
            }
            value={highlights.closest ? `${highlights.closest.diff.toFixed(1)} pt margin` : "—"}
          />
          <HighlightCard
            icon={Swords}
            label="Biggest Blowout"
            manager={
              highlights.blowout
                ? `${highlights.blowout.pair.sides[0].manager} vs ${highlights.blowout.pair.sides[1].manager}`
                : null
            }
            value={highlights.blowout ? `${highlights.blowout.diff.toFixed(1)} pt margin` : "—"}
          />
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <section className="lg:col-span-3">
          <SectionHeading eyebrow="This Week, Last Time" title="Head-to-Head History" />
          <div className="space-y-3">
            {pairs.length === 0 && <p className="text-sm text-helm-muted">No matchups to compare yet.</p>}
            {pairs.map((pair) => {
              if (pair.sides.length < 2) return null;
              const [a, b] = pair.sides;
              const { games } = headToHead(records, managers, a.ownerId, b.ownerId);
              const pastGames = games.filter((g) => !(g.season === season?.season && g.week === week));
              return (
                <Card key={pair.matchupId}>
                  <p className="text-sm font-semibold text-helm-text mb-2">
                    {a.manager} <span className="text-helm-muted font-normal">vs</span> {b.manager}
                  </p>
                  {pastGames.length === 0 ? (
                    <p className="text-xs text-helm-muted">First time these two have played.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {pastGames.map((g, i) => {
                        const aScore = g.a.ownerId === a.ownerId ? g.a.points : g.b.points;
                        const bScore = g.a.ownerId === a.ownerId ? g.b.points : g.a.points;
                        const aWon = g.winnerOwnerId === a.ownerId;
                        const tie = g.winnerOwnerId === null;
                        return (
                          <li key={i} className="flex items-center justify-between text-xs font-mono">
                            <span className="text-helm-muted">
                              {g.season} · Wk {g.week}
                            </span>
                            <span className={aWon ? "text-helm-gold" : tie ? "text-helm-muted" : "text-helm-text"}>
                              {aScore.toFixed(1)}
                            </span>
                            <span className="text-helm-muted">–</span>
                            <span className={!aWon && !tie ? "text-helm-gold" : "text-helm-text"}>{bScore.toFixed(1)}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-2 space-y-8">
          <div>
            <SectionHeading eyebrow="Snapshot" title="Standings" action={
              <Link to="/standings" className="text-xs text-helm-goldDim hover:text-helm-gold">View all →</Link>
            } />
            <Card>
              <StandingsTable rows={standings.slice(0, 6)} managerAvatar={managerAvatar} compact />
            </Card>
          </div>

          <div>
            <SectionHeading eyebrow="Trending" title="Power Rankings" action={
              <Link to="/standings#power" className="text-xs text-helm-goldDim hover:text-helm-gold">Full board →</Link>
            } />
            <Card>
              <ol className="space-y-3">
                {powerRankings.map((r, i) => (
                  <li key={r.ownerId} className="flex items-center gap-3">
                    <span className="font-display text-lg text-helm-goldDim w-5">{i + 1}</span>
                    <ManagerAvatar manager={r.manager} avatarId={managerAvatar(r.ownerId)} size={28} />
                    <span className="text-sm flex-1 truncate">{r.manager}</span>
                    <span className="font-mono text-xs text-helm-muted">{r.wins}-{r.losses}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}

function HighlightCard({ icon: Icon, label, manager, avatarId, value }) {
  return (
    <Card className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-helm-surface2 flex items-center justify-center text-helm-gold shrink-0">
        <Icon size={18} strokeWidth={1.75} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-mono uppercase tracking-wide text-helm-muted">{label}</p>
        <p className="text-sm font-semibold text-helm-text truncate">{manager || "—"}</p>
        <p className="text-xs text-helm-goldDim font-mono">{value}</p>
      </div>
    </Card>
  );
}
