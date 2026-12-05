export function StudentNumberRail() {
  return (
    <svg
      viewBox="0 0 360 196"
      fill="none"
      aria-hidden="true"
      className="sv-number-art"
    >
      <path
        d="M36 38h288M36 98h288M36 158h288"
        stroke="currentColor"
        strokeWidth="2"
        opacity=".26"
      />
      <rect
        x="64"
        y="14"
        width="72"
        height="48"
        rx="24"
        fill="var(--sv-art-mint)"
      />
      <rect
        x="164"
        y="74"
        width="82"
        height="48"
        rx="24"
        fill="var(--sv-art-lilac)"
      />
      <rect
        x="237"
        y="134"
        width="78"
        height="48"
        rx="24"
        fill="var(--sv-art-amber)"
      />
      <g
        fontFamily="var(--font-mono), monospace"
        fontWeight="700"
        fontSize="23"
        textAnchor="middle"
        fill="#252045"
      >
        <text x="100" y="46">
          +42
        </text>
        <text x="205" y="106">
          −18
        </text>
        <text x="276" y="166">
          24
        </text>
      </g>
    </svg>
  );
}

export function StudentDeviceArt() {
  return (
    <svg
      viewBox="0 0 300 240"
      fill="none"
      aria-hidden="true"
      className="sv-device-art"
    >
      <path d="M23 178h254M49 194h200" stroke="currentColor" opacity=".18" />
      <circle
        cx="151"
        cy="114"
        r="92"
        fill="var(--sv-art-mint)"
        opacity=".45"
      />
      <rect
        x="77"
        y="24"
        width="142"
        height="188"
        rx="22"
        fill="var(--sv-card)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M134 40h30M134 197h30"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect
        x="100"
        y="63"
        width="96"
        height="108"
        rx="12"
        fill="var(--sv-art-lilac)"
      />
      <path
        d="M115 87h66m-66 30h66m-66 30h66"
        stroke="#43376a"
        strokeWidth="2"
      />
      <rect x="126" y="77" width="27" height="20" rx="10" fill="#57468d" />
      <rect x="149" y="107" width="27" height="20" rx="10" fill="#57468d" />
      <rect x="118" y="137" width="27" height="20" rx="10" fill="#57468d" />
      <circle cx="222" cy="69" r="22" fill="var(--sv-art-amber)" />
      <path
        d="M222 58v20m-7-7 7 7 7-7"
        stroke="#43376a"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StudentRankArt() {
  return (
    <svg
      viewBox="0 0 240 170"
      fill="none"
      aria-hidden="true"
      className="sv-rank-art"
    >
      <circle
        cx="120"
        cy="85"
        r="65"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".5"
      />
      <ellipse
        cx="120"
        cy="85"
        rx="32"
        ry="65"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".45"
      />
      <path
        d="M55 85h130m-119-34h108M66 119h108"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".45"
      />
      <ellipse
        cx="120"
        cy="85"
        rx="113"
        ry="24"
        transform="rotate(-23 120 85)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="189" cy="45" r="7" fill="var(--sv-art-amber)" />
      <circle cx="51" cy="122" r="6" fill="var(--sv-art-mint)" />
    </svg>
  );
}
