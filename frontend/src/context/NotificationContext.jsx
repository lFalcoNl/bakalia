import React, {
  createContext,
  useState,
  useContext,
  useCallback,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifs, setNotifs] = useState([]);

  const removeNotification = useCallback((id) => {
    setNotifs((prev) => {
      const notif = prev.find(n => n.id === id);
      if (notif?.timeoutId) clearTimeout(notif.timeoutId);
      return prev.filter(n => n.id !== id);
    });
  }, []);

  const addNotification = useCallback((msg) => {
    setNotifs((prev) => {
      if (prev.some(n => n.msg === msg)) return prev;

      const id = Date.now();
      const timeoutId = setTimeout(() => removeNotification(id), 5000);
      return [...prev, { id, msg, timeoutId }];
    });
  }, [removeNotification]);

  return (
    <NotificationContext.Provider value={{ addNotification }}>
      {children}

      {/* Toasts: bottom centre above the tab bar on phones, bottom right on
          desktop. Swipe down (or tap ×) to dismiss. Newest sits at the bottom. */}
      <div
        className="fixed inset-x-0 bottom-[var(--tabbar-clearance)] lg:bottom-6 lg:left-auto lg:right-6 z-[80] flex flex-col items-center lg:items-end gap-2 px-3 lg:px-0 pointer-events-none print:hidden"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {notifs.map(n => (
            <motion.div
              key={n.id}
              layout
              role="alert"
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.1, bottom: 0.6 }}
              onDragEnd={(_, info) => { if (info.offset.y > 24) removeNotification(n.id) }}
              initial={{ opacity: 0, y: 32, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 480, damping: 34 }}
              className="pointer-events-auto w-full max-w-sm lg:w-[360px] flex items-center gap-3 pl-4 pr-1.5 py-1.5 min-h-[48px] rounded-2xl bg-[rgba(30,30,32,0.86)] text-white shadow-lift backdrop-blur-xl cursor-grab active:cursor-grabbing select-none"
            >
              <span className="flex-1 text-subhead leading-snug py-1.5">{n.msg}</span>
              <button
                onClick={() => removeNotification(n.id)}
                className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors text-xl leading-none"
                aria-label="Закрити сповіщення"
              >
                &times;
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
