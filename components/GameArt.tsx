export function MafiaTieArt({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 340"
      className={className}
      fill="none"
    >
      <path d="M65 38 116 27l38 55-57 38-44-43 12-39Z" fill="#E5160E" />
      <path d="m255 38-51-11-38 55 57 38 44-43-12-39Z" fill="#B80D08" />
      <path d="m116 27 44 40 44-40-19 87h-50l-19-87Z" fill="#F02B20" />
      <path d="m139 112 42 0 30 157-51 48-51-48 30-157Z" fill="#9E100C" />
      <path d="m145 126 30 8-8 49-31-9 9-48Z" fill="#C71A13" />
      <path d="M221 177c-14-17-32-29-52-34-13-4-25 4-27 16l-6 26c-2 10 4 21 15 23l30 6c8 2 15 7 19 14l17 27c5 8 17 10 24 3l8-9c5-6 6-15 2-22l-19-36c-3-5-6-10-11-14Z" fill="#E9B39A" />
      <path d="m176 154 42 27-21 24-39-25c-9-6-12-18-6-27 5-8 16-8 24 1Z" fill="#F2C4AA" />
      <path d="m151 160 27 14-13 17-25-14" fill="#F2C4AA" />
      <path d="m160 67 15 8-10 40h-10l-10-40 15-8Z" fill="#FF4A3D" />
      <path d="M47 83 14 102m259-19 33 19" stroke="#FF4A3D" strokeOpacity=".55" strokeWidth="2" />
      <circle cx="45" cy="82" r="5" fill="#FFB45A" />
      <circle cx="275" cy="82" r="5" fill="#FFB45A" />
    </svg>
  );
}

export function PrisonerCellArt({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 340"
      className={className}
      fill="none"
    >
      <defs>
        <linearGradient id="cell-light" x1="176" y1="12" x2="176" y2="286" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF1CF" stopOpacity=".95" />
          <stop offset="1" stopColor="#C9A24B" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id="cell-shadow" x1="180" y1="210" x2="180" y2="340" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EAD8B0" stopOpacity=".64" />
          <stop offset="1" stopColor="#EAD8B0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M83 12h194v232H83z" fill="url(#cell-light)" opacity=".72" />
      <path d="M0 340 136 220h86L360 340H0Z" fill="url(#cell-shadow)" opacity=".42" />
      <path d="M180 82c-17 0-29 13-29 31v7c0 18 12 31 29 31s29-13 29-31v-7c0-18-12-31-29-31Z" fill="#11100F" />
      <path d="M147 155c-16 8-25 23-28 45l-9 66 25 6 12-46-4 101h76l-5-101 14 46 24-8-17-69c-5-21-15-34-31-41l-19 19-20-18-18 0Z" fill="#11100F" />
      <path d="M100 6v246M142 6v222M184 6v210M226 6v222M268 6v246" stroke="#0A0A09" strokeWidth="12" />
      <path d="M83 10h194M83 244h194" stroke="#0A0A09" strokeWidth="14" />
      <path d="M150 306 180 285l30 21" stroke="#C9A24B" strokeOpacity=".5" strokeWidth="2" />
    </svg>
  );
}
