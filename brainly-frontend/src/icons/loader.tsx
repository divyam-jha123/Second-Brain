type SpinnerProps = {
  size?: number;
  className?: string;
};

/** A plain ring spinner. Under reduced motion it fades in place instead of turning. */
export const Spinner = ({ size = 36, className = "" }: SpinnerProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    role="img"
    aria-label="Loading"
    className={`block animate-spin text-accent motion-reduce:animate-pulse ${className}`}
  >
    <circle cx="12" cy="12" r="10" opacity="0.2" />
    <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
  </svg>
);

/** Full-page loading state. */
export const Loader = () => (
  <div className="flex min-h-screen items-center justify-center bg-bg">
    <Spinner />
  </div>
);
