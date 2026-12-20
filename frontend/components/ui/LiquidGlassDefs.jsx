/**
 * Zero-size global SVG filter for subtle optical Liquid Glass edge refraction
 * in Chromium browsers (progressive enhancement via @supports).
 * Must stay rendered (not display: none) so CSS url(#liquid-glass-refract) resolves.
 */
export default function LiquidGlassDefs() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter
          id="liquid-glass-refract"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="1.5" result="smoothNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothNoise"
            scale="5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
