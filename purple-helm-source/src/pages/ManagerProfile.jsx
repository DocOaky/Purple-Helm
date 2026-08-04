import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import {
  computeStandings,
  computeSeasonTrophies,
  computeAllTimeRecords,
} from "../api/leagueData";
import { getAllPlayers } from "../api/sleeper";
import { SectionHeading, Card } from "../components/Section";
import ManagerAvatar from "../components/ManagerAvatar";
import TrophyBadge from "../components/TrophyBadge";

export default function ManagerProfile({ leagueData }) {
  const { ownerId } = useParams();
  const { seasons, managers } = leagueData;
  const manager = managers.get(ownerId);
  const records = computeAllTimeRecords(leagueData);
  const allTime = records.allTimeStandings.find((r) => r.ownerId === ownerId);
  const [players, setPlayers] = useState(null);

  useEffect(() => {
    getAllPlayers().then(setPlayers).catch(() => setPlayers({}));
  }, []);

  const seasonRows = useMemo(() => {
    return [...seasons]
      .reverse()
      .map((season) => {
        const standings = computeStandings(season, managers);
        const place = standings.findIndex((s) => s.ownerId === ownerId);
        if (place === -1) return null;
        const row = standings[place];
        return { season: season.season, place: place + 1, ...row };
      })
      .filter(Boolean);
  }, [seasons, managers, ownerId]);

  const trophies = useMemo(() => {
    const all = [];
    for (const season of seasons) {
      for (const t of computeSeasonTrophies(season, managers)) {
        if (t.ownerId === ownerId) all.push({ ...t, season: season.season });
      }
    }
    return all;
  }, [seasons, managers, ownerId]);

  const draftTendencies = useMemo(() => {
    if (!players) return null;
    const posCounts = new Map();
    let totalPicks = 0;
    for (const season of seasons) {
      const roster = season.rosters.find((r) => r.owner_id === ownerId);
      if (!roster) continue;
      for (const pick of season.draftPicks || []) {
        if (pick.roster_id !== roster.roster_id && pick.picked_by !== ownerId) continue;
        const pos = players[pick.player_id]?.position || "Unknown";
        posCounts.set(pos, (posCounts.get(pos) || 0) + 1);
        totalPicks += 1;
      }
    }
    return { posCounts: [...posCounts.entries()].sort((a, b) => b[1] - a[1]), totalPicks };
  }, [players, seasons, ownerId]);

  if (!manager) {
    return <p className="text-helm-muted">Manager not found.</p>;
  }

  return (
    <div className="space-y-8">
      <Link to="/managers" className="inline-flex items-center gap-1 text-xs text-helm-muted hover:text-helm-gold">
        <ChevronLeft size={14} /> All managers
      </Link>

      <div className="flex items-center gap-4">
        <ManagerAvatar manager={manager.displayName} avatarId={manager.avatar} size={64} />
        <div>
          <h1 className="font-display text-3xl tracking-wide">{manager.teamName || manager.displayName}</h1>
          {manager.teamName && <p className="text-sm text-helm-muted">{manager.displayName}</p>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatBlock label="All-Time Record" value={allTime ? `${allTime.wins}-${allTime.losses}${allTime.ties ? `-${allTime.ties}` : ""}` : "—"} />
        <StatBlock label="Points For" value={allTime ? allTime.fpts.toLocaleString() : "—"} />
        <StatBlock label="Points Against" value={allTime ? allTime.fptsAgainst.toLocaleString() : "—"} />
      </div>

      <section>
        <SectionHeading eyebrow="Hardware" title="Trophy Case" />
        {trophies.length === 0 ? (
          <p className="text-sm text-helm-muted">No trophies yet — plenty of season left to change that.</p>
        ) : (
          <Card>
            <div className="flex flex-wrap gap-5">
              {trophies.map((t, i) => (
                <TrophyBadge
                  key={`${t.id}-${t.season}-${i}`}
                  trophy={{ ...t, valueLabel: `${t.season} · ${t.valueLabel ?? ""}` }}
                  avatarId={manager.avatar}
                />
              ))}
            </div>
          </Card>
        )}
      </section>

      <section>
        <SectionHeading eyebrow="Year by Year" title="Season History" />
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-helm-muted text-xs font-mono uppercase tracking-wide border-b border-helm-border">
                <th className="py-2 pr-2 font-medium">Season</th>
                <th className="py-2 pr-2 font-medium text-right">Finish</th>
                <th className="py-2 pr-2 font-medium text-right">Record</th>
                <th className="py-2 pr-2 font-medium text-right">PF</th>
              </tr>
            </thead>
            <tbody>
              {seasonRows.map((r) => (
                <tr key={r.season} className="border-b border-helm-border/60 last:border-0">
                  <td className="py-2 pr-2 font-mono text-helm-muted">{r.season}</td>
                  <td className="py-2 pr-2 text-right font-mono">{ordinal(r.place)}</td>
                  <td className="py-2 pr-2 text-right font-mono tabular-nums">
                    {r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""}
                  </td>
                  <td className="py-2 pr-2 text-right font-mono tabular-nums text-helm-gold">{r.fpts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      <section>
        <SectionHeading eyebrow="Draft Room Habits" title="Draft Tendencies" />
        <Card>
          {!draftTendencies ? (
            <p className="text-xs text-helm-muted">Loading player data...</p>
          ) : draftTendencies.totalPicks === 0 ? (
            <p className="text-sm text-helm-muted">No draft data available.</p>
          ) : (
            <div className="space-y-2">
              {draftTendencies.posCounts.map(([pos, count]) => (
                <div key={pos} className="flex items-center gap-3">
                  <span className="w-10 text-xs font-mono text-helm-muted">{pos}</span>
                  <div className="flex-1 h-2 bg-helm-surface2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-helm-gold"
                      style={{ width: `${(count / draftTendencies.totalPicks) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono text-helm-muted w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}

function StatBlock({ label, value }) {
  return (
    <Card className="text-center">
      <p className="text-[11px] font-mono uppercase tracking-wide text-helm-muted mb-1">{label}</p>
      <p className="font-display text-2xl text-helm-gold tracking-wide">{value}</p>
    </Card>
  );
}

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
