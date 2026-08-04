import ManagerAvatar from "./ManagerAvatar";

export default function ScoreboardStrip({ week, pairs, managerAvatar }) {
  if (!pairs.length) {
    return (
      <div className="border border-dashed border-helm-border rounded-xl p-8 text-center text-helm-muted">
        No matchups found for week {week} yet.
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar snap-x">
      {pairs.map((pair) => {
        const [a, b] = pair.sides;
        if (!a || !b) return null;
        const leading = a.points === b.points ? null : a.points > b.points ? a.rosterId : b.rosterId;
        return (
          <div
            key={pair.matchupId}
            className="snap-start shrink-0 w-[260px] bg-helm-surface border border-helm-border rounded-xl p-4"
          >
            <MatchRow side={a} isLeading={leading === a.rosterId} avatarId={managerAvatar(a.ownerId)} />
            <div className="h-px bg-helm-border my-2.5" />
            <MatchRow side={b} isLeading={leading === b.rosterId} avatarId={managerAvatar(b.ownerId)} />
          </div>
        );
      })}
    </div>
  );
}

function MatchRow({ side, isLeading, avatarId }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <ManagerAvatar manager={side.manager} avatarId={avatarId} size={28} />
        <span className={`text-sm truncate ${isLeading ? "text-helm-text font-semibold" : "text-helm-muted"}`}>
          {side.manager}
        </span>
      </div>
      <span className={`font-mono text-lg tabular-nums ${isLeading ? "text-helm-gold" : "text-helm-muted"}`}>
        {side.points.toFixed(1)}
      </span>
    </div>
  );
}
