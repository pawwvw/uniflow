import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowUpRight, ListFilter } from "lucide-react"
import { AcademicTask, ChangeFeedItem } from "../data/mockData"
import {
  ChangeTag,
  DiffTable,
  PageHeader,
  Segmented,
  ToneIcon,
  cx,
  sortByUrgency,
  sourceHref,
  stagger,
} from "./ui"

interface ChangesViewProps {
  changes: ChangeFeedItem[]
  tasks: AcademicTask[]
  onSelectTask: (taskId: string) => void
  onMarkChangeRead: (changeId: string) => void
  onMarkAllRead: () => void
  onMute: (changeId: string) => void
  onAnnounce: (text: string) => void
}

type ViewMode = "detailed" | "compact"
const VIEW_KEY = "uf.changes.view"

function loadView(): ViewMode {
  try {
    return localStorage.getItem(VIEW_KEY) === "compact" ? "compact" : "detailed"
  } catch {
    return "detailed"
  }
}

export function ChangesView({
  changes,
  tasks,
  onSelectTask,
  onMarkChangeRead,
  onMarkAllRead,
  onMute,
  onAnnounce,
}: ChangesViewProps) {
  const [view, setView] = useState<ViewMode>(loadView)
  const [subject, setSubject] = useState("all")
  const [subjectName, setSubjectName] = useState("Все")
  const [leaving, setLeaving] = useState<string[]>([])
  const cardRefs = useRef(new Map<string, HTMLElement>())
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      /* storage unavailable */
    }
  }, [view])

  const unreadCount = changes.filter((c) => c.isUnread).length
  const subjects = useMemo(() => {
    const seen = new Map<string, string>()
    changes.forEach((c) => seen.set(c.subjectId, c.subjectName))
    // Keep the selected chip even after all of its changes were hidden, so the empty state stays reachable.
    if (subject !== "all" && !seen.has(subject)) seen.set(subject, subjectName)
    return [...seen].map(([id, name]) => ({ id, name }))
  }, [changes, subject, subjectName])

  const visible = useMemo(
    () =>
      sortByUrgency(
        changes.filter((c) => subject === "all" || c.subjectId === subject),
      ),
    [changes, subject],
  )

  // Keep keyboard focus on the next card after one is hidden.
  useEffect(() => {
    const id = pendingFocus.current
    if (id && cardRefs.current.has(id)) {
      cardRefs.current.get(id)?.focus()
      pendingFocus.current = null
    }
  }, [visible])

  const pickSubject = (id: string, name: string) => {
    setSubject(id)
    setSubjectName(name)
    const count = changes.filter(
      (c) => id === "all" || c.subjectId === id,
    ).length
    onAnnounce(`Показаны изменения: ${name}, ${count}`)
  }

  const mute = (id: string) => {
    const i = visible.findIndex((c) => c.id === id)
    pendingFocus.current = visible[i + 1]?.id ?? visible[i - 1]?.id ?? null
    setLeaving((p) => [...p, id])
    window.setTimeout(() => {
      onMute(id)
      setLeaving((p) => p.filter((x) => x !== id))
    }, 380)
  }

  const compact = view === "compact"

  return (
    <>
      <PageHeader
        title="Изменения"
        subtitle={
          unreadCount ? `${unreadCount} непрочитанных` : "Всё прочитано"
        }
        action={
          <div className="flex flex-[1_1_100%] gap-2 sm:flex-none sm:gap-2.5">
            <Segmented
              label="Вид списка"
              className="flex-1 sm:w-[240px] sm:flex-none"
              value={view}
              onChange={setView}
              options={[
                { value: "detailed", label: "Подробно" },
                { value: "compact", label: "Компактно" },
              ]}
            />
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="btn btn-primary flex-1 sm:flex-none"
            >
              Прочитать все
            </button>
          </div>
        }
      />

      <div
        role="group"
        aria-label="Дисциплины"
        className="in d1 no-scrollbar -mx-3.5 flex gap-2 overflow-x-auto px-3.5 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {[{ id: "all", name: "Все" }, ...subjects].map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={subject === s.id}
            onClick={() => pickSubject(s.id, s.name)}
            className="chip shrink-0"
          >
            {s.name}
          </button>
        ))}
      </div>

      <p className="in d2 flex items-center gap-2 text-[13px] text-muted">
        <ListFilter aria-hidden className="size-4" />
        Сначала то, что влияет на сроки и баллы
      </p>

      <div className="flex flex-col gap-3">
        {visible.map((c, i) => {
          const task = tasks.find((t) => t.id === c.taskId)
          const author = task?.whatChanged?.author ?? task?.instructor
          const href = sourceHref(task?.sourceUrlLabel)
          return (
            <article
              key={c.id}
              ref={(el) => {
                if (el) cardRefs.current.set(c.id, el)
                else cardRefs.current.delete(c.id)
              }}
              tabIndex={-1}
              aria-labelledby={`chg-${c.id}`}
              style={stagger(i)}
              className={cx(
                "g lift in rounded-[20px] p-4 outline-none sm:rounded-[28px] sm:px-6 sm:py-5",
                !c.isUnread && "opacity-[.82]",
                leaving.includes(c.id) && "out",
              )}
            >
              <div className="flex gap-3.5">
                <ToneIcon change={c} />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                    <ChangeTag tone={c.tone}>{c.tag}</ChangeTag>
                    <span>
                      {c.subjectName} · {c.source}
                    </span>
                    {c.isUnread && (
                      <span className="fade size-2 rounded-full bg-primary">
                        <span className="sr-only">Не прочитано</span>
                      </span>
                    )}
                    <span className="ml-auto">{c.timestamp}</span>
                  </div>
                  <h2
                    id={`chg-${c.id}`}
                    className="text-[17px] font-semibold leading-[1.35]"
                  >
                    {c.headline}
                  </h2>

                  <div
                    className="reveal"
                    style={{
                      gridTemplateRows: compact ? "0fr" : "1fr",
                      opacity: compact ? 0 : 1,
                    }}
                    aria-hidden={compact}
                    inert={compact}
                  >
                    <div>
                      <p className="mb-2.5 mt-0.5 line-clamp-4 text-[14px] leading-[1.5] text-ink-2">
                        {c.description}
                      </p>
                      <DiffTable diffs={c.diffs} />
                      {author && (
                        <p className="mt-2.5 text-[13px] text-muted">
                          Изменил: {author}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-1 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTask(c.taskId)}
                      className="btn btn-secondary"
                    >
                      Открыть задание
                    </button>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="btn btn-glass"
                      >
                        В {c.source}
                        <ArrowUpRight
                          aria-hidden
                          className="size-3.5"
                          strokeWidth={2.4}
                        />
                        <span className="sr-only">
                          {" "}
                          (откроется в новой вкладке)
                        </span>
                      </a>
                    )}
                    {c.isUnread && (
                      <button
                        type="button"
                        onClick={() => onMarkChangeRead(c.id)}
                        className="btn btn-ghost"
                      >
                        Прочитано
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => mute(c.id)}
                      className="btn btn-ghost font-medium text-muted"
                    >
                      Неважно
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )
        })}

        {visible.length === 0 && (
          <div className="g fade rounded-[28px] px-6 py-10 text-center text-[15px] text-muted">
            {subject === "all"
              ? "Новых изменений нет"
              : "По этой дисциплине новых изменений нет"}
          </div>
        )}
      </div>
    </>
  )
}
