export function LogoMark({ dark = false, size = 24 }) {
  const primary = dark ? '#8B8CF8' : '#5252D4';
  const secondary = dark ? '#C4C5FC' : '#9697F2';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="3.5"
        y="9.5"
        width="12"
        height="12"
        rx="3.2"
        transform="rotate(-12 3.5 9.5)"
        fill={primary}
      />
      <rect
        x="12"
        y="5.5"
        width="12"
        height="12"
        rx="3.2"
        transform="rotate(14 12 5.5)"
        fill={secondary}
        fillOpacity="0.88"
      />
      <circle cx="14" cy="14" r="2.2" fill={dark ? '#11131B' : '#FFFFFF'} />
    </svg>
  );
}
