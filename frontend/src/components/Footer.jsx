import React from 'react'
import { Link } from 'react-router-dom'
import { FiPhone, FiMail } from 'react-icons/fi'

export default function Footer() {
  return (
    <footer className="mt-auto hairline-t bg-grouped print:hidden">
      <div className="max-w-[1300px] mx-auto px-4 py-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <Link to="/" className="flex items-center gap-3 shrink-0 rounded-xl press">
          <img
            src="/images/logo/mainLogo.png"
            alt=""
            loading="lazy"
            className="h-12 w-12 rounded-xl shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]"
          />
          <p className="text-headline text-label">Бакалійний двір</p>
        </Link>

        <div className="flex-1" />

        <div className="flex flex-col sm:items-end gap-1 text-subhead">
          <a
            href="tel:+380986150065"
            className="inline-flex items-center gap-2 h-9 text-tint hover:underline underline-offset-4 tabular"
          >
            <FiPhone size={15} />
            +380 98 615 00 65
          </a>
          <a
            href="mailto:bakaliyniydvir@gmail.com"
            className="inline-flex items-center gap-2 h-9 text-tint hover:underline underline-offset-4"
          >
            <FiMail size={15} />
            bakaliyniydvir@gmail.com
          </a>
        </div>
      </div>

      <div className="max-w-[1300px] mx-auto px-4 pb-6 text-caption text-label-secondary">
        © {new Date().getFullYear()} Бакалійний Двір
      </div>
    </footer>
  )
}
