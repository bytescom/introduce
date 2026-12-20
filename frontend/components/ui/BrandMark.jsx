/** The logo as a single-color shape, so it reads on both light and dark surfaces. */
export default function BrandMark({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M2.5 0h19A2.5 2.5 0 0 1 24 2.5v19a2.5 2.5 0 0 1-2.5 2.5h-19A2.5 2.5 0 0 1 0 21.5v-19A2.5 2.5 0 0 1 2.5 0Zm.5 8.1v13.8h13.3L3 8.1Z"
      />
    </svg>
  );
}
