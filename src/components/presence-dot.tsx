"use client";

export default function PresenceDot({
  status,
  size = "sm",
}: {
  status: "online" | "away" | "offline";
  size?: "sm" | "md";
}) {
  const sizeClass = size === "md" ? "h-2.5 w-2.5" : "h-2 w-2";
  const colorClass =
    status === "online"
      ? "bg-emerald-500"
      : status === "away"
      ? "bg-amber-400"
      : "bg-slate-300";

  return (
    <span className="relative flex" title={status}>
      {status === "online" && (
        <span
          className={`absolute inline-flex ${sizeClass} animate-ping rounded-full bg-emerald-400 opacity-75`}
        />
      )}
      <span className={`relative inline-flex ${sizeClass} rounded-full ${colorClass}`} />
    </span>
  );
}
