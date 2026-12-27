type LogoMarkProps = {
  size?: number;
  className?: string;
  "aria-hidden"?: boolean;
};

/** Four stacked bars: system, examples, user, reply. */
export function LogoMark({
  size = 22,
  className = "",
  "aria-hidden": ariaHidden = true,
}: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={ariaHidden}
    >
      <rect x={2} y={1.75} width={20} height={4} rx={2} fill="var(--color-sys)" />
      <rect x={2} y={7.25} width={12} height={4} rx={2} fill="var(--color-ex)" />
      <rect x={2} y={12.75} width={7} height={4} rx={2} fill="var(--color-usr)" />
      <rect x={2} y={18.25} width={16} height={4} rx={2} fill="var(--color-rep)" />
    </svg>
  );
}