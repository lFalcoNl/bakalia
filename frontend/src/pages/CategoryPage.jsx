// frontend/src/pages/CategoryPage.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api from '../api/api'
import { useNotification } from '../context/NotificationContext'
import SearchSort from '../components/SearchSort'
import ProductCard from '../components/ProductCard'
import { categories } from '../constants/categories'
import { PageHeader, Spinner, EmptyState, LoadError, plural, longListVariants, longItemVariants } from '../components/ui'
import useProgressiveList from '../hooks/useProgressiveList'
import { ProductSkeletons } from '../components/ui/Skeletons'
import { getCached, setCached } from '../utils/listCache'
import { FiSearch } from 'react-icons/fi'
import { errorText, errorReason } from '../utils/errorText'

export default function CategoryPage() {
    const { category: slug } = useParams()
    const { addNotification } = useNotification()

    // A category seen earlier in this tab shows at once; a fresh copy loads behind it
    const cacheKey = `category:${slug}`
    const [products, setProducts] = useState(() => getCached(cacheKey) || [])
    const [loading, setLoading] = useState(() => !getCached(cacheKey))
    const [loadError, setLoadError] = useState(null)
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
        const cached = getCached(`category:${slug}`)
        setProducts(cached || [])
        setLoading(!cached)
        setLoadError(null)
        try {
            const resp = await api.get(
                `/products?category=${encodeURIComponent(slug)}`
            )
            setProducts(setCached(`category:${slug}`, resp.data))
        } catch (err) {
            // With an earlier copy on screen a short message is enough
            if (cached) addNotification(errorText(err, 'Не вдалося оновити товари'))
            else setLoadError(errorReason(err))
        } finally {
            setLoading(false)
        }
    }, [slug, addNotification])

    const hasCategory = !!currentCategory
    useEffect(() => {
        if (hasCategory) fetchProducts()
    }, [fetchProducts, hasCategory])


    // filter + search + sort, recomputed only when they change (the list shown
    // in parts starts over whenever this result changes)
    const sorted = useMemo(() => {
    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase())
    )

    const out = [...filtered]
    out.sort((a, b) => {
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
    return out
    }, [products, search, sort])
    const { visible, hasMore, sentinelRef } = useProgressiveList(sorted, 24)

    if (!currentCategory) {
        return (
            <EmptyState title="Категорію не знайдено" text={`Категорія «${slug}» не існує.`} />
        )
    }


    return (
        <div>
            <PageHeader
                back
                compact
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
                <ProductSkeletons view={view} />
            ) : loadError ? (
                <LoadError title="Не вдалося завантажити товари" reason={loadError} onRetry={fetchProducts} />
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
                    variants={longListVariants}
                    initial="hidden"
                    animate="visible"
                >
                    {visible.map((p, i) => (
                        <motion.li key={p._id} variants={longItemVariants} custom={i}>
                            <ProductCard product={p} layout={view} />
                        </motion.li>
                    ))}
                </motion.ul>
            )}
            {!loading && hasMore && (
                <div ref={sentinelRef} className="py-6 flex justify-center" aria-hidden="true">
                    <Spinner size={22} />
                </div>
            )}
        </div>
    )
}
