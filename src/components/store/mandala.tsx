/** Rangoli mandala line drawing, viewBox -100 -100 200 200. */
export function Mandala() {
  const petals = Array.from({ length: 24 }, (_, i) => i * 15);
  const lotus = Array.from({ length: 12 }, (_, i) => i * 30);
  const dots = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <g fill="none" stroke="currentColor" strokeWidth={0.32}>
      <circle r={98} />
      <circle r={94} strokeDasharray="0.6 2.2" />
      <circle r={86} />
      <circle r={58} />
      <circle r={40} />
      <circle r={22} />
      <circle r={12} strokeDasharray="1 1.4" />
      {petals.map((a) => (
        <ellipse key={a} cx={0} cy={-72} rx={5.5} ry={14} transform={`rotate(${a})`} />
      ))}
      {lotus.map((a) => (
        <path key={a} d="M0 -40 C 10 -46, 12 -54, 0 -58 C -12 -54, -10 -46, 0 -40 Z" transform={`rotate(${a})`} />
      ))}
      {lotus.map((a) => (
        <path key={`s${a}`} d="M0 -22 L 6 -31 L0 -40 L -6 -31 Z" transform={`rotate(${a + 15})`} />
      ))}
      {dots.map((a) => (
        <circle key={a} cx={0} cy={-90} r={0.7} transform={`rotate(${a})`} fill="currentColor" stroke="none" />
      ))}
    </g>
  );
}
