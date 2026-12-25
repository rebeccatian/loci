export default function PageLoader() {
  return (
    <div
      role="status"
      className="fixed inset-0 z-110 flex flex-col items-center justify-center gap-4 bg-background text-foreground"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 56 56"
        className="size-14 text-pink-200 motion-safe:animate-[spin_5s_linear_infinite]"
      >
        {Array.from({ length: 8 }, (_, index) => (
          <ellipse
            key={index}
            cx="28"
            cy="14"
            rx="7"
            ry="12"
            transform={`rotate(${index * 45} 28 28)`}
            fill="currentColor"
            stroke="#ae647a"
          />
        ))}
        <circle cx="28" cy="28" r="8" fill="#facc55" stroke="#985d20" />
      </svg>
      <span className="font-heading text-xl">Loading Loci…</span>
    </div>
  );
}
