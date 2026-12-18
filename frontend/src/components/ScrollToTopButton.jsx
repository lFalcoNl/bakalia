import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiArrowUp } from 'react-icons/fi'
import { spring } from './ui'

export default function ScrollToTopButton() {
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        const onScroll = () => {
            // show when scrolled beyond 100% of the viewport height
            setVisible(window.scrollY > window.innerHeight)
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <AnimatePresence>
            {visible && (
                <motion.button
                    key="to-top"
                    onClick={scrollToTop}
                    initial={{ opacity: 0, scale: 0.6, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6, y: 12 }}
                    whileTap={{ scale: 0.9 }}
                    transition={spring}
                    className="fixed right-4 lg:right-6 z-40 w-11 h-11 rounded-full material-thick shadow-lift text-tint flex items-center justify-center print:hidden bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-6"
                    aria-label="Вгору"
                >
                    <FiArrowUp size={20} strokeWidth={2.4} />
                </motion.button>
            )}
        </AnimatePresence>
    )
}
