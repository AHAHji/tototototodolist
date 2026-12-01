import { Plus, Sparkles } from 'lucide-react';

export default function QuickAddBar({
  value,
  onChange,
  onSubmit,
  inputRef,
  busy,
  disabled,
  error,
}) {
  return (
    <form className="composer" onSubmit={onSubmit}>
      <span className="composer-icon" aria-hidden="true"><Plus size={18} strokeWidth={1.8} /></span>
      <label className="sr-only" htmlFor="task-composer">Add a task to MyDayList</label>
      <input
        ref={inputRef}
        id="task-composer"
        autoComplete="off"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onChange('');
        }}
        placeholder={disabled ? 'Your list is full for today' : 'What would make today feel complete?'}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'composer-error' : undefined}
        disabled={busy || disabled}
      />
      <span className="composer-hint"><kbd>Enter</kbd><span>to add</span></span>
      <button type="submit" className="composer-submit" disabled={busy || disabled || !value.trim()}>
        <Sparkles size={14} strokeWidth={1.8} />
        <span>Add task</span>
      </button>
    </form>
  );
}
