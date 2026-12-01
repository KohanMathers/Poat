export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" fill="#17171a" />
      <path d="M22 50V22a12 12 0 1 1 12 12h-6" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="34" cy="22" r="4" fill="#d4f25a" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="logo" style={{ fontSize: size * 0.72 }}>
      <LogoMark size={size} />
      <span className="logo__word">poat</span>
    </span>
  );
}
