// A buuz: a round dumpling with its pleats gathered into a knot on top.
// Same drawing as public/favicon.svg.
export default function Logo({ size = 40 }) {
  const tile = 'var(--logo-tile)';
  const mint = 'var(--logo-mint)';
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill={tile} />
      <g transform="translate(0 -1)">
        <path d="M4.5 21.2C4.5 14.6 9.6 9.6 16 9.6S27.5 14.6 27.5 21.2c0 2.9-5.1 4.4-11.5 4.4S4.5 24.1 4.5 21.2Z" fill={mint} />
        <g fill="none" stroke={tile} strokeWidth="1.6" strokeLinecap="round">
          <path d="M14.6 10.6c-2.8.9-5 3.2-6.2 6.4" />
          <path d="M15.4 11.2c-1.3 1.7-2.1 4-2.4 6.6" />
          <path d="M16.6 11.2c1.3 1.7 2.1 4 2.4 6.6" />
          <path d="M17.4 10.6c2.8.9 5 3.2 6.2 6.4" />
        </g>
        <circle cx="16" cy="9.4" r="2.2" fill={mint} stroke={tile} strokeWidth="1.2" />
      </g>
    </svg>
  );
}
