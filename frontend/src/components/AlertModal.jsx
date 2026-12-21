import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'

// iOS-style alert. Same props and behavior as before.
export default function AlertModal({
    isOpen,
    title,
    message,
    onClose,
    onConfirm,
    confirmMode = false,
}) {
    useEffect(() => {
        if (!isOpen) return
        // Lock the page itself, not <body>: any overflow on <body> makes the
        // sticky header and cart summary scroll away
        const root = document.documentElement
        root.style.overflow = 'hidden'
        return () => {
            root.style.overflow = ''
        }
    }, [isOpen])

    // Escape = cancel, Enter = confirm (keyboard users)
    useEffect(() => {
        if (!isOpen) return
        const onKey = e => {
            if (e.key === 'Escape') onClose?.()
            if (e.key === 'Enter' && confirmMode) onConfirm?.()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [isOpen, onClose, onConfirm, confirmMode])

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="alert"
                    className="fixed inset-0 z-[70] flex items-center justify-center px-6"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="alert-title"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden="true" />
                    <motion.div
                        className="relative w-full max-w-[300px] rounded-[14px] overflow-hidden material-thick shadow-lift text-center"
                        initial={{ scale: 1.12, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.96, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                    >
                        <div className="px-4 pt-5 pb-4">
                            <h2 id="alert-title" className="text-headline text-label">{title}</h2>
                            {message && (
                                <p className="mt-1 text-footnote text-label whitespace-pre-line">{message}</p>
                            )}
                        </div>

                        <div className="hairline-t flex">
                            {confirmMode ? (
                                <>
                                    <button
                                        onClick={onClose}
                                        className="flex-1 h-11 text-body text-sys-blue hover:bg-black/5 active:bg-black/10 transition-colors"
                                    >
                                        Скасувати
                                    </button>
                                    <span className="w-px bg-separator" aria-hidden="true" />
                                    <button
                                        onClick={onConfirm}
                                        autoFocus
                                        className="flex-1 h-11 text-body font-semibold text-sys-red hover:bg-black/5 active:bg-black/10 transition-colors"
                                    >
                                        Підтвердити
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={onClose}
                                    autoFocus
                                    className="flex-1 h-11 text-body font-semibold text-sys-blue hover:bg-black/5 active:bg-black/10 transition-colors"
                                >
                                    OK
                                </button>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    )
}
