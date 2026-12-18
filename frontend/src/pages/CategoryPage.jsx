// frontend/src/pages/CategoryPage.jsx
import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/api'
import { useNotification } from '../context/NotificationContext'
import SearchSort from '../components/SearchSort'
import ProductCard from '../components/ProductCard'
import { categories } from '../constants/categories'
import { PageHeader, Spinner, EmptyState, plural, listVariants, itemVariants } from '../components/ui'
import { FiSearch } from 'react-icons/fi'

export default function CategoryPage() {
    const { category: slug } = useParams()
    const navigate = useNavigate()
    const { addNotification } = useNotification()

    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    // Big tiles by default; the shopper's choice is remembered on this device
    const [view, setView] = useState(() => {
        try { return localStorage.getItem('productView') === 'list' ? 'list' : 'tile' } catch { return 'tile' }
    })
    const changeView = v => {
        setView(v)
        try { localStorage.setItem('productView', v) } catch { /* private mode */ }
    }
    const [sort, setSort] = useState('date_new')

    const currentCategory = categories.find(c => c.slug === slug)

    // 2) Fetch only this category’s products
    const fetchProducts = useCallback(async () => {
        setLoading(true)
        try {
            const resp = await api.get(
                `/products?category=${encodeURIComponent(slug)}`
            )
            setProducts(resp.data)
        } catch {
            addNotification('Не вдалося завантажити товари цієї категорії')
        } finally {
            setLoading(false)
        }
    }, [slug, addNotification])

    useEffect(() => {
        if (currentCategory) fetchProducts()
    }, [fetchProducts, !!currentCategory])

    if (!currentCategory) {
        return (
            <EmptyState title="Категорію не знайдено" text={`Категорія «${slug}» не існує.`} />
        )
    }

    // filter + search
    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase())
    )

    // sort
    const sorted = [...filtered]

    sorted.sort((a, b) => {
        const aNA = a.price === 0
        const bNA = b.price === 0

        // push "not available" to the end
        if (aNA && !bNA) return 1
        if (!aNA && bNA) return -1
        if (aNA && bNA) return 0

        // normal sorting for available products
        switch (sort) {
            case 'price_asc':
                return a.price - b.price
            case 'price_desc':
                return b.price - a.price
            case 'date_new':
                return new Date(b.updatedAt) - new Date(a.updatedAt)
            case 'date_old':
                return new Date(a.updatedAt) - new Date(b.updatedAt)
            case 'alpha_asc':
                return a.name.localeCompare(b.name)
            case 'alpha_desc':
                return b.name.localeCompare(a.name)
            default:
                return 0
        }
    })


    return (
        <div>
            <PageHeader
                back
                title={currentCategory.name}
                subtitle={!loading ? `${products.length} ${plural(products.length, 'товар', 'товари', 'товарів')}` : ' '}
            />

            {/* Search & Sort */}
            <SearchSort
                search={search}
                onSearch={setSearch}
                sort={sort}
                onSort={setSort}
                view={view}
                onView={changeView}
            />

            {loading ? (
                <Spinner className="py-24" label="Завантаження товарів" />
            ) : sorted.length === 0 ? (
                <EmptyState
                    icon={<FiSearch size={40} />}
                    title={search ? 'Нічого не знайдено' : 'Поки що немає товарів'}
                    text={search ? `За запитом «${search}» товарів немає.` : undefined}
                />
            ) : (
                <motion.ul
                    className={view === 'list'
                        ? 'grid grid-cols-1 lg:grid-cols-2 gap-3'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5'}
                    variants={listVariants}
                    initial="hidden"
                    animate="visible"
                >
                    {sorted.map(p => (
                        <motion.li key={p._id} variants={itemVariants} layout="position">
                            <ProductCard product={p} layout={view} />
                        </motion.li>
                    ))}
                </motion.ul>
            )}
        </div>
    )
}
