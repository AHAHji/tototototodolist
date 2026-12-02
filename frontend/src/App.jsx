import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import CelebrationBurst from './CelebrationBurst.jsx';
import EmptyState from './EmptyState.jsx';
import FilterBar from './FilterBar.jsx';
import HeroSection from './HeroSection.jsx';
import QuickAddBar from './QuickAddBar.jsx';
import SettingsDrawer from './SettingsDrawer.jsx';
import ShortcutsModal from './ShortcutsModal.jsx';
import SplashLoader from './SplashLoader.jsx';
import TaskItem from './TaskItem.jsx';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);
const IS_LOCAL_HOST = LOCAL_HOSTNAMES.has(window.location.hostname);
const BRIDGE_ORIGIN = 'http://localhost:8080';
const REMOTE_API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const API_ORIGIN = IS_LOCAL_HOST ? BRIDGE_ORIGIN : REMOTE_API_ORIGIN;
const API_URL = `${API_ORIGIN}/api/tasks`;
const USE_BROWSER_FALLBACK = !IS_LOCAL_HOST && !API_ORIGIN;
const SETTINGS_STORAGE_KEY = 'mydaylist-settings';
const DAILY_STORAGE_KEY = 'mydaylist-daily-progress';
const DEFAULT_SETTINGS = {
  theme: 'midnight',
  sound: false,
  moveCompletedBottom: true,
  celebration: true,
  dailyGoal: 5,
};

const STORAGE_KEY = 'mydaylist_fallback_tasks_v1';
function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks
    .filter((task) => task && typeof task === 'object' && !Array.isArray(task)
      && (typeof task.id === 'string' || (typeof task.id === 'number' && Number.isFinite(task.id))))
    .map((task) => ({
      id: task.id,
      title: task.title === undefined ? '' : String(task.title),
      done: task.done === undefined ? Boolean(task.completed) : Boolean(task.done),
    }));
}

function loadFallbackTasks() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? normalizeTasks(JSON.parse(stored)) : [];
  } catch {
    return [];
  }
}

function saveFallbackTasks(tasks) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeTasks(tasks)));
  } catch {}
}

function filterBy(tasks, filter) {
  if (filter === 'active' || filter === 'pending') return tasks.filter((task) => !task.done);
  if (filter === 'completed') return tasks.filter((task) => task.done);
  return tasks;
}

function parseMethod(options) {
  return options?.method ? String(options.method).toUpperCase() : 'GET';
}

function parseFilter(url) {
  return String(url.searchParams.get('filter') || 'all').toLowerCase();
}

function parseBody(options) {
  if (typeof options?.body !== 'string') return {};
  try {
    const body = JSON.parse(options.body);
    return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  } catch {
    return {};
  }
}

function newTitleFrom(body) {
  const raw = body.title || body.text;
  const title = raw ? String(raw).trim() : '';
  return title || 'Untitled task';
}

function applyPut(tasks, pathname, body) {
  const parts = pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  if (last === 'complete' || last === 'incomplete') {
    const id = parts[parts.length - 2];
    return tasks.map((task) => String(task.id) === String(id)
      ? { ...task, done: last === 'complete' }
      : task);
  }
  return tasks.map((task) => String(task.id) === String(last)
    ? { ...task, title: body.title === undefined ? task.title : String(body.title) }
    : task);
}

function applyDelete(tasks, pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  if (last === 'completed') return tasks.filter((task) => !task.done);
  return tasks.filter((task) => String(task.id) !== String(last));
}

function handleLocalFallback(path, options) {
  const method = parseMethod(options);
  const url = new URL(path, window.location.origin);
  const filter = parseFilter(url);
  let tasks = loadFallbackTasks();
  if (method === 'POST') {
    tasks = [...tasks, { id: Date.now(), title: newTitleFrom(parseBody(options)), done: false }];
  } else if (method === 'PUT') {
    tasks = applyPut(tasks, url.pathname, parseBody(options));
  } else if (method === 'DELETE') {
    tasks = applyDelete(tasks, url.pathname);
  }
  if (method !== 'GET') saveFallbackTasks(tasks);
  return filterBy(tasks, filter);
}

async function nextApi(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    let payload;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = new Error(payload?.error || `Task API request failed with status ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function api(path, options, onConnectionChange) {
  if (USE_BROWSER_FALLBACK) {
    onConnectionChange('fallback');
    return normalizeTasks(handleLocalFallback(path, options));
  }

  const filter = parseFilter(new URL(path, window.location.origin));
  try {
    const response = await nextApi(path, options);
    if (!Array.isArray(response)) throw new TypeError('Task API returned an unexpected response.');
    onConnectionChange(IS_LOCAL_HOST ? 'bridge' : 'service');
    return filterBy(normalizeTasks(response), filter);
  } catch (requestError) {
    if (IS_LOCAL_HOST) {
      if (Number.isInteger(requestError.status) && requestError.status < 500) {
        onConnectionChange('bridge');
        throw requestError;
      }
      onConnectionChange('offline');
      throw new Error(
        `C++ Bridge at ${BRIDGE_ORIGIN} is unavailable. Task changes cannot be saved until it is running. `
        + `Start it with "npm start" in the bridge folder. (${requestError.message})`
      );
    }

    onConnectionChange('fallback');
    return filterBy(normalizeTasks(handleLocalFallback(path, options)), filter);
  }
}
function getStoredValue(key, fallback) {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function getStoredJson(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function getSettings() {
  const stored = getStoredJson(SETTINGS_STORAGE_KEY, {});
  const saved = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
  const oldTheme = getStoredValue('mydaylist-theme', '');
  const savedTheme = saved.theme === 'light' ? 'nordic' : saved.theme;
  const theme = ['midnight', 'nordic', 'forest', 'amethyst'].includes(savedTheme)
    ? savedTheme
    : oldTheme === 'light' ? 'nordic' : DEFAULT_SETTINGS.theme;
  return {
    theme,
    sound: saved.sound === true,
    moveCompletedBottom: saved.moveCompletedBottom !== false,
    celebration: saved.celebration !== false,
    dailyGoal: Number.isInteger(saved.dailyGoal) && saved.dailyGoal >= 1 && saved.dailyGoal <= 100
      ? saved.dailyGoal
      : DEFAULT_SETTINGS.dailyGoal,
  };
}

function getDailyProgress() {
  const value = getStoredJson(DAILY_STORAGE_KEY, { counts: {}, completed: {}, achieved: [] });
  const rawCounts = value?.counts && typeof value.counts === 'object' && !Array.isArray(value.counts)
    ? value.counts
    : {};
  const rawCompleted = value?.completed && typeof value.completed === 'object' && !Array.isArray(value.completed)
    ? value.completed
    : {};
  return {
    counts: Object.fromEntries(
      Object.entries(rawCounts).filter(([, count]) => Number.isInteger(count) && count >= 0)
    ),
    completed: Object.fromEntries(
      Object.entries(rawCompleted).filter(([, tasks]) => Array.isArray(tasks)).map(([day, tasks]) => [day, tasks.filter((key) => typeof key === 'string')])
    ),
    achieved: Array.isArray(value?.achieved) ? value.achieved.filter((day) => typeof day === 'string') : [],
  };
}

function taskKey(task) {
  return `${task.id}\u0000${task.title}`;
}

function visibleForFilter(tasks, filter) {
  if (filter === 'pending') return tasks.filter((task) => !task.done);
  if (filter === 'completed') return tasks.filter((task) => task.done);
  return tasks;
}

function orderVisibleTasks(tasks, settings) {
  if (!settings.moveCompletedBottom) return tasks;
  return [...tasks].sort((a, b) => Number(a.done) - Number(b.done));
}

function addDailyCompletion(progress, goal, task) {
  const today = localDateKey();
  const completedToday = progress.completed[today] || [];
  const completedKey = taskKey(task);
  if (completedToday.includes(completedKey)) return progress;
  const count = (progress.counts[today] || 0) + 1;
  const counts = { ...progress.counts, [today]: count };
  const completed = { ...progress.completed, [today]: [...completedToday, completedKey] };
  const achieved = count >= goal && !progress.achieved.includes(today)
    ? [...progress.achieved, today].slice(-365)
    : progress.achieved;
  return { counts, completed, achieved };
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getStreakDays(achieved) {
  const days = new Set(achieved);
  const today = new Date();
  const todayKey = localDateKey(today);
  if (!days.has(todayKey)) today.setDate(today.getDate() - 1);
  let streak = 0;
  while (days.has(localDateKey(today))) {
    streak += 1;
    today.setDate(today.getDate() - 1);
  }
  return streak;
}

function playCompletionChime() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return false;
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(660, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + .12);
  gain.gain.setValueAtTime(.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.045, context.currentTime + .018);
  gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .22);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + .24);
  oscillator.onended = () => void context.close();
  return true;
}

function TaskSkeleton() {
  return (
    <div className="task-skeleton" role="status" aria-label="Loading tasks from the C++ engine">
      {[0, 1, 2].map((item) => (
        <div className="skeleton-row" key={item}>
          <span className="skeleton-check" />
          <span className="skeleton-copy">
            <span className="skeleton-title" />
            <span className="skeleton-meta" />
          </span>
          <span className="skeleton-actions" />
        </div>
      ))}
    </div>
  );
}

function DayCompleteBanner() {
  return (
    <motion.aside
      className="day-complete-banner"
      initial={{ opacity: 0, y: 8, scale: .99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      role="status"
    >
      <span className="day-complete-mark"><Check size={17} strokeWidth={1.8} /></span>
      <span className="day-complete-copy">
        <strong>Day Complete</strong>
        <span>Everything on your list is done. Take a moment to enjoy it.</span>
      </span>
      <span className="day-complete-sun" aria-hidden="true">✦</span>
    </motion.aside>
  );
}

function ErrorToast({ message, onDismiss }) {
  return (
    <motion.div
      className="error-toast"
      role="alert"
      initial={{ opacity: 0, y: 12, scale: .98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 7, scale: .98 }}
    >
      <span className="toast-mark">!</span>
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification"><X size={14} /></button>
    </motion.div>
  );
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [visibleTasks, setVisibleTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [connectionMode, setConnectionMode] = useState(USE_BROWSER_FALLBACK ? 'fallback' : 'checking');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [settings, setSettings] = useState(getSettings);
  const [dailyProgress, setDailyProgress] = useState(getDailyProgress);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const addInput = useRef(null);
  const searchInput = useRef(null);
  const celebrationTimer = useRef(null);

  const completedCount = tasks.filter((task) => task.done).length;
  const remainingCount = tasks.length - completedCount;
  const completionPercent = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const counts = { all: tasks.length, pending: remainingCount, completed: completedCount };
  const todayKey = localDateKey();
  const dailyCompleted = dailyProgress.counts[todayKey] || 0;
  const dailyGoalPercent = Math.min(100, Math.round((dailyCompleted / settings.dailyGoal) * 100));
  const dailyStreak = getStreakDays(dailyProgress.achieved);
  const matchingTasks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return visibleTasks.filter((task) => !query || task.title.toLocaleLowerCase().includes(query));
  }, [search, visibleTasks]);
  const orderedListTasks = orderVisibleTasks(matchingTasks, settings);
  const allComplete = tasks.length > 0 && remainingCount === 0;

  const finishSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    void loadTasks('all');
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      setToast('Your preferences could not be saved in this browser.');
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(dailyProgress));
    } catch {
      setToast('Daily goal progress could not be saved in this browser.');
    }
  }, [dailyProgress]);

  useEffect(() => {
    if (dailyCompleted < settings.dailyGoal) return;
    setDailyProgress((progress) => progress.achieved.includes(todayKey)
      ? progress
      : { ...progress, achieved: [...progress.achieved, todayKey].slice(-365) });
  }, [dailyCompleted, settings.dailyGoal, todayKey]);

  useEffect(() => {
    if (!showSplash && window.matchMedia('(pointer: fine)').matches) addInput.current?.focus();
  }, [showSplash]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => () => window.clearTimeout(celebrationTimer.current), []);

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      const typing = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      const commandSearch = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const commandSettings = (event.metaKey || event.ctrlKey) && event.key === ',';

      if (commandSearch || (event.key === '/' && !typing)) {
        event.preventDefault();
        searchInput.current?.focus();
      }
      if (commandSettings || (!typing && event.key.toLowerCase() === 's')) {
        event.preventDefault();
        setSettingsOpen(true);
      }
      if (!typing && event.key === '?') {
        event.preventDefault();
        setShortcutsOpen(true);
      }
      if (event.key === 'Escape' && document.activeElement === searchInput.current) {
        setSearch('');
        searchInput.current?.blur();
      }
      if (event.key === 'Escape') {
        setSettingsOpen(false);
        setShortcutsOpen(false);
      }
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    const query = search.trim();
    if (!query) return undefined;

    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        // The C++ CLI has status filters but no text-search option; refresh its list before narrowing titles.
        const result = await api(`${API_URL}?filter=${filter}`, undefined, setConnectionMode);
        if (current) {
          setVisibleTasks(orderVisibleTasks(result, settings));
        }
      } catch (requestError) {
        if (current) {
          setToast(requestError.message);
        }
      }
    }, 140);

    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [filter, search, settings]);

  async function loadTasks(selectedFilter = filter) {
    setError('');
    try {
      const [all, shown] = await Promise.all([
        api(API_URL, undefined, setConnectionMode),
        api(`${API_URL}?filter=${selectedFilter}`, undefined, setConnectionMode),
      ]);
      setTasks(all);
      setVisibleTasks(orderVisibleTasks(shown, settings));
    } catch (requestError) {
      setError(requestError.message);
      setToast(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function runAction(action, optimisticTasks, options = {}) {
    if (busy) return false;
    const previousTasks = tasks;
    const previousVisibleTasks = visibleTasks;
    const previousDailyProgress = dailyProgress;
    const nextTasks = typeof optimisticTasks === 'function' ? optimisticTasks(tasks) : tasks;
    setTasks(nextTasks);
    setVisibleTasks(orderVisibleTasks(visibleForFilter(nextTasks, filter), settings));
    if (options.dailyIncrement) {
      setDailyProgress((progress) => addDailyCompletion(progress, settings.dailyGoal, options.dailyIncrement));
    }

    setBusy(true);
    setError('');
    try {
      const updatedTasks = await action();
      setTasks(updatedTasks);
      setVisibleTasks(orderVisibleTasks(visibleForFilter(updatedTasks, filter), settings));
      if (options.playChime && settings.sound) {
        try {
          if (!playCompletionChime()) setToast('Audio feedback is unavailable in this browser.');
        } catch {
          setToast('Audio feedback could not be played in this browser.');
        }
      }
      if (options.celebrate && settings.celebration && updatedTasks.length && updatedTasks.every((task) => task.done)) {
        setCelebrate(true);
        window.clearTimeout(celebrationTimer.current);
        celebrationTimer.current = window.setTimeout(() => setCelebrate(false), 1000);
      }
      return true;
    } catch (requestError) {
      setTasks(previousTasks);
      setVisibleTasks(previousVisibleTasks);
      if (options.dailyIncrement) setDailyProgress(previousDailyProgress);
      setError(requestError.message);
      setToast(requestError.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addTask(event) {
    event.preventDefault();
    const title = newTitle.replace(/[\r\n]+/g, ' ').trim();
    if (!title) {
      const message = 'Add a task title before saving.';
      setError(message);
      setToast(message);
      addInput.current?.focus();
      return;
    }

    const succeeded = await runAction(
      () => api(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      }, setConnectionMode),
      (current) => [...current, { id: -Date.now(), done: false, title }]
    );
    if (succeeded) setNewTitle('');
  }

  async function toggleTask(task) {
    const done = !task.done;
    await runAction(
      () => api(`${API_URL}/${task.id}/${done ? 'complete' : 'incomplete'}`, { method: 'PUT' }, setConnectionMode),
      (current) => current.map((item) => item.id === task.id ? { ...item, done } : item),
      { dailyIncrement: done ? task : null, playChime: done, celebrate: done }
    );
  }

  async function removeTask(task) {
    await runAction(
      () => api(`${API_URL}/${task.id}`, { method: 'DELETE' }, setConnectionMode),
      (current) => current.filter((item) => item.id !== task.id)
    );
  }

  async function clearCompleted() {
    await runAction(
      () => api(`${API_URL}/completed`, { method: 'DELETE' }, setConnectionMode),
      (current) => current.filter((task) => !task.done)
    );
  }

  async function saveEdit(id, title) {
    return runAction(
      () =>
        api(`${API_URL}/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title }),
        }, setConnectionMode),
      (current) => current.map((task) => task.id === id ? { ...task, title } : task)
    );
  }

  async function selectFilter(nextFilter) {
    if (nextFilter === filter) return;
    setFilter(nextFilter);
    setError('');
    setLoading(true);
    try {
      const result = await api(`${API_URL}?filter=${nextFilter}`, undefined, setConnectionMode);
      setVisibleTasks(orderVisibleTasks(result, settings));
    } catch (requestError) {
      setError(requestError.message);
      setToast(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function changeSetting(name, value) {
    setSettings((current) => ({ ...current, [name]: value }));
  }

  function replayIntro() {
    setSettingsOpen(false);
    setShowSplash(true);
  }

  async function copyListAsMarkdown() {
    const markdown = tasks.map((task) => `- [${task.done ? 'x' : ' '}] ${task.title}`).join('\n');
    try {
      await navigator.clipboard.writeText(markdown);
      setToast('Task list copied as Markdown.');
    } catch {
      setToast('Could not access the clipboard. Check your browser permissions.');
    }
  }

  function exportTasksJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `mydaylist-${localDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setToast('Task list exported as JSON.');
  }

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: 'tween', duration: .15, ease: 'easeOut' }}
    >
    <div className={`app-shell myday-theme-${settings.theme}`}>
      <motion.main
        className={`myday-main ${showSplash ? 'is-splashing' : ''}`}
        aria-hidden={showSplash}
        initial={false}
        animate={showSplash ? { opacity: 0, y: 5 } : { opacity: 1, y: 0 }}
        transition={{ duration: .32, ease: 'easeOut' }}
      >
        <HeroSection
          total={tasks.length}
          completed={completedCount}
          remaining={remainingCount}
          progress={completionPercent}
          connectionMode={connectionMode}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <section className="task-workspace" aria-label="MyDayList tasks">
          <div className="workspace-heading">
            <div>
              <span className="workspace-eyebrow">YOUR DAY, IN GOOD HANDS</span>
              <h2>Today’s list <span className="task-total">{tasks.length}</span></h2>
              <div className="daily-goal">
                <div className="daily-goal-label">
                  <span>Daily goal</span>
                  <strong>{dailyCompleted} / {settings.dailyGoal} tasks</strong>
                  <span className="daily-streak">{dailyStreak} day streak</span>
                </div>
                <div className="daily-goal-track" role="progressbar" aria-label="Daily goal progress" aria-valuenow={dailyCompleted} aria-valuemin="0" aria-valuemax={settings.dailyGoal}>
                  <span style={{ width: `${dailyGoalPercent}%` }} />
                </div>
              </div>
            </div>
            <span className="task-limit">{tasks.length} <span>/ 100</span></span>
          </div>

          <QuickAddBar
            value={newTitle}
            onChange={setNewTitle}
            onSubmit={addTask}
            inputRef={addInput}
            busy={busy}
            disabled={tasks.length >= 100}
            error={error}
          />

          {error && (
            <div className="inline-error" role="alert" id="composer-error">
              <span>{error}</span>
              <button type="button" onClick={() => void loadTasks(filter)}>Retry</button>
            </div>
          )}

          {allComplete && <DayCompleteBanner />}

          <FilterBar
            value={search}
            onChange={setSearch}
            filter={filter}
            onFilterChange={(value) => void selectFilter(value)}
            counts={counts}
            searchRef={searchInput}
            busy={busy}
          />

          <div className="task-list" aria-live="polite" aria-busy={loading || busy}>
            {loading ? (
              <TaskSkeleton />
            ) : orderedListTasks.length ? (
              <AnimatePresence mode="sync" initial={false}>
                {orderedListTasks.map((task) => (
                  <TaskItem
                    key={`${task.id}-${task.title}`}
                    task={task}
                    busy={busy}
                    showTaskIds={task.id > 0}
                    onToggle={toggleTask}
                    onEdit={saveEdit}
                    onDelete={removeTask}
                  />
                ))}
              </AnimatePresence>
            ) : (
              <EmptyState
                filter={filter}
                search={search}
                total={tasks.length}
                onClearSearch={() => setSearch('')}
                onAdd={() => addInput.current?.focus()}
              />
            )}
          </div>

          <footer className="workspace-footer">
            <span>{remainingCount ? <><strong>{remainingCount}</strong> {remainingCount === 1 ? 'task' : 'tasks'} left for today</> : tasks.length ? 'Your day is complete.' : 'Make today your own.'}</span>
            {completedCount > 0 && (
              <button type="button" className="clear-completed" onClick={() => void clearCompleted()} disabled={busy}>
                Clear completed
              </button>
            )}
          </footer>
        </section>

        <footer className="app-footer">
          <span>Little by little, a day well lived.</span>
          <span><kbd>Ctrl/⌘ K</kbd> or <kbd>/</kbd> to search</span>
        </footer>
      </motion.main>

      {celebrate && <CelebrationBurst />}

      <AnimatePresence>
        {showSplash && <SplashLoader key="splash" onComplete={finishSplash} />}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <ErrorToast key={toast} message={toast} onDismiss={() => setToast('')} />}
      </AnimatePresence>
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSettingsChange={changeSetting}
        onReplayIntro={replayIntro}
        onShowShortcuts={() => {
          setSettingsOpen(false);
          setShortcutsOpen(true);
        }}
        onCopyMarkdown={() => void copyListAsMarkdown()}
        onExportJson={exportTasksJson}
      />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
    </MotionConfig>
  );
}
