// frontend/src/pages/HomePage.jsx
import React, { useState } from 'react'
import { FiGrid, FiList } from 'react-icons/fi'
import CategoryFilter from '../components/CategoryFilter'
import { PageHeader, SegmentedControl } from '../components/ui'
import { categories } from '../constants/categories'

const VIEW_KEY = 'categoryView'

export default function HomePage() {
  // Big tiles by default; the shopper's choice is remembered on this device
  const [view, setView] = useState(() => {
    try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'tile' } catch { return 'tile' }
  })
  const changeView = v => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* private mode */ }
  }

  return (
    <div className="w-full flex flex-col">
      <PageHeader
        title="Категорії"
        actions={
          <SegmentedControl
            ariaLabel="Вигляд категорій"
            value={view}
            onSelect={changeView}
            options={[
              { key: 'tile', label: <FiGrid size={17} />, ariaLabel: 'Великі картки' },
              { key: 'list', label: <FiList size={18} />, ariaLabel: 'Список' },
            ]}
          />
        }
      />
      <CategoryFilter categories={categories} view={view} />
    </div>
  )
}
