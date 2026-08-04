// A geometric, line-art reduction of a horned helmet — never literal/branded,
// just enough negative space and two swept horns to read as "helm" at a glance.
export default function HelmMark({ size = 28, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 8c-8 0-13 6-13 14v6a5 5 0 0 0 5 5h16a5 5 0 0 0 5-5v-6c0-8-5-14-13-14Z"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <path
        d="M11 20C6 16 3 10 4 4c6 1 11 5 13 10"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M37 20c5-4 8-10 7-16-6 1-11 5-13 10"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="24" y1="14" x2="24" y2="33" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
    </svg>
  );
}
