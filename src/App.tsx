import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  BookOpen,
  CalendarDays,
  House,
  MoreHorizontal,
  Radio,
  Rows3,
  Search,
  Settings,
  SquareCheckBig,
  type LucideIcon,
} from "lucide-react"
import {
  AcademicTask,
  ChangeFeedItem,
  INITIAL_CHANGES,
  INITIAL_SOURCES,
  INITIAL_TASKS,
  IntegrationSource,
  NavPage,
  SourceType,
  SUBJECTS,
  TaskStatus,
} from "./data/mockData"
import { HomeView } from "./components/HomeView"
import { TasksView } from "./components/TasksView"
import { ChangesView } from "./components/ChangesView"
import { CalendarView } from "./components/CalendarView"
import { SubjectsView } from "./components/SubjectsView"
import { SourcesView } from "./components/SourcesView"
import { SettingsView, ThemeMode } from "./components/SettingsView"
import { TaskDetailPanel } from "./components/TaskDetailPanel"
import { Blobs, CountBadge, Dot, countLabel, cx } from "./components/ui"

const NAV: { id: NavPage; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Главная", icon: House },
  { id: "changes", label: "Изменения", icon: Rows3 },
  { id: "tasks", label: "Задания", icon: SquareCheckBig },
  { id: "calendar", label: "Календарь", icon: CalendarDays },
  { id: "subjects", label: "Дисциплины", icon: BookOpen },
  { id: "sources", label: "Источники", icon: Radio },
  { id: "settings", label: "Настройки", icon: Settings },
]
const TABBAR = NAV.slice(0, 4)
const MORE = NAV.slice(4)

type Toast = { id: number; text: string; undo?: () => void }

function Logo() {
  return (
    <span className="grid size-9 place-items-center rounded-[12px] bg-primary text-on-primary">
      <svg
        aria-hidden
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      >
        <path d="M3 14c3-6 6 6 9 0s6 6 9 0" />
      </svg>
    </span>
  )
}

function readPref<T extends string>(key: string, fallback: T): T {
  try {
    return localStorage.getItem(key) as T || fallback
  } catch {
    return fallback
  }
}
function writePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
}

export default function App() {
  const [page, setPage] = useState<NavPage>("home")
  const [tasks, setTasks] = useState<AcademicTask[]>(INITIAL_TASKS)
  const [allChanges, setAllChanges] =
    useState<ChangeFeedItem[]>(INITIAL_CHANGES)
  const [mutedIds, setMutedIds] = useState<string[]>([])
  const [sources, setSources] = useState<IntegrationSource[]>(INITIAL_SOURCES)
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const [subjectFilter, setSubjectFilter] = useState("all")
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readPref<ThemeMode>("uf.theme", "light"),
  )
  const [glass, setGlass] = useState(() => readPref("uf.glass", "on") === "on")
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [moreOpen, setMoreOpen] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const toastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    writePref("uf.theme", theme)
    const root = document.documentElement
    const mq = window.matchMedia("(prefers-color-scheme: dark)")
    const apply = () =>
      root.classList.toggle(
        "dark",
        theme === "dark" || (theme === "system" && mq.matches),
      )
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [theme])

  useEffect(() => {
    writePref("uf.glass", glass ? "on" : "off")
    document.documentElement.classList.toggle("no-glass", !glass)
  }, [glass])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((v) => !v)
      } else if (e.key === "Escape") {
        setSearchOpen(false)
        setMoreOpen(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const changes = useMemo(
    () => allChanges.filter((c) => !mutedIds.includes(c.id)),
    [allChanges, mutedIds],
  )
  const unreadCount = changes.filter((c) => c.isUnread).length
  const activeCount = tasks.filter((t) => t.status !== "completed").length
  const openTask = tasks.find((t) => t.id === openTaskId) ?? null

  const announce = (text: string) => {
    setAnnouncement("")
    requestAnimationFrame(() => setAnnouncement(text))
  }

  const showToast = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), text, undo })
    toastTimer.current = window.setTimeout(() => setToast(null), 5000)
  }, [])

  const navigate = (p: NavPage, subjectId?: string) => {
    setSubjectFilter(subjectId ?? "all")
    setPage(p)
    setMoreOpen(false)
    window.scrollTo({ top: 0 })
  }

  const openTaskById = (id: string) => {
    setOpenTaskId(id)
    setSearchOpen(false)
  }

  const toggleComplete = (id: string) =>
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: t.status === "completed" ? "in_progress" : "completed",
              daysLeftText:
                t.status === "completed"
                  ? t.daysLeftText.replace("Сдано", "В работе")
                  : "Сдано",
            }
          : t,
      ),
    )

  const changeStatus = (id: string, status: TaskStatus) =>
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)))

  const toggleChecklist = (id: string, itemId: string) =>
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              checklist: t.checklist.map((c) =>
                c.id === itemId ? { ...c, done: !c.done } : c,
              ),
            }
          : t,
      ),
    )

  const acknowledge = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, hasUnreadChanges: false } : t,
      ),
    )
    setAllChanges((prev) =>
      prev.map((c) => (c.taskId === taskId ? { ...c, isUnread: false } : c)),
    )
  }

  const markChangeRead = (changeId: string) => {
    const c = allChanges.find((x) => x.id === changeId)
    if (!c) return
    acknowledge(c.taskId)
    announce("Изменение отмечено прочитанным")
  }

  const markAllRead = () => {
    const prevChanges = allChanges
    const prevTasks = tasks
    setAllChanges((prev) => prev.map((c) => ({ ...c, isUnread: false })))
    setTasks((prev) => prev.map((t) => ({ ...t, hasUnreadChanges: false })))
    announce("Все изменения прочитаны")
    showToast("Все изменения прочитаны", () => {
      setAllChanges(prevChanges)
      setTasks(prevTasks)
      setToast(null)
    })
  }

  const muteChange = (changeId: string) => {
    setMutedIds((prev) => [...prev, changeId])
    announce("Изменение скрыто")
    showToast("Изменение скрыто", () => {
      setMutedIds((prev) => prev.filter((x) => x !== changeId))
      setToast(null)
    })
  }

  const updateSource = (
    id: SourceType,
    fn: (s: IntegrationSource) => IntegrationSource,
  ) => setSources((prev) => prev.map((s) => (s.id === id ? fn(s) : s)))

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (...v: string[]) =>
      !q || v.some((x) => x.toLowerCase().includes(q))
    return {
      tasks: tasks
        .filter((t) => match(t.title, t.subjectName, t.instructor, t.source))
        .slice(0, 6),
      changes: changes
        .filter((c) => match(c.headline, c.subjectName, c.description))
        .slice(0, q ? 6 : 3),
    }
  }, [query, tasks, changes])

  const content = (() => {
    switch (page) {
      case "home":
        return (
          <HomeView
            tasks={tasks}
            changes={changes}
            subjects={SUBJECTS}
            onSelectTask={openTaskById}
            onNavigate={navigate}
            onOpenSearch={() => setSearchOpen(true)}
            onMarkAllRead={markAllRead}
          />
        )
      case "tasks":
        return (
          <TasksView
            tasks={tasks}
            subjects={SUBJECTS}
            initialSubjectFilter={subjectFilter}
            onSelectTask={openTaskById}
            onToggleTaskComplete={toggleComplete}
            onCreateTask={(t) => {
              setTasks((p) => [t, ...p])
              setOpenTaskId(t.id)
            }}
          />
        )
      case "changes":
        return (
          <ChangesView
            changes={changes}
            tasks={tasks}
            onSelectTask={openTaskById}
            onMarkChangeRead={markChangeRead}
            onMarkAllRead={markAllRead}
            onMute={muteChange}
            onAnnounce={announce}
          />
        )
      case "calendar":
        return <CalendarView tasks={tasks} onSelectTask={openTaskById} />
      case "subjects":
        return <SubjectsView subjects={SUBJECTS} onNavigate={navigate} />
      case "sources":
        return (
          <SourcesView
            sources={sources}
            onToggleRule={(id, ruleId) =>
              updateSource(id, (s) => ({
                ...s,
                autoRules: s.autoRules.map((r) =>
                  r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
                ),
              }))
            }
            onToggleChannel={(id, i) =>
              updateSource(id, (s) => ({
                ...s,
                channels: s.channels.map((c, j) =>
                  j === i ? { ...c, active: !c.active } : c,
                ),
              }))
            }
            onSyncSource={(id) =>
              setSources((prev) =>
                prev.map((s) =>
                  !id || s.id === id ? { ...s, lastSync: "Только что" } : s,
                ),
              )
            }
          />
        )
      case "settings":
        return (
          <SettingsView
            themeMode={theme}
            onChangeTheme={setTheme}
            glass={glass}
            onChangeGlass={setGlass}
          />
        )
    }
  })()

  const badgeFor = (id: NavPage) =>
    id === "changes" && unreadCount > 0 ? (
      <CountBadge n={unreadCount} className="ml-auto" />
    ) : id === "tasks" ? (
      <span className="ml-auto text-[13px] text-muted tabular-nums">
        {activeCount}
      </span>
    ) : null

  const contentWidth =
    page === "changes"
      ? "max-w-[1000px]"
      : page === "settings"
        ? "max-w-[760px]"
        : "max-w-[1200px]"

  return (
    <div className="relative isolate min-h-screen">
      <Blobs variant={page === "changes" ? "changes" : "home"} />
      <a href="#main" className="skip-link">
        Перейти к содержимому
      </a>

      <div className="flex items-start">
        {/* Desktop sidebar (≥ 900px) */}
        <nav
          aria-label="Основное меню"
          className="sticky top-0 hidden w-[240px] shrink-0 px-4 py-5 md:block lg:w-[264px]"
        >
          <div className="g in flex flex-col gap-0.5 rounded-[28px] px-2.5 py-4">
            <button
              type="button"
              onClick={() => navigate("home")}
              className="press flex items-center gap-2.5 rounded-[14px] px-2.5 pb-[18px] pt-1 text-left"
            >
              <Logo />
              <span className="text-[20px] font-extrabold tracking-[-0.02em]">
                UniFlow
              </span>
            </button>
            {NAV.map(({ id, label, icon: Icon }) => {
              const active = page === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "nav-i flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px]",
                    active
                      ? "bg-primary-tint font-semibold text-primary"
                      : "font-medium text-ink-2",
                  )}
                >
                  <Icon
                    aria-hidden
                    className="size-5 shrink-0"
                    strokeWidth={2}
                  />
                  <span className="flex-1 truncate">{label}</span>
                  {badgeFor(id)}
                  {id === "changes" && unreadCount > 0 && (
                    <span className="sr-only">{unreadCount} непрочитанных</span>
                  )}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => navigate("settings")}
              className="gs press mt-6 flex items-center gap-3 rounded-[18px] p-2.5 text-left"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-[14px] font-bold text-on-primary">
                АМ
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold">
                  Алексей Морозов
                </span>
                <span className="block truncate text-[12px] text-muted">
                  БПМИ-224
                </span>
              </span>
            </button>
          </div>
        </nav>

        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 flex-1 px-3.5 pb-[116px] pt-3 outline-none sm:px-5 sm:pb-[120px] sm:pt-4 md:pb-12 md:pl-3 md:pr-8 md:pt-6"
        >
          <div
            key={page}
            className={cx("flex flex-col gap-4 sm:gap-5", contentWidth)}
          >
            {content}
          </div>
        </main>
      </div>

      {/* Bottom bar (< 900px) */}
      <nav
        aria-label="Нижнее меню"
        className="g fixed inset-x-3 bottom-3 z-40 grid h-[68px] grid-cols-5 rounded-[28px] md:hidden"
      >
        {[...TABBAR, null].map((item) => {
          const isMore = item === null
          const active = isMore
            ? MORE.some((m) => m.id === page)
            : page === item.id
          const Icon = isMore ? MoreHorizontal : item.icon
          return (
            <button
              key={isMore ? "more" : item.id}
              type="button"
              onClick={() =>
                isMore ? setMoreOpen((v) => !v) : navigate(item.id)
              }
              aria-current={!isMore && active ? "page" : undefined}
              aria-expanded={isMore ? moreOpen : undefined}
              className={cx(
                "press relative flex flex-col items-center justify-center gap-[3px] text-[11px] font-semibold",
                active ? "text-primary" : "text-muted",
              )}
            >
              <Icon aria-hidden className="size-6" strokeWidth={2} />
              {isMore ? "Ещё" : item.label}
              {!isMore && item.id === "changes" && unreadCount > 0 && (
                <span className="fade absolute left-[56%] top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-on-primary">
                  {countLabel(unreadCount)}
                  <span className="sr-only"> непрочитанных</span>
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {moreOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div className="scrim-in absolute inset-0 bg-[var(--scrim)]" />
          <div
            onClick={(e) => e.stopPropagation()}
            className="g fade absolute inset-x-3 bottom-[92px] rounded-[28px] p-2.5"
          >
            {MORE.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                aria-current={page === id ? "page" : undefined}
                className={cx(
                  "nav-i flex h-12 w-full items-center gap-3 rounded-[16px] px-4 text-[15px]",
                  page === id
                    ? "bg-primary-tint font-semibold text-primary"
                    : "font-medium text-ink-2",
                )}
              >
                <Icon aria-hidden className="size-5" strokeWidth={2} />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {openTask && (
        <TaskDetailPanel
          key={openTask.id}
          task={openTask}
          change={changes.find((c) => c.taskId === openTask.id)}
          onClose={() => setOpenTaskId(null)}
          onToggleComplete={toggleComplete}
          onChangeStatus={changeStatus}
          onToggleChecklist={toggleChecklist}
          onAcknowledgeChanges={acknowledge}
        />
      )}

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex justify-center px-4 pt-[12vh]">
          <div
            className="scrim-in absolute inset-0 bg-[var(--scrim)]"
            onClick={() => setSearchOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Поиск"
            className="g fade relative h-fit max-h-[70vh] w-full max-w-lg overflow-hidden rounded-[28px]"
          >
            <label className="flex items-center gap-3 border-b border-line px-5">
              <Search aria-hidden className="size-5 text-muted" />
              <span className="sr-only">Поиск</span>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Задания, дисциплины, преподаватели"
                className="h-14 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-faint"
              />
              <kbd className="hidden text-[12px] text-muted sm:inline">Esc</kbd>
            </label>
            <div className="max-h-[calc(70vh-56px)] overflow-y-auto p-2">
              {results.tasks.length === 0 && results.changes.length === 0 && (
                <p className="px-3 py-8 text-center text-[14px] text-muted">
                  Ничего не найдено
                </p>
              )}
              {results.tasks.length > 0 && (
                <p className="px-3 pb-1 pt-2 text-[13px] text-muted">Задания</p>
              )}
              {results.tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openTaskById(t.id)}
                  className="row-hover flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left"
                >
                  <Dot color={t.subjectColor} size={7} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                    {t.title}
                  </span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {t.deadline.split(",")[0]}
                  </span>
                </button>
              ))}
              {results.changes.length > 0 && (
                <p className="px-3 pb-1 pt-3 text-[13px] text-muted">
                  Изменения
                </p>
              )}
              {results.changes.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openTaskById(c.taskId)}
                  className="row-hover flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left"
                >
                  <Dot color={c.subjectColor} size={7} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                    {c.headline}
                  </span>
                  <span className="shrink-0 text-[13px] text-muted">
                    {c.source}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          key={toast.id}
          className="g fade fixed inset-x-3 bottom-[92px] z-[45] mx-auto flex max-w-[420px] items-center gap-3 rounded-[22px] py-2 pl-5 pr-2 md:bottom-6"
        >
          <span className="flex-1 text-[14px] font-medium">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={toast.undo}
              className="btn btn-secondary"
            >
              Вернуть
            </button>
          )}
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  )
}
