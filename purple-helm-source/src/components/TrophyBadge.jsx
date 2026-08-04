import {
  Crown,
  Frown,
  Ghost,
  TrendingUp,
  Zap,
  Sofa,
  Swords,
  Flame,
  Trophy,
} from "lucide-react";
import ManagerAvatar from "./ManagerAvatar";

const ICONS = {
  champion: Crown,
  "toilet-bowl": Frown,
  cursed: Ghost,
  "top-scorer": TrendingUp,
  "closest-loss": Zap,
  "bench-points": Sofa,
  "biggest-upset": Swords,
  "hot-streak": Flame,
};

const TONE_RING = {
  gold: "border-helm-gold text-helm-gold",
  violet: "border-helm-violet text-helm-violet",
  sad: "border-helm-muted text-helm-muted",
};

export default function TrophyBadge({ trophy, avatarId, size = "md" }) {
  const Icon = ICONS[trophy.id] || Trophy;
  const ring = TONE_RING[trophy.tone] || TONE_RING.violet;
  const dims = size === "lg" ? "w-20 h-20" : "w-14 h-14";
  const iconSize = size === "lg" ? 28 : 20;

  return (
    <div className="flex flex-col items-center gap-2 text-center w-32">
      <div
        className={`${dims} border-2 ${ring} flex items-center justify-center bg-helm-surface`}
        style={{ clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)" }}
      >
        <Icon size={iconSize} strokeWidth={1.75} />
      </div>
      <div>
        <p className="text-xs font-semibold text-helm-text leading-tight">{trophy.label}</p>
        <div className="flex items-center justify-center gap-1.5 mt-1">
          <ManagerAvatar manager={trophy.manager} avatarId={avatarId} size={16} />
          <p className="text-[11px] text-helm-muted">{trophy.manager}</p>
        </div>
        {trophy.valueLabel && <p className="text-[11px] font-mono text-helm-goldDim mt-0.5">{trophy.valueLabel}</p>}
      </div>
    </div>
  );
}
