import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  Download,
  FileText,
  X,
} from "lucide-react"
import { AcademicTask, ChangeFeedItem, TaskStatus } from "../data/mockData"
import {
  Blobs,
  ChangeTag,
  CheckCircle,
  Segmented,
  cx,
  deadlineTone,
  sourceHref,
} from "./ui"

interface TaskDetailPanelProps {
  task: AcademicTask
  change?: ChangeFeedItem
  onClose: () => void
  onToggleComplete: (taskId: string) => void
  onChangeStatus: (taskId: string, status: TaskStatus) => void
  onToggleChecklist: (taskId: string, itemId: string) => void
  onAcknowledgeChanges: (taskId: string) => void
}

const stripTitle = (name: string) =>
  name.replace(/^(проф\.|доц\.|асс\.|преп\.)\s*/, "")

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="panel-tile min-w-0 rounded-[20px] p-3.5">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-[16px] font-bold leading-snug">{children}</dd>
    </div>
  )
}

function Section({
  title,
  aside,
  children,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="panel-tile flex flex-col gap-3 rounded-[24px] p-4">
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 text-[17px] font-bold whitespace-nowrap">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function TaskDetailPanel({
  task,
  change,
  onClose,
  onToggleComplete,
  onChangeStatus,
  onToggleChecklist,
  onAcknowledgeChanges,
}: TaskDetailPanelProps) {
  const [tab, setTab] = useState<"compare" | "history">(
    task.whatChanged ? "compare" : "history",
  )
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current()
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  const done = task.status === "completed"
  const stepsDone = task.checklist.filter((c) => c.done).length
  const deadlineMoved =
    task.previousDeadline && task.previousDeadline !== task.deadline
  const left = (task.daysLeftText.split("·")[1] ?? task.daysLeftText).trim()
  const weight = task.weight.match(/\d+\s*%/)?.[0] ?? task.weight
  const href = sourceHref(task.sourceUrlLabel)

  return (
    <div className="fixed inset-0 z-50 flex md:justify-end">
      <div
        className="scrim-in absolute inset-0 hidden bg-[var(--scrim)] md:block"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-title"
        tabIndex={-1}
        className="task-panel sheet-in relative isolate flex h-full w-full flex-col overflow-hidden outline-none md:m-3 md:h-[calc(100%-24px)] md:max-w-[480px] md:rounded-[28px]"
      >
        <Blobs
          variant="task"
          className="absolute inset-0 -z-10 overflow-hidden md:hidden"
        />

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[100px] pt-4 sm:px-5">
          <div className="flex flex-col gap-3.5">
            <div className="in flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Назад"
                className="g press grid size-11 shrink-0 place-items-center rounded-full md:hidden"
              >
                <ChevronLeft aria-hidden className="size-5" strokeWidth={2.2} />
              </button>
              <span className="min-w-0 flex-1 truncate text-[13px] text-muted">
                {task.subjectShort} · {task.currentVersion}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="gs press hidden size-11 shrink-0 place-items-center rounded-full md:grid"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>

            <div className="in d1 flex flex-col gap-2">
              {change && (
                <span className="self-start">
                  <ChangeTag tone={change.tone}>{change.tag}</ChangeTag>
                </span>
              )}
              <h1
                id="task-title"
                className="text-[22px] font-extrabold leading-[1.25] tracking-[-0.01em]"
              >
                {task.title}
              </h1>
            </div>

            <dl className="in d2 grid grid-cols-2 gap-2.5">
              <Tile label="Дедлайн">
                <span className="tabular-nums">{task.deadline}</span>
                {deadlineMoved && (
                  <del className="block text-[13px] font-normal text-muted tabular-nums">
                    <span className="sr-only">было: </span>
                    {task.previousDeadline}
                  </del>
                )}
              </Tile>
              <Tile label="Осталось">
                <span className={deadlineTone(task)}>{left}</span>
              </Tile>
              <Tile label="Вес в итоговой">{weight}</Tile>
              <Tile label="Преподаватель">{stripTitle(task.instructor)}</Tile>
            </dl>

            <div className="in d3">
              <Section
                title="Что изменилось"
                aside={
                  task.whatChanged ? (
                    <Segmented
                      kind="tabs"
                      size="sm"
                      label="Что изменилось"
                      idPrefix="task-changes"
                      className="w-[180px] min-[400px]:w-[196px]"
                      value={tab}
                      onChange={setTab}
                      options={[
                        { value: "compare", label: "Сравнение" },
                        { value: "history", label: "История" },
                      ]}
                    />
                  ) : undefined
                }
              >
                {tab === "compare" && task.whatChanged ? (
                  <div
                    key="compare"
                    role="tabpanel"
                    id="task-changes-panel-compare"
                    aria-labelledby="task-changes-tab-compare"
                    className="fade flex flex-col gap-2.5"
                  >
                    <p className="text-[13px] text-muted">
                      Обновил {task.whatChanged.author} ·{" "}
                      {task.whatChanged.updatedAt} · {task.whatChanged.source}
                    </p>
                    {task.whatChanged.diffs.map((d) => (
                      <div key={d.fieldLabel} className="gs rounded-[16px] p-3">
                        <p className="text-[12px] text-muted">{d.fieldLabel}</p>
                        <del className="wrap-any mt-1 block text-[14px] text-muted">
                          <span className="sr-only">было: </span>
                          {d.previousValue}
                        </del>
                        <ins
                          className={cx(
                            "wrap-any block text-[15px] font-bold no-underline",
                            d.impact === "danger" && "text-danger",
                          )}
                        >
                          <span className="sr-only">стало: </span>
                          {d.currentValue}
                        </ins>
                      </div>
                    ))}
                    {task.hasUnreadChanges && (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeChanges(task.id)}
                        className="btn btn-secondary self-start"
                      >
                        Прочитано
                      </button>
                    )}
                  </div>
                ) : (
                  <div
                    key="history"
                    role={task.whatChanged ? "tabpanel" : undefined}
                    id="task-changes-panel-history"
                    aria-labelledby={
                      task.whatChanged ? "task-changes-tab-history" : undefined
                    }
                    className="fade flex flex-col gap-3.5"
                  >
                    {!task.whatChanged && (
                      <p className="text-[14px] text-muted">
                        Условия не менялись с момента публикации.
                      </p>
                    )}
                    <ol className="flex flex-col gap-3.5">
                      {task.history.map((h, i) => (
                        <li key={h.version} className="flex gap-3">
                          <span
                            aria-hidden
                            className={cx(
                              "mt-[5px] size-2.5 shrink-0 rounded-full",
                              i === 0 ? "bg-primary" : "bg-faint/50",
                            )}
                          />
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold">
                              {h.version} · {h.summary}
                            </p>
                            <p className="text-[13px] text-muted">
                              {h.timestamp} · {h.source}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </Section>
            </div>

            <div className="in d4 flex flex-col gap-3.5">
              <Section title="Описание">
                <p className="text-[15px] leading-relaxed text-ink-2">
                  {task.description}
                </p>
                <label className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="text-muted">Статус</span>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      onChangeStatus(task.id, e.target.value as TaskStatus)
                    }
                    className="field h-10"
                  >
                    <option value="todo">К выполнению</option>
                    <option value="in_progress">В работе</option>
                    <option value="updated">Обновлено</option>
                    <option value="completed">Выполнено</option>
                  </select>
                </label>
              </Section>

              {task.checklist.length > 0 && (
                <Section
                  title="Этапы"
                  aside={
                    <span className="text-[13px] text-muted tabular-nums">
                      {stepsDone} из {task.checklist.length}
                    </span>
                  }
                >
                  <ul className="-my-1">
                    {task.checklist.map((c) => (
                      <li key={c.id} className="flex items-start gap-3 py-2">
                        <CheckCircle
                          size={22}
                          done={c.done}
                          onClick={() => onToggleChecklist(task.id, c.id)}
                        />
                        <span
                          className={cx(
                            "text-[14px] leading-snug",
                            c.done && "text-muted line-through",
                          )}
                        >
                          {c.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {task.attachments.length > 0 && (
                <Section title="Материалы">
                  <ul className="flex flex-col gap-1.5">
                    {task.attachments.map((a) => (
                      <li
                        key={a.id}
                        className="gs flex items-center gap-3 rounded-[16px] py-2 pl-3 pr-1.5"
                      >
                        <FileText
                          aria-hidden
                          className="size-5 shrink-0 text-muted"
                          strokeWidth={1.75}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="wrap-any text-[14px] font-medium">
                            {a.name}
                          </p>
                          <p className="text-[12px] text-muted">
                            {a.size}
                            {a.isNew && (
                              <span className="font-semibold text-primary">
                                {" "}
                                · новый
                              </span>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setDownloaded(a.id)
                            setTimeout(
                              () =>
                                setDownloaded((p) => (p === a.id ? null : p)),
                              1600,
                            )
                          }}
                          aria-label={`Скачать ${a.name}`}
                          className="press grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-fill"
                        >
                          {downloaded === a.id ? (
                            <Check
                              aria-hidden
                              className="size-5 text-primary"
                            />
                          ) : (
                            <Download aria-hidden className="size-5" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              <Section title="Источник">
                <blockquote className="border-l-2 border-line pl-3.5 text-[14px] leading-relaxed text-ink-2">
                  {task.sourceQuote.replace(/^«|»$/g, "")}
                </blockquote>
                <p className="text-[12px] text-muted">{task.sourceChannel}</p>
              </Section>
            </div>
          </div>
        </div>

        <div className="g absolute inset-x-3 bottom-3 flex gap-2 rounded-[30px] p-2.5">
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-glass h-[52px] shrink-0 px-[18px] text-[15px]"
            >
              В {task.source}
              <ArrowUpRight aria-hidden className="size-4" />
              <span className="sr-only"> (откроется в новой вкладке)</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => onToggleComplete(task.id)}
            aria-pressed={done}
            className={cx(
              "btn h-[52px] min-w-0 flex-1 px-4 text-[15px] font-bold",
              done
                ? "bg-primary-tint text-primary"
                : "bg-primary text-on-primary hover:bg-[var(--primary-hover)]",
            )}
          >
            {done ? "Выполнено" : "Отметить выполненным"}
          </button>
        </div>
      </div>
    </div>
  )
}
