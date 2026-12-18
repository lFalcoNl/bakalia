// Shared frame for the login and registration screens.
import React from 'react'
import { motion } from 'framer-motion'
import { easeOut } from './index'

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex justify-center items-start sm:items-center min-h-[70vh] py-4 sm:py-10">
      <motion.div
        className="w-full max-w-[400px]"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={easeOut}
      >
        <div className="flex flex-col items-center text-center mb-7">
          <img
            src="/images/logo/mainLogo.png"
            alt="Бакалійний двір"
            className="w-[76px] h-[76px] rounded-[20px] shadow-card mb-4"
          />
          <h1 className="text-title1 text-label">{title}</h1>
          {subtitle && <p className="mt-1.5 text-subhead text-label-secondary max-w-[300px]">{subtitle}</p>}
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
