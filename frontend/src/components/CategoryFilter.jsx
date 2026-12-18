import React from 'react'
import CategoryCard from './CategoryCard'
import { motion } from 'framer-motion'
import { listVariants, itemVariants } from './ui'

export default function CategoryFilter({ categories }) {
  return (
    <section aria-label="Категорії товарів">
      <motion.ul
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5"
        variants={listVariants}
        initial="hidden"
        animate="visible"
      >
        {categories.map((c, index) => (
          <motion.li key={c.slug} variants={itemVariants}>
            <CategoryCard category={c} index={index} />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  )
}
