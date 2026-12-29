interface LogoProps {
  size?: number;
  dark?: boolean;
  showText?: boolean;
}

export function Logo({ size = 32, dark = false, showText = true }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="rounded-xl flex items-center justify-center font-display select-none"
        style={{
          width: size,
          height: size,
          background: dark ? '#F4EFE6' : '#1C1612',
          color: dark ? '#1C1612' : '#F4EFE6',
          fontSize: size * 0.46,
          letterSpacing: '-0.04em',
        }}
        aria-hidden
      >
        D<span style={{ color: '#3D9B72' }}>+</span>
      </div>
      {showText && (
        <span
          className={`font-display tracking-tight ${dark ? 'text-navy-50' : 'text-navy-800'}`}
          style={{ fontSize: size * 0.52 }}
        >
          Dukaan<span className="text-mint-400">+</span>
        </span>
      )}
    </div>
  );
}
