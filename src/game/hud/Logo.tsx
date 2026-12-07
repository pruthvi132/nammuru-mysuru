/**
 * The palace mark: the site icon without its tile. Two copies are stacked: a dim one, and a lit one revealed from
 * the ground up by `fill` (0..1), so while the city loads the palace lights up storey by storey. `pulse` loops the
 * light for the boot screen, before there's any progress to show.
 */
function Palace({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="10 4 44 53" aria-hidden="true">
      <rect x="31" y="6" width="2" height="7" />
      <path d="M32 12 C41 14 46 21 46 29 H18 C18 21 23 14 32 12 Z" />
      <rect x="20" y="30" width="24" height="4" />
      <rect x="13" y="36" width="38" height="19" />
      <path className="mark-door" d="M18 55 V45 A4 4 0 0 1 26 45 V55 Z M28 55 V44 A4 4 0 0 1 36 44 V55 Z M38 55 V45 A4 4 0 0 1 46 45 V55 Z" />
    </svg>
  )
}

export function PalaceMark({ fill = 1, pulse = false }: { fill?: number; pulse?: boolean }) {
  const hidden = Math.round((1 - Math.min(1, Math.max(0, fill))) * 100)
  return (
    <span className={`mark${pulse ? ' mark--pulse' : ''}`}>
      <Palace className="mark-dim" />
      <span className="mark-lit" style={pulse ? undefined : { clipPath: `inset(${hidden}% 0 0 0)` }}>
        <Palace className="mark-lit-svg" />
      </span>
    </span>
  )
}

/** The loading row: the mark on its own ink tile, then the bar. */
export function LoaderLogo({ fill, pulse }: { fill?: number; pulse?: boolean }) {
  return (
    <span className="loader-logo slant" aria-label="Namma Mysuru">
      <span className="unslant">
        <PalaceMark fill={fill} pulse={pulse} />
      </span>
    </span>
  )
}
