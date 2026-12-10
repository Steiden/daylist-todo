"use client";

import { useEffect, useMemo, useRef, useState, type SubmitEvent } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Circle,
  CircleCheck,
  ClipboardList,
  Command,
  ListTodo,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
};

type Filter = "all" | "active" | "completed";

const STORAGE_KEY = "daylist.tasks.v1";

// Validate browser storage before trusting it as application state.
function readTasks(): Task[] {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) return [];

    const parsed: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is Task => {
      return (
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.completed === "boolean" &&
        typeof item.createdAt === "number"
      );
    });
  } catch {
    // Corrupt or unavailable storage should never prevent the app from opening.
    return [];
  }
}

function createTaskId() {
  // crypto.randomUUID is available in modern browsers; keep a safe fallback.
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}


export function TodoApp() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft] = useState("");
  const [isReady, setIsReady] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load saved tasks only in the browser to avoid server/client hydration mismatch.
  useEffect(() => {
    // Defer hydration to the next frame so the server and first client render match.
    const frameId = window.requestAnimationFrame(() => {
      setTasks(readTasks());
      setIsReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  // Persist every change after the initial read has completed.
  useEffect(() => {
    if (!isReady) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // The list remains usable for the current session when storage is disabled.
    }
  }, [isReady, tasks]);

  const totalCount = tasks.length;
  const completedCount = tasks.filter((task) => task.completed).length;
  const activeCount = totalCount - completedCount;
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const visibleTasks = useMemo(() => {
    if (filter === "active") return tasks.filter((task) => !task.completed);
    if (filter === "completed") return tasks.filter((task) => task.completed);
    return tasks;
  }, [filter, tasks]);

  function handleAddTask(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;

    const newTask: Task = {
      id: createTaskId(),
      title,
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((currentTasks) => [newTask, ...currentTasks]);
    setDraft("");
    inputRef.current?.focus();
  }

  function handleToggleTask(taskId: string) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function handleDeleteTask(taskId: string) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
  }

  const navigationItems: { id: Filter; label: string; count: number; icon: typeof ListTodo }[] = [
    { id: "all", label: "Все задачи", count: totalCount, icon: ListTodo },
    { id: "active", label: "В работе", count: activeCount, icon: Circle },
    { id: "completed", label: "Выполнено", count: completedCount, icon: CircleCheck },
  ];

  return (
    <div className="min-h-screen w-full min-w-[320px] overflow-x-clip bg-background" data-app-ready={isReady}>
      <a
        className="sr-only z-50 rounded-lg bg-white p-3 text-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        href="#main-content"
      >
        Перейти к задачам
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] flex-col border-r border-border/80 bg-white px-5 pb-5 pt-7 lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="flex size-10 items-center justify-center rounded-[14px] bg-primary text-white shadow-lg shadow-primary/20">
            <CheckCheck aria-hidden="true" className="size-[21px] stroke-[2.4]" />
          </div>
          <div>
            <p className="text-[17px] font-bold tracking-[-0.04em] text-slate-900">Daylist</p>
            <p className="mt-[-1px] text-[9px] font-bold tracking-[0.2em] text-slate-400">ИДИ К ЦЕЛИ</p>
          </div>
        </div>

        <div className="mt-10 px-2">
          <p className="mb-3 text-[10px] font-bold tracking-[0.16em] text-slate-400">РАБОЧЕЕ ПРОСТРАНСТВО</p>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-violet-100 text-primary">
              <Command aria-hidden="true" className="size-[17px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-700">Личное пространство</p>
              <p className="mt-0.5 text-[10px] text-slate-400">Мой список задач</p>
            </div>
            <ChevronRight aria-hidden="true" className="size-4 text-slate-300" />
          </div>
        </div>

        <nav aria-label="Разделы задач" className="mt-9">
          <p className="mb-3 px-2 text-[10px] font-bold tracking-[0.16em] text-slate-400">МОИ ЗАДАЧИ</p>
          <div className="space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const selected = filter === item.id;

              return (
                <button
                  aria-current={selected ? "page" : undefined}
                  className={cn(
                    "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium transition-colors",
                    selected
                      ? "bg-primary/[0.08] text-primary"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
                  )}
                  key={item.id}
                  onClick={() => setFilter(item.id)}
                  type="button"
                >
                  <Icon aria-hidden="true" className="size-[17px]" />
                  <span className="flex-1">{item.label}</span>
                  <span className={cn("text-[11px] tabular-nums", selected ? "text-primary/75" : "text-slate-400")}>
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="mt-auto rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex size-8 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
              <Sparkles aria-hidden="true" className="size-4" />
            </div>
            <span className="text-[11px] font-semibold tabular-nums text-primary">{progress}%</span>
          </div>
          <p className="mt-4 text-xs font-semibold text-slate-800">Хороший темп!</p>
          <p className="mt-1 text-[11px] leading-[1.55] text-slate-500">
            Маленькие шаги каждый день помогают двигаться к большим целям.
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/90">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-[10px] text-slate-400">{completedCount} из {totalCount} задач завершено</p>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 px-1">
          <div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-500">Я</div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-700">Мой аккаунт</p>
            <p className="text-[10px] text-slate-400">Локальный список</p>
          </div>
          <span aria-hidden="true" className="size-2 rounded-full bg-emerald-400" title="Сохранение включено" />
        </div>
      </aside>

      <main className="min-h-screen min-w-0 lg:pl-[258px]" id="main-content">
        <div className="mx-auto w-full min-w-0 max-w-[1120px] px-3.5 pb-10 pt-4 min-[380px]:px-4 sm:px-8 sm:pb-12 sm:pt-8 lg:px-12 lg:pt-10">
          <header className="mb-7 flex min-w-0 items-center justify-between gap-3 sm:mb-9 lg:mb-11">
            <div className="flex min-w-0 shrink-0 items-center gap-2 lg:hidden">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
                <CheckCheck aria-hidden="true" className="size-5" />
              </div>
              <span className="text-base font-bold tracking-[-0.04em] text-slate-900">Daylist</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-[11px] font-bold tracking-[0.16em] text-slate-400">ЛИЧНОЕ ПРОСТРАНСТВО</p>
              <p className="mt-1 text-xs text-slate-500">Ваши планы — в порядке</p>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2 rounded-full border border-border bg-white px-2.5 py-1.5 shadow-sm shadow-slate-200/20" title="Автосохранение включено">
              <span aria-hidden="true" className="size-2 rounded-full bg-emerald-400" />
              <span aria-hidden="true" className="hidden whitespace-nowrap text-[11px] font-medium text-slate-500 min-[380px]:inline">Автосохранение включено</span>
              <span className="sr-only">Автосохранение включено</span>
            </div>
          </header>

          <section aria-labelledby="page-title">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <Badge className="mb-3 max-w-full border-0 bg-primary/[0.08] px-2.5 py-1.5 text-[9px] uppercase tracking-[0.1em] min-[380px]:mb-4 sm:px-3 sm:text-[10px] sm:tracking-[0.12em]">
                  <Sparkles aria-hidden="true" className="size-3" />
                  Пространство для фокуса
                </Badge>
                <h1 className="text-[28px] font-bold tracking-[-0.055em] text-slate-900 min-[380px]:text-[32px] sm:text-[38px]" id="page-title">
                  Мои задачи<span className="text-primary">.</span>
                </h1>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Соберите все важное в одном месте и двигайтесь к цели шаг за шагом.
                </p>
              </div>
              <div className="hidden items-center gap-2 pb-1 text-xs text-slate-400 sm:flex">
                <span className="flex size-7 items-center justify-center rounded-lg bg-white text-primary shadow-sm ring-1 ring-border">
                  <ClipboardList aria-hidden="true" className="size-4" />
                </span>
                <span>Ваш личный планировщик</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 min-[380px]:gap-2.5 sm:mt-8 sm:gap-4">
              <StatCard label="Всего задач" value={totalCount} icon="all" hint="В вашем списке" />
              <StatCard label="В процессе" value={activeCount} icon="active" hint="Еще предстоит" />
              <StatCard label="Выполнено" value={completedCount} icon="done" hint="Отличная работа" />
            </div>
          </section>

          <section aria-labelledby="add-task-title" className="mt-8">
            <Card className="min-w-0 overflow-hidden border-white shadow-[0_8px_32px_rgba(35,42,75,0.045)]">
              <div className="flex min-w-0 items-center gap-2.5 border-b border-border/70 px-3.5 py-3.5 min-[380px]:gap-3 min-[380px]:px-5 min-[380px]:py-4 sm:px-6">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/[0.09] text-primary">
                  <Plus aria-hidden="true" className="size-[18px]" />
                </div>
                <div>
                  <h2 className="text-[13px] font-semibold text-slate-800" id="add-task-title">Новая задача</h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">Запишите то, что важно не забыть</p>
                </div>
              </div>
              <form className="flex min-w-0 flex-col gap-3 p-3.5 min-[380px]:p-4 sm:flex-row sm:items-center sm:p-5" onSubmit={handleAddTask}>
                <Input
                  aria-label="Новая задача"
                  autoComplete="off"
                  className="h-11 min-w-0 flex-1 border-transparent bg-slate-50/80 shadow-none focus:border-primary focus:bg-white sm:h-12"
                  maxLength={160}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Например, подготовить презентацию..."
                  ref={inputRef}
                  value={draft}
                />
                <Button className="h-11 w-full px-4 text-xs min-[380px]:text-sm sm:h-12 sm:px-5" disabled={!draft.trim()} type="submit">
                  <Plus aria-hidden="true" className="size-4" />
                  Добавить задачу
                </Button>
              </form>
              <div className="flex flex-wrap items-center gap-2 px-3.5 pb-4 text-[9px] leading-4 text-slate-400 min-[380px]:px-5 sm:px-6 sm:text-[10px]">
                <Command aria-hidden="true" className="size-3" />
                <span>Нажмите Enter, чтобы быстро добавить задачу</span>
              </div>
            </Card>
          </section>

          <section aria-labelledby="tasks-heading" className="mt-8">
            <Card className="min-w-0 overflow-hidden border-white shadow-[0_8px_32px_rgba(35,42,75,0.045)]">
              <div className="flex min-w-0 flex-col gap-3.5 border-b border-border px-3.5 py-4 min-[380px]:px-5 min-[380px]:py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-bold tracking-tight text-slate-900" id="tasks-heading">Список задач</h2>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-500">
                      {visibleTasks.length}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Держите фокус на том, что действительно важно</p>
                </div>

                <div aria-label="Фильтр задач" className="flex w-full min-w-0 rounded-xl bg-slate-100/80 p-1 sm:w-auto" role="tablist">
                  {(
                    [
                      { id: "all", label: "Все", count: totalCount },
                      { id: "active", label: "Активные", count: activeCount },
                      { id: "completed", label: "Выполненные", count: completedCount },
                    ] as const
                  ).map((item) => (
                    <button
                      aria-label={item.label}
                      aria-selected={filter === item.id}
                      className={cn(
                        "flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-semibold transition-all min-[380px]:gap-1.5 min-[380px]:px-2.5 sm:min-h-8 sm:flex-none sm:px-3 sm:text-[11px]",
                        filter === item.id
                          ? "bg-white text-primary shadow-sm"
                          : "text-slate-500 hover:text-slate-800",
                      )}
                      key={item.id}
                      onClick={() => setFilter(item.id)}
                      role="tab"
                      type="button"
                    >
                      <span className="sm:hidden">{item.id === "completed" ? "Готово" : item.id === "active" ? "В работе" : "Все"}</span>
                      <span className="hidden sm:inline">{item.label}</span>
                      <span className={cn("text-[9px] tabular-nums min-[380px]:text-[10px]", filter === item.id ? "text-primary/70" : "text-slate-400")}>
                        {item.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {!isReady ? (
                <div aria-label="Загрузка задач" className="space-y-3 p-6" role="status">
                  <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : visibleTasks.length > 0 ? (
                <ul className="divide-y divide-border/80" data-testid="task-list">
                  {visibleTasks.map((task) => (
                    <li className="group flex min-w-0 items-center gap-2.5 px-3.5 py-3.5 transition-colors hover:bg-slate-50/65 min-[380px]:gap-3 min-[380px]:px-5 min-[380px]:py-4 sm:gap-4 sm:px-6" key={task.id}>
                      <Checkbox
                        checked={task.completed}
                        label={task.completed ? `Вернуть задачу «${task.title}» в активные` : `Отметить задачу «${task.title}» выполненной`}
                        onCheckedChange={() => handleToggleTask(task.id)}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "break-words text-[13px] font-medium leading-5 transition-colors [overflow-wrap:anywhere]",
                            task.completed ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700",
                          )}
                        >
                          {task.title}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                          {task.completed ? (
                            <><Check aria-hidden="true" className="size-3 text-emerald-500" /> Выполнено</>
                          ) : (
                            <><Circle aria-hidden="true" className="size-2.5" /> В списке задач</>
                          )}
                        </p>
                      </div>
                      <Button
                        aria-label={`Удалить задачу: ${task.title}`}
                        className="size-9 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        onClick={() => handleDeleteTask(task.id)}
                        size="icon"
                        variant="ghost"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState filter={filter} onAddTask={() => inputRef.current?.focus()} totalCount={totalCount} />
              )}

              <div className="flex flex-col gap-2 border-t border-border/80 bg-slate-50/45 px-3.5 py-3.5 text-[9px] leading-4 text-slate-400 min-[380px]:px-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-[10px]">
                <span>{activeCount} активных · {completedCount} выполнено</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-400" />
                  Изменения сохраняются автоматически
                </span>
              </div>
            </Card>
          </section>

          <footer className="mt-7 flex flex-col items-center justify-between gap-2 text-[10px] text-slate-400 sm:flex-row">
            <span>Daylist · Пространство для ваших планов</span>
            <span className="inline-flex items-center gap-1">Сделано, чтобы было проще <ArrowUpRight aria-hidden="true" className="size-3" /></span>
          </footer>
        </div>
      </main>
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: number;
  icon: "all" | "active" | "done";
  hint: string;
};

function StatCard({ label, value, icon, hint }: StatCardProps) {
  const Icon = icon === "all" ? ListTodo : icon === "active" ? Circle : CircleCheck;
  const iconClass = icon === "done" ? "bg-emerald-50 text-emerald-600" : icon === "active" ? "bg-amber-50 text-amber-600" : "bg-violet-50 text-primary";

  return (
    <Card className="min-w-0 border-white px-2.5 py-3 shadow-[0_4px_20px_rgba(35,42,75,0.035)] min-[380px]:px-3.5 min-[380px]:py-4 sm:px-5 sm:py-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[9px] font-medium leading-3.5 text-slate-500 min-[380px]:text-[10px] sm:text-xs">{label}</p>
        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-lg max-[359px]:hidden min-[380px]:size-7 sm:size-8", iconClass)}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className="mt-1.5 text-[22px] font-bold tracking-[-0.05em] text-slate-900 min-[380px]:text-[25px] sm:mt-3 sm:text-[29px]" data-testid={`stat-${icon}`}>
        {value}
      </p>
      <p className="mt-0.5 hidden text-[10px] text-slate-400 sm:block">{hint}</p>
    </Card>
  );
}

type EmptyStateProps = {
  filter: Filter;
  totalCount: number;
  onAddTask: () => void;
};

function EmptyState({ filter, totalCount, onAddTask }: EmptyStateProps) {
  const isAllEmpty = totalCount === 0 && filter === "all";
  const title = isAllEmpty
    ? "Пока здесь пусто"
    : filter === "active"
      ? "Все задачи выполнены"
      : filter === "completed"
        ? "Завершенных задач пока нет"
        : "Задачи не найдены";
  const description = isAllEmpty
    ? "Добавьте первую задачу — и пусть важные дела больше не теряются."
    : filter === "active"
      ? "Можно выдохнуть: на данный момент активных задач нет."
      : filter === "completed"
        ? "Отмечайте задачи галочкой, когда закончите их выполнять."
        : "Попробуйте выбрать другой фильтр.";

  return (
    <div className="flex min-h-[245px] flex-col items-center justify-center px-6 py-10 text-center">
      <div className="relative mb-4 flex size-[62px] items-center justify-center rounded-[20px] bg-gradient-to-br from-violet-50 to-indigo-50 text-primary">
        {isAllEmpty ? <ClipboardList aria-hidden="true" className="size-7" /> : <CheckCheck aria-hidden="true" className="size-7" />}
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-emerald-400" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1.5 max-w-xs text-xs leading-5 text-slate-400">{description}</p>
      {isAllEmpty && (
        <Button className="mt-5 h-9" onClick={onAddTask} size="sm">
          <Plus aria-hidden="true" className="size-3.5" />
          Добавить первую задачу
        </Button>
      )}
    </div>
  );
}
