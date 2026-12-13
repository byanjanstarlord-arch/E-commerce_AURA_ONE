import { useId } from "react";

export function LampFallback({ small = false }: { small?: boolean }) {
  const id = "aura" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return <div className={`lamp-fallback ${small ? "lamp-small" : ""}`} role="img" aria-label="AURA ONE sculptural lamp concept, with a floating circular shade and slender stem">
    <svg viewBox="0 0 300 400" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id={`${id}metal`} x1="0" x2="1" y1=".15" y2=".65"><stop offset="0" style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 42%,#151411)" }}/><stop offset=".33" style={{ stopColor: "var(--lamp-color)" }}/><stop offset=".51" style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 65%,#f5eddb)" }}/><stop offset=".7" style={{ stopColor: "var(--lamp-color)" }}/><stop offset="1" style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 45%,#151411)" }}/></linearGradient>
        <linearGradient id={`${id}stem`}><stop style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 35%,#151411)" }}/><stop offset=".48" style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 72%,#eee8d7)" }}/><stop offset=".67" style={{ stopColor: "var(--lamp-color)" }}/><stop offset="1" style={{ stopColor: "color-mix(in srgb,var(--lamp-color) 45%,#151411)" }}/></linearGradient>
        <radialGradient id={`${id}pool`}><stop stopColor="#dfbc7b" stopOpacity=".18"/><stop offset="1" stopColor="#dfbc7b" stopOpacity="0"/></radialGradient>
        <radialGradient id={`${id}shadow`}><stop stopColor="#12120f" stopOpacity=".3"/><stop offset="1" stopColor="#12120f" stopOpacity="0"/></radialGradient>
      </defs>
      <ellipse className="fallback-pool" cx="150" cy="347" rx="134" ry="35" fill={`url(#${id}pool)`}/>
      <ellipse cx="150" cy="350" rx="83" ry="15" fill={`url(#${id}shadow)`}/>
      <path d="M150 325 C154 322 163 326 174 332" fill="none" stroke="#39372e" strokeWidth="1.3"/>
      <path d="M87 334 C87 320 116 315 150 315 C184 315 213 320 213 334 C216 345 186 352 150 352 C114 352 84 345 87 334Z" fill={`url(#${id}metal)`}/>
      <path d="M88 338 Q150 358 212 338" fill="none" stroke="#151411" strokeOpacity=".4"/>
      <path d="M147 90 L153 90 L155 326 Q150 329 145 326Z" fill={`url(#${id}stem)`}/>
      <ellipse cx="150" cy="326" rx="6" ry="2" fill={`url(#${id}metal)`}/>
      <ellipse className="fallback-light" cx="150" cy="88" rx="108" ry="9" fill="#f9dfac"/>
      <path d="M36 80 C61 52 109 40 150 40 C191 40 239 52 264 80 Q268 86 260 89 Q150 103 40 89 Q32 86 36 80Z" fill={`url(#${id}metal)`}/>
      <path d="M38 87 Q150 103 262 87" fill="none" stroke="#f3d8aa" strokeOpacity=".4" strokeWidth=".8"/>
    </svg>
  </div>;
}
