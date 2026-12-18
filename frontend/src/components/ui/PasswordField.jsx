// frontend/src/components/ui/PasswordField.jsx
// Password input with an eye toggle, a live strength meter with the rule
// checklist, and a "passwords match" hint.
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiEye, FiEyeOff, FiCheck, FiX } from 'react-icons/fi'
import { groupInput } from './AuthShell'
import { passwordRules, passwordScore, strengthLabel } from '../../utils/passwordPolicy'

export function PasswordField({ value, onChange, placeholder, autoComplete = 'new-password', label, required = true, name, inputRef }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        ref={inputRef}
        name={name}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={label || placeholder}
        className={`${groupInput} pr-12`}
        required={required}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-label-secondary hover:text-label transition-colors"
        aria-label={visible ? 'Сховати пароль' : 'Показати пароль'}
        aria-pressed={visible}
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={visible ? 'off' : 'on'}
            initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
            transition={{ duration: 0.16 }}
            className="flex"
          >
            {visible ? <FiEyeOff size={19} /> : <FiEye size={19} />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  )
}

const barColor = ['bg-fill', 'bg-sys-red', 'bg-sys-orange', 'bg-[#34C759]', 'bg-tint']
const textColor = ['text-label-secondary', 'text-sys-red', 'text-[#C93400]', 'text-[#248A3D]', 'text-tint']

export function PasswordStrength({ password }) {
  const score = passwordScore(password)
  const rules = passwordRules(password)
  const done = rules.filter(r => r.ok).length

  return (
    <div className="px-1" aria-live="polite">
      {/* Progress: four segments that fill and change colour as the password improves */}
      <div className="flex items-center gap-3">
        <div
          className="flex-1 grid grid-cols-4 gap-1.5"
          role="progressbar"
          aria-label="Надійність пароля"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={score}
          aria-valuetext={strengthLabel[score] || 'Немає'}
        >
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-1.5 rounded-full bg-fill overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${barColor[score]}`}
                initial={false}
                animate={{ width: score >= i ? '100%' : '0%' }}
                transition={{ type: 'spring', stiffness: 260, damping: 30, delay: (i - 1) * 0.04 }}
              />
            </div>
          ))}
        </div>
        <span className={`w-[84px] text-right text-footnote font-semibold transition-colors ${textColor[score]}`}>
          {password ? strengthLabel[score] : `${done}/${rules.length}`}
        </span>
      </div>

      {/* Rule checklist */}
      <ul className="mt-2.5 grid grid-cols-1 min-[380px]:grid-cols-2 gap-x-3 gap-y-1.5">
        {rules.map(r => (
          <li key={r.id} className={`flex items-center gap-1.5 text-footnote transition-colors duration-200 ${r.ok ? 'text-label' : 'text-label-secondary'}`}>
            <motion.span
              initial={false}
              animate={{ scale: r.ok ? [1, 1.25, 1] : 1 }}
              transition={{ duration: 0.3 }}
              className={`flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center transition-colors duration-200 ${r.ok ? 'bg-tint text-white' : 'bg-fill text-label-tertiary'}`}
            >
              {r.ok ? <FiCheck size={11} strokeWidth={3.5} /> : <span className="w-1 h-1 rounded-full bg-current" />}
            </motion.span>
            {r.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MatchHint({ password, confirm }) {
  const show = confirm.length > 0
  const ok = show && password === confirm
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className={`px-1 flex items-center gap-1.5 text-footnote ${ok ? 'text-tint' : 'text-sys-red'}`}
          aria-live="polite"
        >
          {ok ? <FiCheck size={14} strokeWidth={3} /> : <FiX size={14} strokeWidth={3} />}
          {ok ? 'Паролі збігаються' : 'Паролі не збігаються'}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
