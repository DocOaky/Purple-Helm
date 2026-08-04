import { useMemo, useState } from "react";
import { computeSeasonTrophies } from "../api/leagueData";
import { SectionHeading, Card } from "../components/Section";
import TrophyBadge from "../components/TrophyBadge";

export default function Trophies({ leagueData }) {
  const { seasons, managers } = leagueData;
  const [view, setView] = useState("season");

  const bySeasonn = useMemo(
    () => [...seasons].reverse().map((season) => ({ season, trophies: computeSeasonTrophies(season, managers) })),
    [seasons, managers]
  );

  const byManager = useMemo(() => {
    const map = new Map();
    for (const { season, trophies } of bySeasonn) {
      for (const t of trophies) {
        if (!t.ownerId) continue;
        if (!map.has(t.ownerId)) map.set(t.ownerId, { manager: t.manager, ownerId: t.ownerId, trophies: [] });
        map.get(t.ownerId).trophies.push({ ...t, season: season.season });
      }
    }
    return [...map.values()].sort((a, b) => b.trophies.length - a.trophies.length);
  }, [bySeasonn]);

  return (
    <div className="space-y-10">
      <SectionHeading
        eyebrow="Hardware"
        title="Trophy Case"
        action={
          <div className="flex gap-1 bg-helm-surface border border-helm-border rounded-full p-1">
            {["season", "manager"].map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-full text-xs capitalize transition-colors ${
                  view === v ? "bg-helm-gold text-helm-bg font-semibold" : "text-helm-muted"
                }`}
              >
                By {v}
              </button>
            ))}
          </div>
        }
      />

      {view === "season"
        ? bySeasonn.map(({ season, trophies }) => (
            <Card key={season.leagueId}>
              <p className="font-display text-xl text-helm-gold tracking-wide mb-4">{season.season}</p>
              {trophies.length === 0 ? (
                <p className="text-sm text-helm-muted">No trophies calculated yet for this season.</p>
              ) : (
                <div className="flex flex-wrap gap-5">
                  {trophies.map((t) => (
                    <TrophyBadge key={t.id} trophy={t} avatarId={managers.get(t.ownerId)?.avatar} />
                  ))}
                </div>
              )}
            </Card>
          ))
        : byManager.map((m) => (
            <Card key={m.ownerId}>
              <p className="font-display text-xl text-helm-text tracking-wide mb-4">{m.manager}</p>
              <div className="flex flex-wrap gap-5">
                {m.trophies.map((t, i) => (
                  <TrophyBadge key={`${t.id}-${t.season}-${i}`} trophy={{ ...t, valueLabel: `${t.season} · ${t.valueLabel ?? ""}` }} avatarId={managers.get(t.ownerId)?.avatar} />
                ))}
              </div>
            </Card>
          ))}
    </div>
  );
}
