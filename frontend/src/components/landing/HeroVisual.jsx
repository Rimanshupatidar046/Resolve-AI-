export function HeroVisual() {
  return (
    <div className="relative w-full h-[340px] sm:h-[400px] lg:h-[430px] select-none overflow-hidden">
      {/* Subtle architectural perspective lines & corner building silhouette matching reference */}
      <svg
        viewBox="0 0 540 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-contain"
        aria-hidden="true"
      >
        {/* Architectural grid lines */}
        <line x1="150" y1="0" x2="150" y2="420" stroke="#E5E7EB" strokeWidth="1" />
        <line x1="340" y1="0" x2="340" y2="420" stroke="#EEF0F4" strokeWidth="1" />
        <line x1="0" y1="78" x2="540" y2="78" stroke="#E5E7EB" strokeWidth="1" />
        <line x1="0" y1="240" x2="540" y2="240" stroke="#EEF0F4" strokeWidth="1" />

        {/* Purple-blue square grid marker */}
        <rect x="146" y="74" width="8" height="8" fill="#5252D4" />
        <rect x="337" y="237" width="6" height="6" fill="#A4A4F4" />

        {/* Minimalist monochrome architectural facade */}
        {/* Left light concrete plane */}
        <polygon points="82,420 264,132 264,420" fill="#EAECEF" />
        <polygon points="82,420 264,132 264,158 106,420" fill="#DDE0E7" />

        {/* Facade structural window bays (left face) */}
        <polygon points="118,420 264,188 264,242 152,420" fill="#232631" />
        <polygon points="168,420 264,268 264,318 200,420" fill="#2D313F" />
        <polygon points="218,420 264,344 264,390 245,420" fill="#373C4D" />

        {/* Architectural vertical mullion ribs on left face */}
        <line x1="205" y1="226" x2="205" y2="420" stroke="#C9CDD8" strokeWidth="3" />
        <line x1="234" y1="180" x2="234" y2="420" stroke="#D5D8E2" strokeWidth="3" />
        <line x1="176" y1="272" x2="176" y2="420" stroke="#C9CDD8" strokeWidth="3" />

        {/* Right shadowed architectural plane */}
        <polygon points="264,132 540,214 540,420 264,420" fill="#D2D6E0" />
        <polygon points="264,132 540,214 540,234 264,156" fill="#B8BDCB" />

        {/* Right glass band */}
        <polygon points="264,196 540,276 540,322 264,244" fill="#181B24" />
        <polygon points="264,274 540,354 540,398 264,320" fill="#222633" />

        {/* Crisp mullions on right plane */}
        <line x1="312" y1="146" x2="312" y2="420" stroke="#B8BDCB" strokeWidth="2.5" />
        <line x1="364" y1="162" x2="364" y2="420" stroke="#B8BDCB" strokeWidth="2.5" />
        <line x1="416" y1="177" x2="416" y2="420" stroke="#B8BDCB" strokeWidth="2.5" />
        <line x1="468" y1="192" x2="468" y2="420" stroke="#B8BDCB" strokeWidth="2.5" />

        {/* Ridge highlight */}
        <line x1="264" y1="132" x2="264" y2="420" stroke="#11131B" strokeWidth="2" />
      </svg>
    </div>
  );
}
