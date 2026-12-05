import type { Concept } from "./foundations/model";

export type Artwork = Concept | "practice" | "flash" | "homework" | "achievement" | "ranking" | "empty" | "success" | "install";

/** Original vector studies. Decorative by default; the adjacent copy names the task. */
export function MathArtwork({ artwork, className }: { artwork: Artwork; className?: string }) {
  const rails = [42, 78, 114, 150];
  const railArt = (
    <g transform="translate(110 30) rotate(-12 136 94)">
      <rect x="0" y="0" width="268" height="182" rx="28" fill="var(--v4-art-frame)" />
      {rails.map((y, index) => (
        <g key={y}>
          <path d={`M24 ${y}h221`} stroke="var(--v4-art-line)" strokeWidth="2" />
          <rect x={42 + index * 38} y={y - 14} width="48" height="28" rx="14" fill={index === 2 ? "var(--v4-art-gold)" : "var(--v4-art-mint)"} />
          <rect x={94 + index * 38} y={y - 14} width="21" height="28" rx="10" fill="var(--v4-art-lilac)" />
        </g>
      ))}
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 480 250" fill="none" aria-hidden="true">
      {artwork === "studio" && <>
        <circle cx="260" cy="125" r="113" fill="var(--v4-art-lilac)" />
        <path d="M36 187C135 60 301 15 441 89S226 310 48 199" stroke="var(--v4-art-line)" strokeDasharray="4 7" opacity=".68" />
        {railArt}
        <path d="M403 30v22m-11-11h22M52 159v16m-8-8h16" stroke="var(--v4-art-line)" strokeWidth="3" strokeLinecap="round" />
      </>}
      {artwork === "editorial" && <>
        <circle cx="264" cy="124" r="107" fill="var(--v4-art-lilac)" />
        <path d="M85 205h305M149 38v172m67-172v172m67-172v172m67-172v172" stroke="var(--v4-art-line)" opacity=".56" />
        <path d="M111 181C126 49 207 29 239 114s74 109 127-40" stroke="var(--v4-art-frame)" strokeWidth="13" strokeLinecap="round" />
        <circle cx="239" cy="114" r="20" fill="var(--v4-art-gold)" />
      </>}
      {artwork === "journey" && <>
        <path d="M65 174C135 53 157 190 225 111S355 45 418 89" stroke="var(--v4-art-line)" strokeWidth="3" strokeDasharray="7 9" />
        <circle cx="66" cy="173" r="28" fill="var(--v4-art-mint)" />
        <circle cx="225" cy="111" r="40" fill="var(--v4-art-frame)" />
        <circle cx="413" cy="88" r="30" fill="var(--v4-art-gold)" />
        <path d="m55 173 8 8 15-15m339-84v13m-6-7h12M210 111h30m-15-15v30" stroke="var(--v4-art-line)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="225" cy="111" r="32" stroke="var(--v4-art-lilac)" strokeWidth="2" />
        <path d="M215 111h20m-10-10v20" stroke="var(--v4-art-lilac)" strokeWidth="4" strokeLinecap="round" />
      </>}
      {artwork === "mathematics" && <>
        <path d="M51 44h378M51 85h378M51 126h378M51 167h378M51 208h378M80 26v200m53-200v200m53-200v200m53-200v200m53-200v200m53-200v200m53-200v200" stroke="var(--v4-art-line)" opacity=".35" />
        <path d="m105 169 119-115 138 112z" fill="var(--v4-art-lilac)" stroke="var(--v4-art-line)" strokeWidth="2" />
        <circle cx="105" cy="169" r="17" fill="var(--v4-art-mint)" /><circle cx="224" cy="54" r="17" fill="var(--v4-art-gold)" /><circle cx="362" cy="166" r="17" fill="var(--v4-art-frame)" />
        <path d="M224 71v133M119 156l208-64" stroke="var(--v4-art-line)" strokeDasharray="4 7" />
      </>}
      {artwork === "practice" && <>{railArt}</>}
      {artwork === "flash" && <>
        <path d="M139 41h228l-38 164H101z" fill="var(--v4-art-frame)" />
        <path d="m256 55-46 64h37l-17 71 57-88h-42z" fill="var(--v4-art-gold)" />
        <path d="M64 104h70m-84 40h56m264-67h61" stroke="var(--v4-art-line)" strokeWidth="3" strokeLinecap="round" />
      </>}
      {artwork === "homework" && <>
        <rect x="146" y="21" width="179" height="207" rx="14" fill="var(--v4-art-lilac)" stroke="var(--v4-art-line)" strokeWidth="2" />
        <path d="M179 65h114m-114 39h114m-114 39h114m-114 39h70" stroke="var(--v4-art-line)" strokeWidth="3" opacity=".55" />
        <path d="m255 177 91-109 24 20-91 110-35 15z" fill="var(--v4-art-gold)" stroke="var(--v4-art-line)" strokeWidth="2" />
      </>}
      {(artwork === "achievement" || artwork === "success") && <>
        <path d="m186 136-14 99 66-39 57 39-9-102" fill="var(--v4-art-lilac)" />
        <circle cx="237" cy="98" r="76" fill={artwork === "success" ? "var(--v4-art-mint)" : "var(--v4-art-gold)"} />
        <circle cx="237" cy="98" r="62" stroke="var(--v4-art-line)" strokeDasharray="2 6" />
        <path d="m208 97 20 20 39-42" stroke="var(--v4-art-line)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {artwork === "ranking" && <>
        <path d="M97 216v-66h100v66zm100 0V79h95v137zm95 0V119h97v97z" fill="var(--v4-art-lilac)" />
        <circle cx="244" cy="62" r="24" fill="var(--v4-art-gold)" />
        <path d="M101 216h292M197 217V79h95v138" stroke="var(--v4-art-line)" strokeWidth="2" />
      </>}
      {artwork === "empty" && <>
        <ellipse cx="238" cy="148" rx="143" ry="42" stroke="var(--v4-art-line)" strokeDasharray="5 8" />
        <circle cx="238" cy="129" r="66" fill="var(--v4-art-lilac)" />
        <path d="M213 129h50m-25-25v50" stroke="var(--v4-art-line)" strokeWidth="5" strokeLinecap="round" />
      </>}
      {artwork === "install" && <>
        <circle cx="239" cy="126" r="104" fill="var(--v4-art-lilac)" />
        <rect x="177" y="20" width="127" height="209" rx="22" fill="var(--v4-art-frame)" />
        <rect x="191" y="43" width="99" height="155" rx="12" fill="var(--v4-art-mint)" />
        <path d="M240 78v71m-23-23 23 23 23-23" stroke="var(--v4-art-line)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </>}
    </svg>
  );
}
