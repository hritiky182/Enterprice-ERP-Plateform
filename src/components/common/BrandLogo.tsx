import { cn } from '@/lib/utils'

export function BrandLogo({
  compact = false,
  dark = true,
  className,
}: {
  compact?: boolean
  dark?: boolean
  className?: string
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="7" fill="#0f4c81" />
        <path
          d="M8.5 22.5V9.5L16 17.5L23.5 9.5V22.5"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="22" r="2" fill="#2dd4bf" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              'text-[15px] font-bold tracking-tight',
              dark ? 'text-white' : 'text-slate-900'
            )}
          >
            Nexora <span className="font-medium opacity-85">Enterprise</span>
          </div>
          <div
            className={cn(
              'text-[10px] tracking-wide uppercase',
              dark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            One platform. Connected operations.
          </div>
        </div>
      )}
    </div>
  )
}
