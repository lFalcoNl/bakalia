import React from 'react'
import { FiGrid, FiList } from 'react-icons/fi'
import { SearchField, SegmentedControl } from './ui'

const SORTS = [
  ['price_asc', 'Ціна: зростання'],
  ['price_desc', 'Ціна: спадання'],
  ['date_new', 'Дата: новіші'],
  ['date_old', 'Дата: старіші'],
  ['alpha_asc', 'Назва: А → Я'],
  ['alpha_desc', 'Назва: Я → А'],
]

// Search, sorting and the tiles/list switch on one row. On phones the sorting
// is a round button that opens the same native list; wider screens show its label.
export default function SearchSort({ search, onSearch, sort, onSort, view, onView }) {
  const options = (
    <>
      <option value="">Сортування</option>
      {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </>
  )
  return (
    <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5">
      <SearchField
        value={search}
        onChange={onSearch}
        placeholder="Пошук товарів"
        className="flex-1 min-w-0"
      />

      {/* Phone: icon button over an invisible native select */}
      <label className="sm:hidden relative w-10 h-10 flex-shrink-0 rounded-full bg-fill flex items-center justify-center text-label">
        <span className="sr-only">Сортування</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="w-[19px] h-[19px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" />
        </svg>
        <select
          value={sort}
          onChange={e => onSort(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        >
          {options}
        </select>
      </label>

      {/* Wider screens: the select with its label */}
      <label className="hidden sm:block relative w-56 flex-shrink-0">
        <span className="sr-only">Сортування</span>
        <select value={sort} onChange={e => onSort(e.target.value)} className="select h-10 text-subhead">
          {options}
        </select>
      </label>

      {onView && (
        <SegmentedControl
          ariaLabel="Вигляд товарів"
          value={view}
          onSelect={onView}
          className="flex-shrink-0"
          options={[
            { key: 'tile', label: <FiGrid size={17} />, ariaLabel: 'Великі картки' },
            { key: 'list', label: <FiList size={18} />, ariaLabel: 'Список' },
          ]}
        />
      )}
    </div>
  )
}
