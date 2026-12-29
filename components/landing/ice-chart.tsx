const prices = [
  278, 248, 216, 227, 201, 194, 212, 172, 183, 168, 134, 151, 163, 186, 214, 208, 241, 258, 245, 224, 190,
  196, 151, 118, 138, 117, 94, 72, 83, 99, 81, 57, 64, 39,
];

function Candles({ values, active }: { values: number[]; active: number }) {
  const spacing = 16;
  return values.slice(1).map((close, i) => {
    const open = values[i];
    const x = 22 + i * spacing;
    const up = close < open;
    const color = up ? "#1154ff" : "#8b95a8";
    const high = Math.min(close, open);
    const low = Math.max(close, open);
    return (
      <g
        key={i}
        opacity={i < active ? 1 : 0.12}
        style={{ transition: `opacity .35s ${Math.max(0, i - active + 8) * 40}ms` }}
      >
        <path
          d={`M${x} ${high - 6 - ((i * 5) % 14)}V${low + 6 + ((i * 7) % 13)}`}
          stroke={color}
          strokeWidth="1.45"
        />
        <rect
          x={x - spacing * 0.28}
          y={high}
          width={spacing * 0.56}
          height={Math.max(low - high, 2)}
          rx="1"
          fill={color}
        />
      </g>
    );
  });
}

export function IceChart({ stage = 0 }: { stage?: number }) {
  const levels = [
    { y: 233, text: "PRIOR LOW", x: 70 },
    { y: 122, text: "SHIFT", x: 165 },
    { y: 138, text: "ENTRY AREA", x: 374 },
  ];
  return (
    <svg viewBox="0 0 568 320" aria-hidden className="ice-chart">
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${i * 56} 0v320 M0 ${i * 46}h568`} stroke="#1154ff14" />
      ))}
      {stage === 2 && (
        <>
          <rect x="380" y="138" width="188" height="120" fill="#c45c4a14" />
          <rect x="380" y="24" width="188" height="114" fill="#1154ff" opacity=".08" />
          <path d="M380 258H568" stroke="#c45c4a" strokeDasharray="5 5" />
          <text x="404" y="280" fill="#c45c4a" fontSize="15">
            Invalidation
          </text>
        </>
      )}
      <Candles values={prices} active={[18, 23, 33][stage]} />
      {levels.slice(0, stage + 1).map(({ x, y, text }) => (
        <g key={text} className="ice-level">
          <path d={`M${x} ${y}H568`} stroke="#1154ff" strokeDasharray="5 5" />
          <rect x={x - 5} y={y - 26} width={text.length * 10 + 10} height="23" rx="5" fill="#e8efff" />
          <text x={x} y={y - 9} fontSize="15" fontFamily="monospace" fill="#1154ff">
            {text}
          </text>
        </g>
      ))}
      <circle
        cx={[278, 358, 390][stage]}
        cy={[258, 118, 138][stage]}
        r="19"
        fill="none"
        stroke="#1154ff"
        strokeWidth="2"
        className="ice-focus"
      />
    </svg>
  );
}
