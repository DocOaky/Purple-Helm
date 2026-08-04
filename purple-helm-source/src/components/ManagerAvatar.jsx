import { avatarUrl } from "../api/sleeper";

export default function ManagerAvatar({ manager, avatarId, size = 36 }) {
  const url = avatarUrl(avatarId);
  const initial = (manager || "?").trim().charAt(0).toUpperCase();

  return (
    <div
      className="rounded-full bg-helm-surface2 border border-helm-border flex items-center justify-center overflow-hidden shrink-0"
      style={{ width: size, height: size }}
      title={manager}
    >
      {url ? (
        <img src={url} alt={manager} className="w-full h-full object-cover" loading="lazy" />
      ) : (
        <span className="font-display text-helm-gold" style={{ fontSize: size * 0.45 }}>
          {initial}
        </span>
      )}
    </div>
  );
}
