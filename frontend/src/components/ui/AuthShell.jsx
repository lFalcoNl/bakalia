// Shared frame for the login and registration screens.
import React, { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { easeOut } from './index'

// The site name types itself out letter by letter, with a blinking cursor,
// each time the screen opens. Reduced-motion users see the whole name at once.
function TypingName({ text }) {
  const reduce = useReducedMotion()
  const [count, setCount] = useState(reduce ? text.length : 0)
  const [caret, setCaret] = useState(!reduce)

  useEffect(() => {
    if (reduce) { setCount(text.length); setCaret(false); return }
    setCount(0)
    setCaret(true)
    let i = 0
    let hideCaret
    const start = setTimeout(function tick() {
      i += 1
      setCount(i)
      if (i < text.length) {
        // a little irregular, like a person typing; a short pause after a space
        const delay = text[i - 1] === ' ' ? 140 : 55 + Math.random() * 45
        timer = setTimeout(tick, delay)
      } else {
        hideCaret = setTimeout(() => setCaret(false), 1400)
      }
    }, 250)
    let timer = start
    return () => { clearTimeout(timer); clearTimeout(start); clearTimeout(hideCaret) }
  }, [text, reduce])

  return (
    <h1 className="text-large-title text-label" aria-label={text}>
      {/* The invisible full name holds the final width, so centred text never shifts while typing */}
      <span className="inline-grid" aria-hidden="true">
        <span className="invisible col-start-1 row-start-1 whitespace-pre">{text}</span>
        <span className="col-start-1 row-start-1 whitespace-pre text-left">
          {text.slice(0, count)}
          <span
            className={`inline-block w-[3px] h-[0.9em] -mb-[0.08em] ml-[2px] rounded-full bg-tint align-baseline transition-opacity duration-300 ${caret ? 'animate-caret' : 'opacity-0'}`}
          />
        </span>
      </span>
    </h1>
  )
}

// Plain notice that an administrator must approve the action.
export function ApprovalNote({ children }) {
  return (
    <div className="flex gap-3 items-start rounded-2xl bg-[rgba(242,169,0,0.12)] px-4 py-3 text-subhead text-label" role="note">
      <svg className="flex-shrink-0 mt-[2px] text-gold" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
      <p>{children}</p>
    </div>
  )
}

export default function AuthShell({ title, children }) {
  return (
    <div className="flex justify-center items-start sm:items-center min-h-[70vh] py-4 sm:py-10">
      <motion.div
        className="w-full max-w-[400px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={easeOut}
      >
        <div className="flex justify-center mb-8">
          <TypingName text="Бакалійний двір" />
          {/* The visible header is only the site name; keep the screen name for screen readers */}
          {title && <span className="sr-only">{title}</span>}
        </div>
        {children}
      </motion.div>
    </div>
  )
}

// iOS "inset grouped" block: fields share one rounded surface, split by hairlines.
export function FieldGroup({ children, className = '' }) {
  return (
    <div className={`surface shadow-card overflow-hidden [&>*+*]:hairline-t ${className}`}>
      {children}
    </div>
  )
}

export const groupInput =
  'w-full h-[50px] px-4 bg-transparent text-body text-label placeholder:text-label-tertiary outline-none focus:bg-[rgba(30,107,58,0.05)] transition-colors'
