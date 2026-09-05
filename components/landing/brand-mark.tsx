import { cn } from "@/lib/utils"

type BrandMarkProps = {
  className?: string
  markClassName?: string
  showWordmark?: boolean
  wordmarkClassName?: string
}

function BrandMark({
  className,
  markClassName,
  showWordmark = true,
  wordmarkClassName,
}: BrandMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        aria-hidden="true"
        className={cn(
          "size-9 shrink-0 text-[#7c3aed] drop-shadow-[0_8px_18px_rgba(124,58,237,0.2)]",
          markClassName,
        )}
        focusable="false"
        viewBox="0 0 40 40"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect fill="currentColor" height="40" rx="13" width="40" />
        <path
          d="M20 7.5c-5.34 0-9 4.04-9 9.56v10.05c0 .92 1.1 1.39 1.76.75l2.42-2.34 2.39 2.3a1.43 1.43 0 0 0 1.98 0l2.39-2.3 2.42 2.34c.66.64 1.76.17 1.76-.75V17.06c0-5.52-3.66-9.56-9.12-9.56Z"
          fill="white"
        />
        <circle cx="16.45" cy="17.45" fill="currentColor" r="1.35" />
        <circle cx="23.55" cy="17.45" fill="currentColor" r="1.35" />
        <path
          d="M16.75 22.75v-1.5m3.25 3v-4.5m3.25 3v-1.5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.7"
        />
      </svg>

      {showWordmark ? (
        <span
          className={cn(
            "text-[1.125rem] font-bold tracking-[-0.035em] text-[#18131f]",
            wordmarkClassName,
          )}
        >
          Speak<span className="text-[#7c3aed]">Easy</span>
        </span>
      ) : null}
    </span>
  )
}

export { BrandMark }
export type { BrandMarkProps }
