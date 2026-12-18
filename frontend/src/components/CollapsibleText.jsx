import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
import { motion } from 'framer-motion'

export default function CollapsibleText({
    text,
    className = '',
    moreLabel = '…докладніше',
    lessLabel = 'згорнути',
    lineHeight = 24,
    maxLines = 2,
    reserveSpace = true
}) {
    const [showModal, setShowModal] = useState(false)
    const [shouldCollapse, setShouldCollapse] = useState(false)
    const [rect, setRect] = useState(null)

    const containerRef = useRef(null)
    const measureRef = useRef(null)

    const maxTextHeight = lineHeight * maxLines
    const reserveButtonHeight = 20 // height for "...докладніше" even if hidden
    const totalReservedHeight = maxTextHeight + reserveButtonHeight

    // Re-measure whenever the card width changes (window resize, rotation,
    // switching between tiles and list), so "more" appears exactly when the
    // text is actually cut off.
    useEffect(() => {
        const container = containerRef.current
        const measure = measureRef.current
        if (!container || !measure) return
        const check = () => {
            measure.style.width = `${container.getBoundingClientRect().width}px`
            setShouldCollapse(measure.scrollHeight > maxTextHeight + 2)
        }
        check()
        const ro = new ResizeObserver(check)
        ro.observe(container)
        return () => ro.disconnect()
    }, [text, maxTextHeight])

    const openModal = () => {
        const { top, left, width } = containerRef.current.getBoundingClientRect()
        setRect({ top, left, width })
        setShowModal(true)
    }

    const closeModal = () => setShowModal(false)

    return (
        <>
            <div
                ref={containerRef}
                className={`relative overflow-visible ${className}`}
                style={reserveSpace ? { minHeight: `${totalReservedHeight}px` } : undefined}
            >
                <p
                    className="whitespace-pre-wrap break-words"
                    style={{
                        display: '-webkit-box',
                        WebkitLineClamp: maxLines,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: `${lineHeight}px`,
                    }}
                >
                    {text}
                </p>

                {/* Even when button is hidden, we reserve height here */}
                <div style={reserveSpace || shouldCollapse ? { height: `${reserveButtonHeight}px` } : undefined}>
                    {shouldCollapse && (
                        <button
                            type="button"
                            onClick={openModal}
                            className="text-footnote font-medium text-tint hover:underline underline-offset-2"
                        >
                            {moreLabel}
                        </button>
                    )}
                </div>
            </div>

            {/* Hidden measure block */}
            <div
                ref={measureRef}
                className={`invisible fixed top-0 left-0 whitespace-pre-wrap break-words ${className}`}
                style={{ lineHeight: `${lineHeight}px`, zIndex: -1 }}
                aria-hidden="true"
            >
                {text}
            </div>

            {/* Popover with the full text */}
            {showModal && rect &&
                ReactDOM.createPortal(
                    <>
                        <div className="fixed inset-0 z-40" onClick={closeModal} aria-hidden="true" />
                        <motion.div
                            className="absolute z-40 max-h-[80vh] overflow-auto rounded-2xl p-4 material-thick shadow-lift"
                            style={{
                                top: rect.top + window.scrollY - 8,
                                left: rect.left + window.scrollX - 8,
                                width: rect.width + 16,
                                transformOrigin: 'top left',
                            }}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                            role="dialog"
                        >
                            <p className="whitespace-pre-wrap break-words mb-3 text-callout text-label">
                                {text}
                            </p>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="text-footnote font-medium text-tint hover:underline underline-offset-2"
                            >
                                {lessLabel}
                            </button>
                        </motion.div>
                    </>,
                    document.body
                )}
        </>
    )
}
