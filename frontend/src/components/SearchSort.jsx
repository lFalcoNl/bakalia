import React from 'react'
import { FiGrid, FiList } from 'react-icons/fi'
import { SearchField, SegmentedControl } from './ui'

export default function SearchSort({ search, onSearch, sort, onSort, view, onView }) {
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-5">
      <SearchField
        value={search}
        onChange={onSearch}
        placeholder="Пошук товарів"
        className="flex-1"
      />

      <div className="flex gap-2 sm:gap-3">
      <label className="relative flex-1 sm:w-56 sm:flex-none">
        <span className="sr-only">Сортування</span>
        <select
          value={sort}
          onChange={e => onSort(e.target.value)}
          className="select h-10 text-subhead"
        >
          <option value="">Сортування</option>
          <option value="price_asc">Ціна: зростання</option>
          <option value="price_desc">Ціна: спадання</option>
          <option value="date_new">Дата: новіші</option>
          <option value="date_old">Дата: старіші</option>
          <option value="alpha_asc">Назва: А → Я</option>
          <option value="alpha_desc">Назва: Я → А</option>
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
    </div>
  )
}
