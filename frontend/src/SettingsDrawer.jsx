import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  Download,
  Keyboard,
  Palette,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

const themes = [
  { id: 'midnight', name: 'Midnight Indigo & Cyan', description: 'Obsidian · electric cyan', color: 'theme-swatch-midnight' },
  { id: 'nordic', name: 'Nordic Frost Light', description: 'Cool white · cobalt', color: 'theme-swatch-nordic' },
  { id: 'forest', name: 'Emerald Forest', description: 'Pine · mint', color: 'theme-swatch-forest' },
  { id: 'amethyst', name: 'Royal Amethyst', description: 'Violet · rose', color: 'theme-swatch-amethyst' },
];

function SettingSwitch({ label, description, checked, onChange, icon: Icon }) {
  return (
    <label className="settings-switch-row">
      <span className="settings-switch-copy">
        {Icon && <Icon size={16} aria-hidden="true" />}
        <span>
          <strong>{label}</strong>
          {description && <small>{description}</small>}
        </span>
      </span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

export default function SettingsDrawer({
  open,
  onClose,
  settings,
  onSettingsChange,
  onReplayIntro,
  onShowShortcuts,
  onCopyMarkdown,
  onExportJson,
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            className="settings-backdrop"
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            className="settings-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          >
            <header className="settings-header">
              <div>
                <span className="settings-kicker">PERSONALIZE YOUR SPACE</span>
                <h2 id="settings-title">Settings</h2>
              </div>
              <button type="button" className="settings-close" onClick={onClose} aria-label="Close settings">
                <X size={19} />
              </button>
            </header>

            <div className="settings-content">
              <section className="settings-section">
                <h3><Palette size={16} /> Appearance</h3>
                <div className="theme-grid" role="group" aria-label="Color themes">
                  {themes.map((theme) => (
                    <button
                      type="button"
                      key={theme.id}
                      className={`theme-option ${settings.theme === theme.id ? 'is-selected' : ''}`}
                      aria-pressed={settings.theme === theme.id}
                      onClick={() => onSettingsChange('theme', theme.id)}
                    >
                      <span className={`theme-swatch ${theme.color}`} aria-hidden="true" />
                      <span className="theme-option-copy">
                        <strong>{theme.name}</strong>
                        <small>{theme.description}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="settings-section">
                <h3><Sparkles size={16} /> Task behavior</h3>
                <SettingSwitch
                  label="Completion sound effects"
                  description="Play a soft synthesized chime when you finish a task."
                  checked={settings.sound}
                  onChange={(value) => onSettingsChange('sound', value)}
                  icon={Volume2}
                />
                <SettingSwitch
                  label="Auto-move completed tasks to bottom"
                  checked={settings.moveCompletedBottom}
                  onChange={(value) => onSettingsChange('moveCompletedBottom', value)}
                />
                <SettingSwitch
                  label="100% Completion Celebration"
                  description="Celebrate when every task is complete."
                  checked={settings.celebration}
                  onChange={(value) => onSettingsChange('celebration', value)}
                  icon={Sparkles}
                />
                <label className="settings-goal">
                  <span><strong>Daily task goal</strong><small>Tasks to finish each day</small></span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={settings.dailyGoal}
                    onChange={(event) => {
                      const goal = Number(event.target.value);
                      if (Number.isInteger(goal) && goal >= 1 && goal <= 100) onSettingsChange('dailyGoal', goal);
                    }}
                  />
                </label>
              </section>

              <section className="settings-section">
                <h3><Sparkles size={16} /> Quick tools</h3>
                <div className="settings-tools">
                  <button type="button" onClick={onReplayIntro}><RotateCcw size={16} /> Replay intro animation</button>
                  <button type="button" onClick={onShowShortcuts}><Keyboard size={16} /> Keyboard shortcuts</button>
                  <button type="button" onClick={onCopyMarkdown}><Copy size={16} /> Copy list as Markdown</button>
                  <button type="button" onClick={onExportJson}><Download size={16} /> Export tasks as JSON</button>
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
