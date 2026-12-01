import { motion } from 'framer-motion';
import { Search, Sparkles } from 'lucide-react';
import MyDayListLogo from './MyDayListLogo.jsx';

export default function EmptyState({ filter, search, total, onClearSearch, onAdd }) {
  if (search) {
    return (
      <motion.div className="empty-state" key="no-search-results" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
        <span className="empty-state-icon"><Search size={18} strokeWidth={1.75} /></span>
        <h3>No matching tasks</h3>
        <p>Try another phrase or clear your search.</p>
        <button type="button" className="empty-state-action" onClick={onClearSearch}>Clear search</button>
      </motion.div>
    );
  }

  if (filter === 'completed') {
    return (
      <motion.div className="empty-state" key="no-completed" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
        <span className="empty-state-icon"><Sparkles size={18} strokeWidth={1.75} /></span>
        <h3>Nothing completed just yet</h3>
        <p>Finished tasks will find their place here.</p>
      </motion.div>
    );
  }

  if (filter === 'pending' && total > 0) {
    return (
      <motion.div className="empty-state" key="active-clear" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
        <span className="empty-state-icon"><Sparkles size={18} strokeWidth={1.75} /></span>
        <h3>All clear</h3>
        <p>You’ve made it through your list. Enjoy the breathing room.</p>
      </motion.div>
    );
  }

  return (
    <motion.div className="empty-state empty-welcome" key="welcome" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
      <MyDayListLogo size={48} wordmark={false} />
      <h3>Your day is yours to shape.</h3>
      <p>Start with one small thing you’d love to finish today.</p>
      <button type="button" className="empty-state-action" onClick={onAdd}>Add your first task</button>
    </motion.div>
  );
}
