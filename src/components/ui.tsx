import {
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  CalendarClock,
  Check,
  ChevronRight,
  Clock,
  FilePen,
  Info,
  Paperclip,
  type LucideIcon,
} from "lucide-react"
import type {
  AcademicTask,
  ChangeFeedItem,
  ChangeTone,
  DiffField,
} from "../data/mockData"

export function plural(n: number, forms: [string, string, string]) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return forms[0]
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1]
  return forms[2]
}

export const countLabel = (n: number) => (n > 99 ? "99+" : String(n))

export const cx = (...c: (string | false | null | undefined)[]) =>
  c.filter(Boolean).join(" ")

/** Staggered entrance delay for list items: 80 ms + 60 ms per item. */
export const stagger = (i: number): CSSProperties => ({
  animationDelay: `${0.08 + i * 0.06}s`,
})

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ backgroundColor: color, width: size, height: size }}
    />
  )
}

/** Decorative blurred blobs behind the glass. */
export function Blobs({
  variant = "home",
  className = "bg-blobs",
}: {
  variant?: "home" | "changes" | "task"
  className?: string
}) {
  const layouts: Record<string, CSSProperties[]> = {
    home: [
      { width: 520, height: 520, left: -120, top: -140 },
      { width: 460, height: 460, right: -100, top: 120 },
      { width: 420, height: 420, left: "38%", bottom: -160 },
    ],
    changes: [
      { width: 520, height: 520, right: -140, top: -160 },
      { width: 440, height: 440, left: -120, top: "40%" },
      { width: 380, height: 380, right: "10%", bottom: -120 },
    ],
    task: [
      { width: 320, height: 320, left: -100, top: -80 },
      { width: 280, height: 280, right: -90, top: 300 },
      { width: 260, height: 260, left: 40, bottom: -60 },
    ],
  }
  const colors = ["var(--blob-mint)", "var(--blob-sky)", "var(--blob-sun)"]
  return (
    <div className={className} aria-hidden>
      {layouts[variant].map((style, i) => (
        <div
          key={i}
          className={cx("blob", i === 1 && "b2", i === 2 && "b3")}
          style={{ ...style, background: colors[i] }}
        />
      ))}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "press relative h-[28px] w-[48px] shrink-0 rounded-full",
        checked ? "bg-primary" : "bg-[var(--seg-track)]",
      )}
    >
      <span
        className={cx(
          "absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(16,24,40,0.2)] transition-transform duration-500 ease-uf",
          checked && "translate-x-[20px]",
        )}
      />
    </button>
  )
}

/**
 * Segmented control with a sliding thumb.
 * `kind="tabs"` renders a tablist (arrow keys move between tabs); otherwise a group of aria-pressed buttons.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  kind = "pressed",
  size = "md",
  className = "",
  idPrefix,
}: {
  options: { value: T; label: ReactNode; title?: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  kind?: "pressed" | "tabs"
  size?: "md" | "sm"
  className?: string
  idPrefix?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const n = options.length

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (kind !== "tabs") return
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + n) % n
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      role={kind === "tabs" ? "tablist" : "group"}
      aria-label={label}
      className={cx("seg shrink-0", className)}
    >
      <span
        aria-hidden
        className="seg-thumb"
        style={{
          width: `calc((100% - 8px) / ${n})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((o, i) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            title={o.title}
            aria-label={o.title}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            {...(kind === "tabs"
              ? {
                  role: "tab",
                  "aria-selected": active,
                  tabIndex: active ? 0 : -1,
                  id: idPrefix ? `${idPrefix}-tab-${o.value}` : undefined,
                  "aria-controls": idPrefix
                    ? `${idPrefix}-panel-${o.value}`
                    : undefined,
                }
              : { "aria-pressed": active })}
            className={cx(
              "flex items-center justify-center gap-1.5",
              size === "sm" ? "h-8 text-[13px]" : "h-[38px] text-[14px]",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function CheckCircle({
  done,
  onClick,
  size = 24,
}: {
  done: boolean
  onClick: () => void
  size?: number
}) {
  return (
    <button
      type="button"
      aria-label={done ? "Вернуть в работу" : "Отметить выполненным"}
      aria-pressed={done}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      style={{ width: size, height: size }}
      className={cx(
        "press grid shrink-0 place-items-center rounded-full border-2",
        done
          ? "border-primary bg-primary text-on-primary"
          : "border-faint/60 hover:border-primary",
      )}
    >
      {done && <Check className="size-3.5" strokeWidth={3} />}
    </button>
  )
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
}: {
  title: ReactNode
  subtitle?: ReactNode
  eyebrow?: ReactNode
  action?: ReactNode
}) {
  return (
    <header className="in flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-[1_1_240px]">
        {eyebrow && <p className="mb-1.5 text-[14px] text-muted">{eyebrow}</p>}
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[34px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[14px] text-muted" aria-live="polite">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </header>
  )
}

export function SectionHeader({
  title,
  meta,
  action,
  as: Tag = "h2",
}: {
  title: string
  meta?: ReactNode
  action?: ReactNode
  as?: "h2" | "h3"
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Tag className="text-[20px] font-bold tracking-[-0.01em]">{title}</Tag>
      {meta && <span className="text-[13px] text-muted">{meta}</span>}
      {action && <div className="ml-auto">{action}</div>}
    </div>
  )
}

export function TextButton({
  children,
  onClick,
  tone = "primary",
}: {
  children: ReactNode
  onClick: () => void
  tone?: "muted" | "primary"
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "press inline-flex min-h-8 items-center gap-0.5 rounded-full text-[14px] font-semibold",
        tone === "primary"
          ? "text-primary hover:opacity-80"
          : "text-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  )
}

export function MoreLink({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <TextButton onClick={onClick}>
      {children}
      <ChevronRight className="size-4" aria-hidden />
    </TextButton>
  )
}

export function CountBadge({
  n,
  className = "",
}: {
  n: number
  className?: string
}) {
  return (
    <span
      className={cx(
        "fade inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-primary px-1.5 text-[12px] font-bold text-on-primary tabular-nums",
        className,
      )}
    >
      {countLabel(n)}
    </span>
  )
}

export function ChangeTag({
  tone,
  children,
}: {
  tone: ChangeTone
  children: ReactNode
}) {
  return (
    <span
      className={cx(
        `tone-${tone}`,
        "inline-flex rounded-[8px] px-2 py-0.5 text-[12px] font-bold sm:text-[13px]",
      )}
    >
      {children}
    </span>
  )
}

export function changeIcon(
  c: Pick<ChangeFeedItem, "tone" | "category">,
): LucideIcon {
  if (c.tone === "red") return Clock
  if (c.category === "deadline_shift") return CalendarClock
  if (c.tone === "amber" || c.category === "criteria_update") return FilePen
  if (c.category === "new_attachment") return Paperclip
  return Info
}

export function ToneIcon({
  change,
  size = 44,
}: {
  change: Pick<ChangeFeedItem, "tone" | "category">
  size?: number
}) {
  const Icon = changeIcon(change)
  return (
    <span
      aria-hidden
      className={cx(
        `tone-${change.tone}`,
        "grid shrink-0 place-items-center rounded-[14px]",
      )}
      style={{ width: size, height: size }}
    >
      <Icon className="size-[22px]" strokeWidth={2} />
    </span>
  )
}

/** Desktop: label · was · now in three columns. ≤600px: stacked. */
export function DiffTable({ diffs }: { diffs: DiffField[] }) {
  return (
    <div className="flex flex-col gap-px overflow-hidden rounded-2xl bg-fill">
      {diffs.map((d) => (
        <div
          key={d.fieldLabel}
          className="grid grid-cols-1 gap-0.5 bg-[var(--glass-soft-bg)] px-3.5 py-2.5 text-[14px] sm:grid-cols-[minmax(120px,1fr)_minmax(0,1.2fr)_minmax(0,1.4fr)] sm:gap-3"
        >
          <span className="text-muted">{d.fieldLabel}</span>
          <del className="wrap-any text-muted">
            <span className="sr-only">было: </span>
            {d.previousValue}
          </del>
          <ins
            className={cx(
              "wrap-any font-semibold no-underline",
              d.impact === "danger" && "text-danger",
            )}
          >
            <span className="sr-only">стало: </span>
            {d.currentValue}
          </ins>
        </div>
      ))}
    </div>
  )
}

export function deadlineTone(task: AcademicTask) {
  if (task.status === "completed") return "text-faint"
  if (task.urgency === "today" || task.urgency === "overdue")
    return "text-danger"
  return "text-ink"
}

export function PriorityMark({ task }: { task: AcademicTask }) {
  if (task.status === "completed" || task.priority === "low") return null
  const label =
    task.priority === "high" ? "Высокий приоритет" : "Средний приоритет"
  return (
    <span
      title={label}
      className={cx(
        "inline-block size-2 rounded-full",
        task.priority === "high" ? "bg-dot-alert" : "bg-warning",
      )}
    >
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function TaskRow({
  task,
  onOpen,
  onToggle,
  style,
}: {
  task: AcademicTask
  onOpen: () => void
  onToggle: () => void
  style?: CSSProperties
}) {
  const done = task.status === "completed"
  return (
    <div className="fade flex items-start gap-3.5 px-5 py-4" style={style}>
      <div className="pt-0.5">
        <CheckCircle done={done} onClick={onToggle} />
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="press min-w-0 flex-1 text-left"
      >
        <span className="flex items-start gap-3">
          <span className="min-w-0 flex-1">
            <span
              className={cx(
                "block text-[16px] leading-[1.35]",
                done ? "text-faint line-through" : "font-semibold text-ink",
              )}
            >
              {task.title}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
              <Dot color={task.subjectColor} size={7} />
              <span>{task.subjectShort}</span>
              <span aria-hidden>·</span>
              <span>{task.source}</span>
              {task.hasUnreadChanges && (
                <span className="tone-green rounded-[8px] px-2 py-px text-[12px] font-bold">
                  Изменено
                </span>
              )}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span
              className={cx(
                "inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums",
                deadlineTone(task),
              )}
            >
              <PriorityMark task={task} />
              {task.daysLeftText}
            </span>
            <span className="mt-0.5 hidden text-[13px] text-muted tabular-nums sm:block">
              {task.deadline}
            </span>
          </span>
        </span>
      </button>
    </div>
  )
}

/** Tone ranking used to sort changes: deadline moved earlier → other deadline/condition changes → files & rules. */
export const toneRank: Record<ChangeTone, number> = {
  red: 0,
  amber: 1,
  green: 1,
  gray: 2,
}

export function sortByUrgency(list: ChangeFeedItem[]) {
  return list
    .map((c, i) => ({ c, i }))
    .sort(
      (a, b) =>
        toneRank[a.c.tone] - toneRank[b.c.tone] ||
        Number(b.c.isUnread) - Number(a.c.isUnread) ||
        a.i - b.i,
    )
    .map((x) => x.c)
}

/** Converts "lms.hse.ru/…" style labels into an external URL when they look like one. */
export function sourceHref(label?: string) {
  if (!label || !/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(label)) return undefined
  return `https://${label}`
}
