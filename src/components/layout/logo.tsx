import Link from "next/link";
import { cn } from "@/lib/utils";

export function ApplyFlowLogo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  const inner = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-xs">
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17L10.5 6.5L14.5 13L19.5 6.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="17" r="2.5" fill="#F97316" />
        </svg>
      </span>
      {!compact ? (
        <span className="flex items-baseline gap-1">
          <span className="text-[17px] font-semibold tracking-tight text-zinc-900">
            ApplyFlow
          </span>
        </span>
      ) : null}
    </span>
  );

  return href ? (
    <Link href={href} className="inline-flex items-center focus-visible:outline-none">
      {inner}
    </Link>
  ) : (
    inner
  );
}
