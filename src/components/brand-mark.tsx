type BrandMarkProps = {
  className?: string;
  title?: string;
};

export function BrandMark({ className = "", title }: BrandMarkProps) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={`brand-mark ${className}`.trim()}
      role={title ? "img" : undefined}
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="48" height="48" rx="13" fill="currentColor" />
      <path d="M11.5 13.5h12M11.5 24h9M11.5 34.5h12M11.5 13.5v21" stroke="#F4F7F6" strokeLinecap="round" strokeWidth="3.5" />
      <path d="m25 14 9 10-9 10" fill="none" stroke="#00D2C8" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
      <path d="m32 14 9 10-9 10" fill="none" stroke="#FF5722" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
    </svg>
  );
}
