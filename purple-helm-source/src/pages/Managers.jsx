import { Link } from "react-router-dom";
import { computeAllTimeRecords } from "../api/leagueData";
import { SectionHeading, Card } from "../components/Section";
import ManagerAvatar from "../components/ManagerAvatar";

export default function Managers({ leagueData }) {
  const { managers } = leagueData;
  const records = computeAllTimeRecords(leagueData);
  const rows = records.allTimeStandings;

  return (
    <div>
      <SectionHeading eyebrow="The League" title="Managers" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map((r) => (
          <Link key={r.ownerId} to={`/managers/${r.ownerId}`}>
            <Card className="flex items-center gap-3 hover:border-helm-gold transition-colors h-full">
              <ManagerAvatar manager={r.manager} avatarId={managers.get(r.ownerId)?.avatar} size={44} />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{r.manager}</p>
                <p className="text-xs text-helm-muted font-mono">
                  {r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""} all-time
                </p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
