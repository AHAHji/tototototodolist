import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

const shortcuts = [
  ['Enter', 'Add a task or save an edit'],
  ['Escape', 'Cancel editing or clear search'],
  ['/', 'Open task search'],
  ['⌘ / Ctrl + K', 'Open task search'],
  ['S', 'Open settings'],
  ['⌘ / Ctrl + ,', 'Open settings'],
  ['?', 'Show keyboard shortcuts'],
];

export default function ShortcutsModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="shortcuts-overlay"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.section
            className="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            initial={{ opacity: 0, y: 12, scale: .98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: .98 }}
          >
            <header>
              <div>
                <span className="settings-kicker">MOVE WITH INTENTION</span>
                <h2 id="shortcuts-title">Keyboard shortcuts</h2>
              </div>
              <button type="button" className="settings-close" onClick={onClose} aria-label="Close shortcuts">
                <X size={19} />
              </button>
            </header>
            <dl>
              {shortcuts.map(([key, description]) => (
                <div className="shortcut-row" key={key}>
                  <dt><kbd>{key}</kbd></dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
