import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { useStudyStore } from "../../store/useStudyStore";

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  hideHeader?: boolean;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = "max-w-[520px]",
  hideHeader = false,
  children,
}) => {
  const reduceMotion = useStudyStore((s) => s.reduceMotion);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            backgroundColor: "var(--backdrop)",
            backdropFilter: "blur(6px)",
          }}
        >
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} rounded-[20px] bg-panel border border-line text-ink overflow-hidden`}
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            {!hideHeader && (
              <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-line/60">
                <div>
                  {title && (
                    <h2 className="font-serif font-semibold text-[26px] leading-tight text-ink">
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p className="text-[13px] text-muted mt-1">{subtitle}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-canvas/70 border border-line/80 flex items-center justify-center text-muted hover:text-ink hover:border-gold/50 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
