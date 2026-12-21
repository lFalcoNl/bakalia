import React, { useEffect, useState, useMemo } from 'react'
import api from '../api/api'
import { useNavigate } from 'react-router-dom'
import { FiChevronLeft, FiPrinter } from 'react-icons/fi'
import { Spinner, SearchField, Button, LoadError } from '../components/ui'
import { formatMoney } from '../utils/pricing'
import { errorReason } from '../utils/errorText'

export default function PrintPage() {
    const navigate = useNavigate()

    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState(null)
    const [attempt, setAttempt] = useState(0)
    const [searchTerm, setSearchTerm] = useState('')
    const [sortConfig, setSortConfig] = useState({
        key: 'category',
        direction: 'ascending'
    })

    const sizeOptions = [
        'text-[4px]',   // Extra extra small
        'text-[6px]',   // Extra extra small
        'text-[9px]',   // Extra small
        'text-[10px]',
        'text-[11px]',
        'text-[12px]',  // Standard small print
        'text-[14px]',  // Default readable print size
        'text-[16px]',  // Comfortable for body text
        'text-[18px]',
        'text-[20px]',  // Section titles
        'text-[24px]',  // Headings
    ]
    const [sizeIndex, setSizeIndex] = useState(2)
    const textSizeClass = sizeOptions[sizeIndex]
    const decreaseSize = () => sizeIndex > 0 && setSizeIndex(i => i - 1)
    const increaseSize = () =>
        sizeIndex < sizeOptions.length - 1 && setSizeIndex(i => i + 1)

    useEffect(() => {
        let isMounted = true
        setLoading(true)
        setLoadError(null)

        api.get('/products')
            .then(({ data }) => {
                if (isMounted) setProducts(data)
            })
            .catch((err) => {
                console.error('Помилка завантаження товарів:', err)
                if (isMounted) setLoadError(errorReason(err))
            })
            .finally(() => {
                if (isMounted) setLoading(false)
            })

        return () => {
            isMounted = false
        }
    }, [attempt])
      

    const sortedProducts = useMemo(() => {
        const arr = [...products]
        arr.sort((a, b) => {
            let aKey = a[sortConfig.key]
            let bKey = b[sortConfig.key]
            if (sortConfig.key === 'price' || sortConfig.key === 'minOrder') {
                aKey = aKey ?? 0
                bKey = bKey ?? 0
                return sortConfig.direction === 'ascending'
                    ? aKey - bKey
                    : bKey - aKey
            }
            return sortConfig.direction === 'ascending'
                ? String(aKey).localeCompare(String(bKey))
                : String(bKey).localeCompare(String(aKey))
        })
        return arr
    }, [products, sortConfig])

    const filteredProducts = useMemo(() => {
        if (!searchTerm.trim()) return sortedProducts
        const term = searchTerm.toLowerCase()
        return sortedProducts.filter(
            p =>
                p.name.toLowerCase().includes(term) ||
                p.category.toLowerCase().includes(term)
        )
    }, [sortedProducts, searchTerm])

    const getSortIndicator = key =>
        sortConfig.key === key
            ? sortConfig.direction === 'ascending'
                ? ' ▲'
                : ' ▼'
            : ''

    const requestSort = key =>
        setSortConfig(prev =>
            prev.key === key
                ? {
                    key,
                    direction:
                        prev.direction === 'ascending' ? 'descending' : 'ascending'
                }
                : { key, direction: 'ascending' }
        )

    return (
        <div className="print-page p-4 relative">
            {/* Watermark only for print */}
            <div className="print:block hidden fixed top-0 left-0 w-full h-full pointer-events-none z-0">
                <div className="w-full h-full flex items-center justify-center opacity-10 text-7xl font-bold text-gray-400 rotate-45 select-none">
                    Бакалійний Двір
                </div>
            </div>

            {/* Панель керування */}
            <div className="print:hidden mb-5 flex flex-col gap-3 md:flex-row md:items-center">
                <button
                    onClick={() => navigate(-1)}
                    className="-ml-2 inline-flex items-center h-11 pr-3 pl-1 rounded-full text-tint text-body hover:bg-tint-soft transition-colors self-start"
                >
                    <FiChevronLeft size={26} strokeWidth={2.4} className="-mr-0.5" /> Назад
                </button>
                <SearchField
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder="Пошук за назвою або категорією"
                    className="flex-1"
                />
                <div className="flex items-center gap-2">
                    <div className="flex items-center h-10 rounded-full bg-fill" role="group" aria-label="Розмір шрифту">
                        <button
                            onClick={decreaseSize}
                            disabled={sizeIndex === 0}
                            className="w-11 h-full rounded-full text-subhead font-semibold text-tint hover:bg-fill-strong disabled:opacity-30 transition-colors"
                            aria-label="Зменшити шрифт"
                        >
                            A−
                        </button>
                        <span className="w-px h-5 bg-separator" aria-hidden="true" />
                        <button
                            onClick={increaseSize}
                            disabled={sizeIndex === sizeOptions.length - 1}
                            className="w-11 h-full rounded-full text-callout font-semibold text-tint hover:bg-fill-strong disabled:opacity-30 transition-colors"
                            aria-label="Збільшити шрифт"
                        >
                            A+
                        </button>
                    </div>
                    <Button onClick={() => window.print()} className="flex-1 md:flex-none h-10">
                        <FiPrinter size={17} /> Друкувати
                    </Button>
                </div>
            </div>

            {/* Loading */}
            {loadError ? (
                <LoadError title="Не вдалося завантажити товари" reason={loadError} onRetry={() => setAttempt(n => n + 1)} />
            ) : loading ? (
                <Spinner className="py-20" label="Завантаження товарів" />
            ) : (
                    <div className="overflow-x-auto surface shadow-card print:shadow-none print:rounded-none">
                        <table
                            className={`min-w-full table-auto border-collapse ${textSizeClass}`}
                        >
                            <thead>
                                <tr className="text-primary bg-grouped print:bg-white">
                                    <th className="border border-separator print:border-black/30 p-2 text-center">№</th>
                                    <th
                                        onClick={() => requestSort('name')}
                                        className="border border-separator print:border-black/30 p-2 text-left cursor-pointer hover:bg-primary/10 transition"
                                    >
                                        Назва{getSortIndicator('name')}
                                    </th>
                                    <th
                                        onClick={() => requestSort('category')}
                                        className="border border-separator print:border-black/30 p-2 text-left cursor-pointer hover:bg-primary/10 transition"
                                    >
                                        Категорія{getSortIndicator('category')}
                                    </th>
                                    <th
                                        onClick={() => requestSort('minOrder')}
                                        className="border border-separator print:border-black/30 p-2 text-left cursor-pointer hover:bg-primary/10 transition"
                                    >
                                        Мін. кількість{getSortIndicator('minOrder')}
                                    </th>
                                    <th
                                        onClick={() => requestSort('price')}
                                        className="border border-separator print:border-black/30 p-2 text-left cursor-pointer hover:bg-primary/10 transition"
                                    >
                                        Ціна{getSortIndicator('price')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProducts.map((p, index) => (
                                    <tr key={p._id} className="even:bg-grouped/70 print:even:bg-accent/20">
                                        <td className="border border-separator print:border-black/30 p-2 text-center">{index + 1}</td>
                                        <td className="border border-separator print:border-black/30 p-2">{p.name}</td>
                                        <td className="border border-separator print:border-black/30 p-2">{p.category}</td>
                                        <td className="border border-separator print:border-black/30 p-2">{p.minOrder}</td>
                                        <td className="border border-separator print:border-black/30 p-2">{formatMoney(p.price)} ₴</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

            )}

        </div>
    )
}
