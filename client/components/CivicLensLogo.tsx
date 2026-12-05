export function CivicLensLogo({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#0B4F6C" />
      <path
        d="M20 7.5C13.925 7.5 9 12.425 9 18.5C9 25.8 20 33 20 33C20 33 31 25.8 31 18.5C31 12.425 26.075 7.5 20 7.5Z"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18.2" r="4.6" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="20" cy="18.2" r="1.5" fill="#FFFFFF" />
    </svg>
  );
}
