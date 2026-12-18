// Ukrainian phone entry: "+380" is fixed, the 9 digits after it are typed or
// pasted in any common form and shown grouped as "50 123 45 67".
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiCheck } from 'react-icons/fi'
import { localDigits, isValidLocal } from '../../utils/phone'

const groupLocal = d => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ')

export function PhoneDigits({ digits, onChange, onBlur, invalid }) {
  const ok = isValidLocal(digits)
  return (
    <>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder="XX XXX XX XX"
        aria-label="Телефон, 9 цифр після +380"
        aria-invalid={invalid || undefined}
        value={groupLocal(digits)}
        onChange={e => {
          const next = localDigits(e.target.value)
          // Backspace on a grouping space removes the digit before it
          if (next === digits && e.target.value.length < groupLocal(digits).length) {
            const before = e.target.value.slice(0, e.target.selectionStart ?? 0).replace(/\D/g, '').length
            onChange(digits.slice(0, Math.max(0, before - 1)) + digits.slice(before))
          } else onChange(next)
        }}
        onBlur={onBlur}
        className="w-full h-full pl-3 pr-10 bg-transparent text-body text-label tabular tracking-[0.2px] placeholder:text-label-tertiary outline-none focus:bg-[rgba(30,107,58,0.05)] transition-colors"
      />
      <AnimatePresence initial={false}>
        {ok && (
          <motion.span
            key="ok"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute right-3.5 text-tint pointer-events-none"
            aria-hidden="true"
          >
            <FiCheck size={18} strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </>
  )
}

// Shown under the group once the number was left incomplete or starts with 0
export function PhoneHint({ digits, show }) {
  const msg = `Введіть 9 цифр після +380 (зараз ${digits.length})`
  return (
    <AnimatePresence initial={false}>
      {show && !isValidLocal(digits) && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="px-1 -mt-2 text-footnote text-sys-red"
          aria-live="polite"
        >
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
