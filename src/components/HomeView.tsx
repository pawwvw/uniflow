import { useEffect, useRef, useState } from "react"
import { Bell, Search } from "lucide-react"
import {
  AcademicTask,
  ChangeFeedItem,
  NavPage,
  SubjectCourse,
  WEEKLY_WORKLOAD,
} from "../data/mockData"
import {
  ChangeTag,
  Dot,
  MoreLink,
  SectionHeader,
  ToneIcon,
  cx,
  plural,
  sortByUrgency,
  stagger,
} from "./ui"

interface HomeViewProps {
  tasks: AcademicTask[]
  changes: ChangeFeedItem[]
  subjects: SubjectCourse[]
  onSelectTask: (taskId: string) => void
  onNavigate: (page: NavPage, filterSubjectId?: string) => void
  onOpenSearch: () => void
  onMarkAllRead: () => void
}

const WEEKDAY_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"]
const weekdayOf = (iso: string) =>
  WEEKDAY_SHORT[new Date(`${iso}T12:00`).getDay()]
const TODAY = WEEKLY_WORKLOAD.find((d) => d.isToday)?.iso ?? "2025-03-17"

const affectsDeadline = (c: ChangeFeedItem) =>
  c.tone === "red" || c.category === "deadline_shift"

function shiftNote(change?: ChangeFeedItem) {
  if (!change) return null
  const earlier = change.tag.match(/−\s*(\d+)\s*ч/)
  if (earlier) return `срок сдвинули на ${earlier[1]} ч раньше`
  const later = change.tag.match(/\+\s*(\d+)\s*ч/)
  if (later) return `срок продлили на ${later[1]} ч`
  return null
}

export function HomeView({
  tasks,
  changes,
  subjects,
  onSelectTask,
  onNavigate,
  onOpenSearch,
  onMarkAllRead,
}: HomeViewProps) {
  const unread = changes.filter((c) => c.isUnread)
  const deadlineRelated = unread.filter(affectsDeadline).length
  const recent = sortByUrgency(changes).slice(0, 4)

  const active = tasks
    .filter((t) => t.status !== "completed" && t.deadlineIso >= TODAY)
    .sort(
      (a, b) =>
        a.deadlineIso.localeCompare(b.deadlineIso) ||
        a.deadlineTime.localeCompare(b.deadlineTime),
    )
  const hero = active[0]
  const heroChange =
    hero && changes.find((c) => c.taskId === hero.id && affectsDeadline(c))
  const heroUrgent =
    !!hero &&
    (hero.urgency === "today" || hero.urgency === "tomorrow" || !!heroChange)
  const heroLeft = hero
    ? (hero.daysLeftText.split("·")[1] ?? hero.daysLeftText).trim()
    : ""
  const upcoming = active.filter((t) => t.id !== hero?.id).slice(0, 3)

  const totalHours = WEEKLY_WORKLOAD.reduce((s, d) => s + d.hours, 0)
  const weekDeadlines = WEEKLY_WORKLOAD.reduce(
    (s, d) => s + d.deadlinesCount,
    0,
  )
  const week = WEEKLY_WORKLOAD.map((d) => {
    const due = tasks.filter(
      (t) => t.deadlineIso === d.iso && t.status !== "completed",
    )
    const changed = due.some(
      (t) =>
        t.hasUnreadChanges ||
        (t.previousDeadline && t.previousDeadline !== t.deadline),
    )
    return {
      ...d,
      day: Number(d.dateLabel.split(" ")[0]),
      mark: changed ? "changed" : due.length ? "planned" : "none",
    }
  })

  return (
    <>
      <header className="in flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[1_1_260px]">
          <p className="text-[14px] text-muted">
            Понедельник, 17 марта · 11-я учебная неделя
          </p>
          <h1 className="mt-1.5 text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[34px]">
            Добрый день, Алексей
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenSearch}
          className="g press order-3 flex h-[46px] flex-[1_1_100%] items-center gap-2 rounded-full px-4 text-left text-[14px] text-muted sm:order-none sm:flex-[0_1_320px]"
        >
          <Search aria-hidden className="size-[18px] shrink-0" />
          <span className="flex-1 truncate">Поиск по заданиям</span>
          <kbd className="hidden font-sans text-[12px] text-faint sm:inline">
            ⌘K
          </kbd>
        </button>
        <NotificationsButton
          unread={unread}
          onSelectTask={onSelectTask}
          onMarkAllRead={onMarkAllRead}
          onOpenAll={() => onNavigate("changes")}
        />
      </header>

      {/* Summary tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="gd in d1 col-span-2 flex min-w-0 flex-col gap-3 rounded-[28px] p-5 sm:p-6">
          {hero ? (
            <>
              {heroUrgent && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[10px] bg-highlight px-2.5 py-1 text-[12px] font-bold text-on-highlight">
                    {hero.urgency === "today"
                      ? `Сегодня до ${hero.deadlineTime}`
                      : hero.urgency === "tomorrow"
                        ? `Завтра до ${hero.deadlineTime}`
                        : hero.deadline}
                  </span>
                  {shiftNote(heroChange) && (
                    <span className="text-[13px] text-on-primary-muted">
                      {shiftNote(heroChange)}
                    </span>
                  )}
                </div>
              )}
              <p className="text-[21px] font-bold leading-[1.25]">
                {hero.title}
              </p>
              <p className="text-[14px] text-on-primary-muted">
                {hero.subjectShort} · {hero.source}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex items-baseline gap-1.5">
                  <span className="text-[32px] font-extrabold tracking-[-0.02em] sm:text-[40px]">
                    {heroLeft}
                  </span>
                  {hero.urgency !== "soon" && (
                    <span className="text-[14px] text-on-primary-muted">
                      осталось
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTask(hero.id)}
                  className="btn h-[46px] flex-[1_1_100%] rounded-full bg-white/95 px-5 text-[15px] font-bold text-[#0B5F31] sm:ml-auto sm:flex-none"
                >
                  Открыть задание
                </button>
              </div>
            </>
          ) : (
            <p className="text-[21px] font-bold">Ближайших сдач нет</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate("changes")}
          className="g lift in d2 flex min-w-0 flex-col gap-1.5 rounded-[20px] p-4 text-left sm:rounded-[28px] sm:p-6"
        >
          <span className="text-[14px] text-muted">Новых изменений</span>
          <span className="text-[28px] font-extrabold tracking-[-0.02em] tabular-nums sm:text-[40px]">
            {unread.length}
          </span>
          {deadlineRelated > 0 && (
            <span className="text-[13px] font-semibold text-danger">
              {deadlineRelated}{" "}
              {plural(deadlineRelated, ["касается", "касаются", "касаются"])}{" "}
              сроков
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate("calendar")}
          className="g lift in d3 flex min-w-0 flex-col gap-1.5 rounded-[20px] p-4 text-left sm:rounded-[28px] sm:p-6"
        >
          <span className="text-[14px] text-muted">На неделе</span>
          <span className="text-[28px] font-extrabold tracking-[-0.02em] tabular-nums sm:text-[40px]">
            {weekDeadlines} {plural(weekDeadlines, ["сдача", "сдачи", "сдач"])}
          </span>
          <span className="text-[13px] text-muted">
            ≈ {totalHours.toFixed(1).replace(".", ",")} ч работы
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-start gap-4 sm:gap-5">
        {/* What changed */}
        <section className="g in d4 flex min-w-0 flex-[999_1_480px] flex-col rounded-[20px] p-4 sm:rounded-[28px] sm:p-6">
          <SectionHeader
            title="Что изменилось"
            meta="сначала самое срочное"
            action={
              <MoreLink onClick={() => onNavigate("changes")}>Все</MoreLink>
            }
          />
          {recent.length === 0 ? (
            <p className="py-3 text-[15px] text-muted">
              За неделю ничего не менялось
            </p>
          ) : (
            <ul>
              {recent.map((c, i) => (
                <li
                  key={c.id}
                  className={cx(
                    i < recent.length - 1 && "border-b border-line",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onNavigate("changes")}
                    className="press flex w-full gap-3.5 py-3.5 text-left"
                  >
                    <ToneIcon change={c} />
                    <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                      <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                        <ChangeTag tone={c.tone}>{c.tag}</ChangeTag>
                        <span>
                          {c.subjectName} · {c.source}
                        </span>
                        {c.isUnread && (
                          <span className="size-2 rounded-full bg-primary">
                            <span className="sr-only">Не прочитано</span>
                          </span>
                        )}
                        <span className="ml-auto">{c.relativeTime}</span>
                      </span>
                      <span className="line-clamp-2 text-[16px] font-semibold leading-[1.35] text-ink">
                        {c.headline}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="min-w-0 flex-[1_1_300px] max-lg:basis-full">
          <div className="grid gap-4 sm:gap-5 max-lg:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
            {/* Week strip */}
            <section className="g in d5 flex flex-col gap-3.5 rounded-[20px] p-4 sm:rounded-[28px] sm:p-6">
              <SectionHeader
                title="Неделя"
                action={
                  <MoreLink onClick={() => onNavigate("calendar")}>
                    Календарь
                  </MoreLink>
                }
              />
              <ol className="-mt-3 grid grid-cols-7 gap-[5px] text-center">
                {week.map((d) => (
                  <li
                    key={d.iso}
                    aria-current={d.isToday ? "date" : undefined}
                    className={cx(
                      "rounded-[14px] py-2",
                      d.isToday ? "bg-primary text-on-primary" : "gs",
                    )}
                  >
                    <span
                      className={cx(
                        "block text-[11px] font-semibold",
                        !d.isToday && "text-muted",
                      )}
                    >
                      {d.dayShort}
                    </span>
                    <span className="block text-[16px] font-bold tabular-nums">
                      {d.day}
                    </span>
                    <span
                      className={cx(
                        "mx-auto mt-1 block size-1.5 rounded-full",
                        d.mark === "none"
                          ? "bg-transparent"
                          : d.isToday
                            ? "bg-highlight"
                            : d.mark === "changed"
                              ? "bg-warning"
                              : "bg-primary",
                      )}
                    />
                    {d.mark !== "none" && (
                      <span className="sr-only">
                        {d.mark === "changed"
                          ? "срок менялся"
                          : "сдача по плану"}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-3.5 text-[12px] text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-warning" />
                  срок менялся
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" />
                  по плану
                </span>
              </div>
              <ul className="flex flex-col gap-1 text-[14px]">
                {upcoming.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTask(t.id)}
                      className="row-hover -mx-2 flex w-[calc(100%+16px)] gap-2.5 rounded-[12px] px-2 py-1.5 text-left"
                    >
                      <span className="w-16 shrink-0 text-muted tabular-nums">
                        {weekdayOf(t.deadlineIso)} {t.deadlineTime}
                      </span>
                      <span className="min-w-0 flex-1 font-semibold">
                        {t.title.split(":")[0]} · {t.subjectShort}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Subjects */}
            <section className="g in d6 flex flex-col gap-3.5 rounded-[20px] p-4 sm:rounded-[28px] sm:p-6">
              <SectionHeader
                title="Дисциплины"
                action={
                  subjects.length > 5 ? (
                    <MoreLink onClick={() => onNavigate("subjects")}>
                      Все
                    </MoreLink>
                  ) : undefined
                }
              />
              <ul className="-mt-3 flex flex-col gap-1">
                {subjects.slice(0, 5).map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate("tasks", s.id)}
                      className="row-hover -mx-2 flex w-[calc(100%+16px)] flex-col gap-1.5 rounded-[12px] px-2 py-1.5 text-left"
                    >
                      <span className="flex w-full gap-3 text-[14px]">
                        <span className="min-w-0 flex-1 font-semibold">
                          {s.shortName}
                        </span>
                        <span className="shrink-0 text-muted tabular-nums">
                          {s.completedTasks} из {s.totalTasks}
                        </span>
                      </span>
                      <span
                        className="block h-2 w-full overflow-hidden rounded-[4px] bg-line"
                        role="progressbar"
                        aria-label={s.shortName}
                        aria-valuemin={0}
                        aria-valuemax={s.totalTasks}
                        aria-valuenow={s.completedTasks}
                      >
                        <span
                          className="block h-full rounded-[4px] bg-primary"
                          style={{
                            width: `${(s.completedTasks / s.totalTasks) * 100}%`,
                          }}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      </div>
    </>
  )
}

function NotificationsButton({
  unread,
  onSelectTask,
  onMarkAllRead,
  onOpenAll,
}: {
  unread: ChangeFeedItem[]
  onSelectTask: (id: string) => void
  onMarkAllRead: () => void
  onOpenAll: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={
          unread.length ? `Уведомления, ${unread.length} новых` : "Уведомления"
        }
        aria-expanded={open}
        className="g press relative grid size-[46px] place-items-center rounded-full"
      >
        <Bell aria-hidden className="size-5" strokeWidth={2} />
        {unread.length > 0 && (
          <span className="fade absolute right-3 top-[11px] size-2 rounded-full bg-dot-alert" />
        )}
      </button>
      {open && (
        <div className="g fade absolute right-0 top-[56px] z-20 w-[min(380px,calc(100vw-28px))] rounded-[24px] p-2">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-[16px] font-bold">Что изменилось</p>
            {unread.length > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="press text-[13px] font-semibold text-primary"
              >
                Прочитать все
              </button>
            )}
          </div>
          {unread.length === 0 ? (
            <p className="px-3 pb-4 pt-1 text-[14px] text-muted">
              Новых изменений нет
            </p>
          ) : (
            sortByUrgency(unread)
              .slice(0, 4)
              .map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onSelectTask(c.taskId)
                  }}
                  style={stagger(i)}
                  className="row-hover fade flex w-full gap-3 rounded-[16px] px-3 py-2.5 text-left"
                >
                  <ToneIcon change={c} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">
                      <Dot color={c.subjectColor} size={6} />
                      <span className="truncate">{c.subjectName}</span>
                      <span className="ml-auto shrink-0">{c.relativeTime}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[14px] font-semibold leading-snug">
                      {c.headline}
                    </span>
                  </span>
                </button>
              ))
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onOpenAll()
            }}
            className="row-hover mt-1 h-11 w-full rounded-[16px] text-[14px] font-semibold text-primary"
          >
            Открыть все изменения
          </button>
        </div>
      )}
    </div>
  )
}
