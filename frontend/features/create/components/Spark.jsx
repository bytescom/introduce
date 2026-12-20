/**
 * The provider mark shared by every model row. `Spark` is a twelve-ray burst;
 * `Zap` marks "Auto". Both take the color of their text.
 */
export function Spark({ size = 18, className }) {
  // Twelve rays at 30 degrees, alternately long and short, from a small hollow centre.
  const rays = Array.from({ length: 12 }, (_, index) => {
    const angle = ((index * 30 - 90) * Math.PI) / 180;
    const reach = index % 2 ? 7.6 : 9.2;
    return {
      x1: 12 + Math.cos(angle) * 3.4,
      y1: 12 + Math.sin(angle) * 3.4,
      x2: 12 + Math.cos(angle) * reach,
      y2: 12 + Math.sin(angle) * reach,
    };
  });

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      {rays.map((ray, index) => (
        <line key={index} {...ray} />
      ))}
    </svg>
  );
}
