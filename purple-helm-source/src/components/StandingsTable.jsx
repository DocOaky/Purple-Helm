import { Link } from "react-router-dom";
import ManagerAvatar from "./ManagerAvatar";

export default function StandingsTable({ rows, managerAvatar, compact = false, linkToManagers = true }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-helm-muted text-xs font-mono uppercase tracking-wide border-b border-helm-border">
            <th className="py-2 pr-2 font-medium">#</th>
            <th className="py-2 pr-2 font-medium">Manager</th>
            <th className="py-2 pr-2 font-medium text-right">W-L{compact ? "" : "-T"}</th>
            <th className="py-2 pr-2 font-medium text-right">PF</th>
            {!compact && <th className="py-2 pr-2 font-medium text-right">PA</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const label = (
              <span className="flex items-center gap-2 min-w-0">
                <ManagerAvatar manager={r.manager} avatarId={managerAvatar?.(r.ownerId)} size={24} />
                <span className="truncate">{r.manager}</span>
              </span>
            );
            return (
              <tr key={r.ownerId ?? r.rosterId} className="border-b border-helm-border/60 last:border-0">
                <td className="py-2 pr-2 font-mono text-helm-muted">{i + 1}</td>
                <td className="py-2 pr-2 font-medium text-helm-text">
                  {linkToManagers && r.ownerId ? (
                    <Link to={`/managers/${r.ownerId}`} className="hover:text-helm-gold transition-colors">
                      {label}
                    </Link>
                  ) : (
                    label
                  )}
                </td>
                <td className="py-2 pr-2 text-right font-mono tabular-nums">
                  {r.wins}-{r.losses}
                  {!compact && r.ties ? `-${r.ties}` : ""}
                </td>
                <td className="py-2 pr-2 text-right font-mono tabular-nums text-helm-gold">{r.fpts}</td>
                {!compact && <td className="py-2 pr-2 text-right font-mono tabular-nums text-helm-muted">{r.fptsAgainst}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
