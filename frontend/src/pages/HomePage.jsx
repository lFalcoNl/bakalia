// frontend/src/pages/HomePage.jsx
import React from 'react'
import CategoryFilter from '../components/CategoryFilter'
import { PageHeader, plural } from '../components/ui'
import { categories } from '../constants/categories'

export default function HomePage() {

  return (
    <div className="w-full flex flex-col">
      <PageHeader title="Категорії" subtitle={`${categories.length} ${plural(categories.length, 'розділ', 'розділи', 'розділів')} каталогу`} />
      <CategoryFilter
        categories={[
          ...categories
        ]}
      />
    </div>
  )
}
