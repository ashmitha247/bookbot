import type { Decision, DefectType } from '../types';

interface Props {
  seed?: number;
  decision?: Decision;
  defect?: DefectType;
  showBoxes?: boolean;
  size?: number;
  className?: string;
}

export function PcbVisual({
  seed = 1,
  decision = 'PASS',
  defect = 'None',
  showBoxes = true,
  size = 160,
  className = '',
}: Props) {
  const hue = 140 + (seed % 20);
  const box =
    defect !== 'None' && showBoxes
      ? {
          x: 30 + (seed % 40),
          y: 35 + ((seed * 3) % 30),
          w: 36 + (seed % 20),
          h: 22 + (seed % 12),
        }
      : null;

  const stroke =
    decision === 'REJECT'
      ? '#c0392b'
      : decision === 'REVIEW' || decision === 'REINSPECT'
        ? '#c47a12'
        : '#1f8a4c';

  return (
    <svg
      className={className}
      width={size}
      height={size * 0.72}
      viewBox="0 0 160 115"
      role="img"
      aria-label={`PCB visualization — ${defect}`}
    >
      <rect x="4" y="4" width="152" height="107" rx="2" fill={`hsl(${hue}, 28%, 28%)`} />
      <rect x="10" y="10" width="140" height="95" fill={`hsl(${hue}, 32%, 34%)`} />
      {/* traces */}
      {Array.from({ length: 8 }).map((_, i) => (
        <path
          key={`h${i}`}
          d={`M ${18 + i * 16} 18 V ${90 - (i % 3) * 8}`}
          stroke={`hsl(${hue + 40}, 40%, 55%)`}
          strokeWidth="1.4"
          fill="none"
        />
      ))}
      {Array.from({ length: 5 }).map((_, i) => (
        <path
          key={`v${i}`}
          d={`M 18 ${28 + i * 14} H ${140 - (i % 2) * 20}`}
          stroke={`hsl(${hue + 20}, 45%, 60%)`}
          strokeWidth="1.2"
          fill="none"
        />
      ))}
      {/* pads */}
      {Array.from({ length: 18 }).map((_, i) => (
        <circle
          key={`p${i}`}
          cx={20 + (i % 9) * 15}
          cy={20 + Math.floor(i / 9) * 70}
          r="2.2"
          fill="#c9b27a"
        />
      ))}
      {/* IC */}
      <rect x="55" y="40" width="50" height="28" rx="1" fill="#111820" />
      <text
        x="80"
        y="57"
        textAnchor="middle"
        fill="#8fa3b8"
        fontSize="7"
        fontFamily="IBM Plex Mono, monospace"
      >
        MCU
      </text>
      {box && (
        <g>
          <rect
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          <rect
            x={box.x}
            y={box.y - 10}
            width={Math.max(44, box.w)}
            height="9"
            fill={stroke}
          />
          <text
            x={box.x + 2}
            y={box.y - 3}
            fill="#fff"
            fontSize="6"
            fontFamily="IBM Plex Mono, monospace"
          >
            {defect.slice(0, 12)}
          </text>
        </g>
      )}
    </svg>
  );
}
