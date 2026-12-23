import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence, useIsPresent, useReducedMotion } from 'framer-motion'
import { imgProps } from '../utils/img'

const NO_PHOTO = '/images/categories/nophoto.png'
const MAX_PHOTOS = 4

// Full-screen layer. While it fades out, clicks already go to the page behind.
function Layer(props) {
    const isPresent = useIsPresent()
    return <motion.div {...props} style={{ pointerEvents: isPresent ? 'auto' : 'none' }} />
}

// Asks before something is deleted and shows what exactly will go:
// product photos, a name and a short detail such as quantity and sum.
export default function ConfirmDialog({
    isOpen,
    title,
    text,
    photos = [],
    subject,
    detail,
    confirmLabel = 'Видалити',
    cancelLabel = 'Залишити',
    onClose,
    onConfirm,
}) {
    const cardRef = useRef(null)
    const cancelRef = useRef(null)
    const reduceMotion = useReducedMotion()

    useEffect(() => {
        if (!isOpen) return
        const opener = document.activeElement
        // Lock the page itself, not <body>: any overflow on <body> makes the
        // sticky header and cart summary scroll away
        const root = document.documentElement
        root.style.overflow = 'hidden'
        // The safe button gets the focus, so Enter never deletes by accident
        cancelRef.current?.focus({ preventScroll: true })
        return () => {
            root.style.overflow = ''
            opener?.focus?.({ preventScroll: true })
        }
    }, [isOpen])

    // Escape closes; Tab stays inside the dialog
    useEffect(() => {
        if (!isOpen) return
        const onKey = e => {
            if (e.key === 'Escape') onClose?.()
            if (e.key !== 'Tab') return
            const buttons = [...(cardRef.current?.querySelectorAll('button') ?? [])]
            if (!buttons.length) return
            const next = buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1)
            e.preventDefault()
            buttons[(next + buttons.length) % buttons.length].focus()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [isOpen, onClose])

    const shown = photos.length > MAX_PHOTOS ? photos.slice(0, MAX_PHOTOS - 1) : photos
    const rest = photos.length - shown.length
    const single = photos.length === 1
    // Four photos share the row on the narrowest phones
    const tile = `rounded-xl bg-white ${single ? 'w-16 h-16' : 'flex-1 min-w-0 max-w-[64px] aspect-square'}`

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <Layer
                    key="confirm"
                    className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-3 sm:p-6 pb-[max(12px,env(safe-area-inset-bottom))]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                >
                    <div className="absolute inset-0 bg-[rgba(18,38,24,0.45)]" onClick={onClose} aria-hidden="true" />
                    <motion.div
                        ref={cardRef}
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-title"
                        aria-describedby="confirm-text"
                        className="relative w-full max-w-[440px] max-h-full overflow-y-auto rounded-3xl bg-white shadow-lift p-5 sm:p-6"
                        initial={reduceMotion ? false : { y: 28 }}
                        animate={{ y: 0 }}
                        exit={reduceMotion ? undefined : { y: 16 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <h2 id="confirm-title" className="text-title2 text-primary break-words">{title}</h2>

                        <div id="confirm-text">
                            {(subject || photos.length > 0) && (
                                <div className={`mt-4 rounded-2xl bg-accent p-3 ${single ? 'flex items-center gap-3' : ''}`}>
                                    {photos.length > 0 && (
                                        <div className={`flex gap-2 ${single ? 'flex-shrink-0' : ''}`}>
                                            {shown.map((src, i) => (
                                                <img
                                                    key={i}
                                                    {...imgProps(src || NO_PHOTO, 64)}
                                                    alt=""
                                                    className={`${tile} object-cover`}
                                                />
                                            ))}
                                            {rest > 0 && (
                                                <span className={`${tile} flex items-center justify-center text-headline text-primary tabular`}>
                                                    +{rest}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                    {(subject || detail) && (
                                        <div className={`min-w-0 ${photos.length > 1 ? 'mt-3 flex items-baseline justify-between gap-3' : ''}`}>
                                            {subject && <p className="text-callout font-semibold text-label break-words line-clamp-3">{subject}</p>}
                                            {detail && <p className={`tabular ${photos.length > 1 ? 'text-headline text-label whitespace-nowrap' : 'mt-0.5 text-subhead text-label-secondary'}`}>{detail}</p>}
                                        </div>
                                    )}
                                </div>
                            )}
                            {text && <p className="mt-3 text-subhead text-label-secondary">{text}</p>}
                        </div>

                        <div className="mt-5 flex gap-2.5">
                            <button
                                ref={cancelRef}
                                type="button"
                                onClick={onClose}
                                className="flex-1 min-h-[48px] px-3 rounded-2xl text-callout font-semibold text-primary shadow-[inset_0_0_0_1.5px_rgba(30,77,43,0.28)] hover:bg-tint-soft active:bg-tint-soft transition-colors"
                            >
                                {cancelLabel}
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                className="flex-1 min-h-[48px] px-3 rounded-2xl text-callout font-semibold text-white bg-[#C0341D] hover:bg-[#A62B17] active:bg-[#A62B17] transition-colors"
                            >
                                {confirmLabel}
                            </button>
                        </div>
                    </motion.div>
                </Layer>
            )}
        </AnimatePresence>,
        document.body
    )
}
