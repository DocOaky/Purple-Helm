import { useState } from "react";
import {
  computeStandings,
  computePowerRankings,
  computeAllTimeRecords,
  getCurrentSeason,
} from "../api/leagueData";
import { SectionHeading, Card } from "../components/Section";
import StandingsTable from "../components/StandingsTable";
import ManagerAvatar from "../components/ManagerAvatar";

export default function Standings({ leagueData }) {
  const { managers, seasons } = leagueData;
  const managerAvatar = (ownerId) => managers.get(ownerId)?.avatar;
  const currentSeason = getCurrentSeason(leagueData);
  const [seasonId, setSeasonId] = useState(currentSeason?.leagueId);
  const season = seasons.find((s) => s.leagueId === seasonId) || currentSeason;

  const standings = season ? computeStandings(season, managers) : [];
  const powerRankings = season ? computePowerRankings(season, managers, Number(leagueData.nflState?.week)) : [];
  const records = computeAllTimeRecords(leagueData);

  return (
    <div className="space-y-10">
      <section>
        <SectionHeading
          eyebrow="Regular Season"
          title="Standings"
          action={
            <select
              value={seasonId}
              onChange={(e) => setSeasonId(e.target.value)}
              className="bg-helm-surface border border-helm-border rounded-lg text-sm px-3 py-1.5 text-helm-text"
            >
              {[...seasons].reverse().map((s) => (
                <option key={s.leagueId} value={s.leagueId}>
                  {s.season}
                </option>
              ))}
            </select>
          }
        />
        <Card>
          <StandingsTable rows={standings} managerAvatar={managerAvatar} />
        </Card>
      </section>

      <section id="power">
        <SectionHeading eyebrow={season?.season} title="Power Rankings" />
        <Card>
          <p className="text-xs text-helm-muted mb-4 font-mono">
            Composite of win %, total points, and scoring over the last 3 weeks.
          </p>
          <ol className="space-y-3">
            {powerRankings.map((r, i) => (
              <li key={r.ownerId} className="flex items-center gap-3">
                <span className="font-display text-xl text-helm-goldDim w-6">{i + 1}</span>
                <ManagerAvatar manager={r.manager} avatarId={managerAvatar(r.ownerId)} size={32} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{r.manager}</p>
                  <p className="text-[11px] text-helm-muted font-mono">
                    {r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""} · {r.fpts} pts · last 3 wks avg {r.recentAvg}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      <section>
        <SectionHeading eyebrow="Every Season Combined" title="All-Time Standings" />
        <Card>
          <StandingsTable
            rows={records.allTimeStandings}
            managerAvatar={managerAvatar}
          />
        </Card>
      </section>
    </div>
  );
}
