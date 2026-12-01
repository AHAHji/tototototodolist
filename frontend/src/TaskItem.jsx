import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Pencil, Trash2, X } from 'lucide-react';

const spring = { type: 'spring', stiffness: 420, damping: 32, mass: .8 };

function Checkmark({ checked, reducedMotion }) {
  return (
    <span className={`task-checkmark ${checked ? 'is-checked' : ''}`}>
      <AnimatePresence mode="wait" initial={false}>
        {checked ? (
          <motion.svg
            key="check"
            viewBox="0 0 20 20"
            className="checkmark-svg"
            initial={reducedMotion ? false : { scale: .72, opacity: 0 }}
            animate={reducedMotion ? { scale: 1, opacity: 1 } : { scale: [.72, 1.12, 1], opacity: 1 }}
            exit={{ scale: .72, opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : { scale: { type: 'spring', stiffness: 520, damping: 19 }, opacity: { duration: .12 } }}
            aria-hidden="true"
          >
            <motion.path
              d="m5 10.3 3.2 3.1L15.2 6.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reducedMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={reducedMotion ? { duration: 0 } : { duration: .15, ease: 'easeOut' }}
            />
          </motion.svg>
        ) : (
          <motion.span
            key="empty"
            className="checkmark-dot"
            initial={reducedMotion ? false : { scale: .6 }}
            animate={{ scale: 1 }}
            exit={{ scale: .6 }}
            transition={reducedMotion ? { duration: 0 } : spring}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </span>
  );
}

export default function TaskItem({
  task,
  busy,
  showTaskIds = true,
  animationSpeed = 'snappy',
  onToggle,
  onEdit,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const [validationError, setValidationError] = useState('');
  const inputRef = useRef(null);
  const reducedMotion = useReducedMotion() || animationSpeed === 'reduced';
  const rowTransition = animationSpeed === 'snappy'
    ? { duration: .15, ease: 'easeOut' }
    : spring;

  useEffect(() => setDraft(task.title), [task.title]);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  async function saveEdit() {
    const title = draft.replace(/[\r\n]+/g, ' ').trim();
    if (!title) {
      setValidationError('A task title can’t be empty.');
      inputRef.current?.focus();
      return;
    }
    if (title === task.title) {
      setEditing(false);
      setValidationError('');
      return;
    }
    if (await onEdit(task.id, title)) {
      setEditing(false);
      setValidationError('');
    }
  }

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 8, scale: .99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, scale: .98 }}
      transition={reducedMotion ? { duration: 0 } : rowTransition}
      className={`task-row ${task.done ? 'task-is-done' : ''}`}
    >
      <button
        type="button"
        className="task-complete-button"
        onClick={() => onToggle(task)}
        disabled={busy}
        aria-label={task.done ? `Mark ${task.title} as active` : `Complete ${task.title}`}
        aria-pressed={task.done}
      >
        <Checkmark checked={task.done} reducedMotion={reducedMotion} />
      </button>

      {editing ? (
        <div className="task-edit-wrap">
          <input
            ref={inputRef}
            className="task-edit-input"
            value={draft}
            aria-label={`Edit ${task.title}`}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? `task-edit-error-${task.id}` : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              setValidationError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void saveEdit();
              if (event.key === 'Escape') {
                setDraft(task.title);
                setValidationError('');
                setEditing(false);
              }
            }}
          />
          {validationError && (
            <span className="task-validation" id={`task-edit-error-${task.id}`}>
              {validationError}
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="task-copy"
          title="Double-click to edit"
          aria-label={`Task: ${task.title}. Double-click to edit.`}
          onDoubleClick={() => setEditing(true)}
        >
          <span className="task-title">{task.title}</span>
          <span className="task-meta-line">
            {showTaskIds && task.id > 0 && <span className="task-meta">TASK {String(task.id).padStart(2, '0')}</span>}
          </span>
        </button>
      )}

      <div className="task-actions">
        {editing ? (
          <>
            <button type="button" className="task-action action-save" onClick={() => void saveEdit()} disabled={busy} aria-label="Save task">
              <Check size={15} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="task-action"
              onClick={() => {
                setDraft(task.title);
                setValidationError('');
                setEditing(false);
              }}
              aria-label="Cancel editing"
            >
              <X size={15} strokeWidth={1.75} />
            </button>
          </>
        ) : (
          <>
            <button type="button" className="task-action" onClick={() => setEditing(true)} disabled={busy} aria-label={`Edit ${task.title}`}>
              <Pencil size={14} strokeWidth={1.75} />
            </button>
            <button type="button" className="task-action action-delete" onClick={() => onDelete(task)} disabled={busy} aria-label={`Delete ${task.title}`}>
              <Trash2 size={14} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>
    </motion.article>
  );
}
