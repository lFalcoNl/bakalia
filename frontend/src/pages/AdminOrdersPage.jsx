// frontend/src/pages/AdminOrdersPage.jsx
import React, {
  useState,
  useEffect,
  useMemo,
  useContext,
  useCallback,
} from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'
import { useNotification } from '../context/NotificationContext'
import dayjs from 'dayjs'
import { AuthContext } from '../context/AuthContext'
import {
  FiChevronDown,
  FiChevronUp,
  FiRefreshCw,
  FiTrash2,
} from 'react-icons/fi'
import { useConfirm } from '../hooks/useConfirm'
import { PageHeader, Spinner, SearchField, IconButton, Pill, EmptyState, orderStatusTone, plural, spring, listVariants, itemVariants } from '../components/ui'

export default function AdminOrdersPage() {
  const { user } = useContext(AuthContext)
  const { addNotification } = useNotification()

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [sortConfig, setSortConfig] = useState({ key: 'date', direction: 'desc' })
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedOrders, setExpandedOrders] = useState({})
  // ConfirmModal
  const [confirm, ConfirmUI] = useConfirm()
  const toggleExpand = id =>
    setExpandedOrders(prev => ({ ...prev, [id]: !prev[id] }))
  const isExpanded = id => !!expandedOrders[id]

  const toggleAllExpanded = () => {
    const allExpanded =
      Object.values(expandedOrders).length === filteredOrders.length &&
      Object.values(expandedOrders).every(Boolean)
    if (allExpanded) setExpandedOrders({})
    else {
      const all = {}
      filteredOrders.forEach(o => (all[o._id] = true))
      setExpandedOrders(all)
    }
  }

  const round1 = n => Math.round(n * 10) / 10
  const computeSubtotal = item => round1((item.price ?? 0) * item.quantity)
  const computeTotal = order =>
    round1(order.products.reduce((sum, p) => sum + computeSubtotal(p), 0))

  const statuses = [
    { value: 'new', label: 'Нове' },
    { value: 'processing', label: 'В обробці' },
    { value: 'done', label: 'Виконано' },
  ]


  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true)
    try {
      const { data } = await api.get('/orders')
      setOrders(Array.isArray(data) ? data : [])
    } catch {
      addNotification('Помилка завантаження замовлень')
    } finally {
      setOrdersLoading(false)
    }
  }, [addNotification])

  useEffect(() => {
    if (user?.role === 'admin') fetchOrders()
  }, [user?.role, fetchOrders])


  const changeStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/orders/${id}`, { status })
      setOrders(prev => prev.map(o => (o._id === id ? data : o)))
      addNotification('Статус оновлено')
    } catch {
      addNotification('Не вдалося оновити статус')
    }
  }

  const deleteOrder = async id => {
    const confirmed = await confirm('Видалити замовлення?', 'Підтвердження')
    if (!confirmed) return
    try {
      await api.delete(`/orders/${id}`)
      setOrders(prev => prev.filter(o => o._id !== id))
      addNotification('Замовлення видалено')
    } catch {
      addNotification('Не вдалося видалити замовлення')
    }
  }

  const removeItem = async (orderId, productId) => {
    const confirmed = await confirm('Видалити цей товар з замовлення?', 'Підтвердження')
    if (!confirmed) return
    try {
      const { data } = await api.delete(`/orders/${orderId}/products/${productId}`)
      setOrders(prev => prev.map(o => (o._id === orderId ? data : o)))
      addNotification('Товар видалено з замовлення')
    } catch {
      addNotification('Не вдалося видалити товар із замовлення')
    }
  }

  const requestSort = key =>
    setSortConfig(prev =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    )
  const getSortIndicator = key =>
    sortConfig.key === key
      ? sortConfig.direction === 'asc'
        ? ' ▲'
        : ' ▼'
      : ''

  const sortedOrders = useMemo(() => {
    const arr = [...orders]
    const factor = sortConfig.direction === 'asc' ? 1 : -1
    arr.sort((a, b) => {
      let cmp = 0
      switch (sortConfig.key) {
        case 'date':
          cmp = new Date(a.createdAt) - new Date(b.createdAt)
          break
        case 'user':
          cmp = (a.userName ?? '').localeCompare(b.userName ?? '')
          break
        case 'total':
          cmp = computeTotal(a) - computeTotal(b)
          break
        case 'status':
          cmp = (a.status ?? '').localeCompare(b.status ?? '')
          break
      }
      return cmp * factor
    })
    return arr
  }, [orders, sortConfig])

  const filteredOrders = useMemo(() => {
    if (!searchTerm.trim()) return sortedOrders
    const term = searchTerm.toLowerCase()
    return sortedOrders.filter(o => {
      const info = `${o.userName} ${o.userPhone} ${o.userStreet}`.toLowerCase()
      if (info.includes(term)) return true
      if (computeTotal(o).toString().includes(term)) return true
      if ((o.status ?? '').includes(term)) return true
      if (
        statuses.some(
          s => s.value === o.status && s.label.toLowerCase().includes(term)
        )
      )
        return true
      return o.products.some(p =>
        (p.name ?? '').toLowerCase().includes(term)
      )
    })
  }, [searchTerm, sortedOrders, statuses])

  const totalOrders = filteredOrders.length

  if (!user) return null
  if (user.role !== 'admin') return <p>Доступ заборонено</p>

  const sortOptions = [
    { key: 'date', label: 'Дата' },
    { key: 'user', label: 'Клієнт' },
    { key: 'total', label: 'Сума' },
    { key: 'status', label: 'Статус' },
  ]
  const anyExpanded = Object.values(expandedOrders).some(Boolean)
  const statusTone = s => orderStatusTone[s] || 'gray'
  const statusSelectTone = {
    new: 'text-[#C93400] bg-[rgba(255,149,0,0.12)]',
    processing: 'text-sys-blue bg-[rgba(0,122,255,0.10)]',
    done: 'text-tint bg-tint-soft',
  }

  return (
    <div>
      {/* Header */}
      <PageHeader
        title="Замовлення"
        subtitle={!ordersLoading ? `${totalOrders} ${plural(totalOrders, 'замовлення', 'замовлення', 'замовлень')}` : ' '}
        actions={
          <>
            {/* Toggle All */}
            <IconButton label={anyExpanded ? 'Згорнути всі' : 'Розгорнути всі'} tone="gold" onClick={toggleAllExpanded}>
              <motion.span animate={{ rotate: anyExpanded ? 180 : 0 }} transition={spring} className="flex">
                <FiChevronDown size={22} />
              </motion.span>
            </IconButton>
            {/* Refresh */}
            <IconButton label="Оновити" tone="tint" onClick={fetchOrders} disabled={ordersLoading}>
              <FiRefreshCw size={19} className={ordersLoading ? 'animate-spin' : ''} />
            </IconButton>
          </>
        }
      />

      {/* Search + sort */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-4">
        <SearchField
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Пошук за клієнтом, статусом або товаром"
          className="flex-1"
        />
        {/* Segmented sort control (works on every screen size) */}
        <div className="flex p-0.5 rounded-[10px] bg-fill h-10 self-start sm:self-auto" role="group" aria-label="Сортування">
          {sortOptions.map(o => {
            const active = sortConfig.key === o.key
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => requestSort(o.key)}
                aria-pressed={active}
                className={`relative px-3 text-footnote font-medium rounded-[8px] transition-colors ${active ? 'text-label' : 'text-label-secondary hover:text-label'}`}
              >
                {active && (
                  <motion.span layoutId="orders-sort" className="absolute inset-0 rounded-[8px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]" transition={spring} />
                )}
                <span className="relative inline-flex items-center gap-0.5">
                  {o.label}
                  {active && (sortConfig.direction === 'asc' ? <FiChevronUp size={13} strokeWidth={3} /> : <FiChevronDown size={13} strokeWidth={3} />)}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Loading State */}
      {ordersLoading ? (
        <Spinner className="py-16" label="Завантаження" />
      ) : filteredOrders.length === 0 ? (
        <EmptyState title="Замовлень немає" text={searchTerm ? `За запитом «${searchTerm}» нічого не знайдено.` : 'Нові замовлення з’являться тут.'} />
      ) : (
        <motion.ul className="space-y-3" initial="hidden" animate="visible" variants={listVariants}>
          {filteredOrders.map((o, idx) => {
            const number = totalOrders - idx
            const total = computeTotal(o)
            const statusLabel =
              statuses.find(s => s.value === o.status)?.label || o.status
            const open = isExpanded(o._id)

            return (
              <motion.li
                key={o._id}
                layout="position"
                className="surface shadow-card overflow-hidden"
                variants={itemVariants}
              >
                {/* Summary row */}
                <div className="p-4 grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[56px_150px_minmax(0,1fr)_120px_150px_auto] gap-x-4 gap-y-2 items-center">
                  <span className="hidden lg:block text-subhead text-label-secondary tabular">#{number}</span>
                  <span className="hidden lg:block text-subhead tabular">{dayjs(o.createdAt).format('DD.MM.YYYY HH:mm')}</span>

                  <div className="min-w-0">
                    <p className="text-caption text-label-secondary tabular lg:hidden">
                      #{number} · {dayjs(o.createdAt).format('DD.MM.YYYY HH:mm')}
                    </p>
                    <p className="text-headline truncate">{o.userName}</p>
                    <p className="text-footnote text-label-secondary">
                      <a
                        href={`tel:${o.userPhone.replace(/[^\d+]/g, '')}`}
                        className="text-tint tabular hover:underline underline-offset-2"
                      >
                        {o.userPhone}
                      </a>
                      <span className="mx-1.5">·</span>
                      <span className="break-words">{o.userStreet}</span>
                    </p>
                  </div>

                  <div className="text-right lg:order-none">
                    <p className="text-headline tabular">{total} ₴</p>
                    <p className="text-caption text-label-secondary">{o.products.length} {plural(o.products.length, 'товар', 'товари', 'товарів')}</p>
                  </div>

                  {/* Status: native select styled as a coloured pill */}
                  <div className="col-span-2 lg:col-span-1 flex items-center gap-2 lg:justify-center">
                    <label className="relative">
                      <span className="sr-only">Статус</span>
                      <select
                        value={o.status}
                        onChange={e => changeStatus(o._id, e.target.value)}
                        className={`appearance-none h-8 pl-3 pr-8 rounded-full text-footnote font-semibold cursor-pointer outline-none transition-colors ${statusSelectTone[o.status] || 'bg-fill text-label'}`}
                      >
                        {statuses.map(s => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <FiChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-70" />
                    </label>
                    <span className="sr-only">{statusLabel}</span>

                    <div className="ml-auto flex items-center gap-1 lg:hidden">
                      <IconButton size="sm" label={open ? 'Згорнути' : 'Розгорнути'} tone="gold" onClick={() => toggleExpand(o._id)}>
                        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring} className="flex"><FiChevronDown size={18} /></motion.span>
                      </IconButton>
                      <IconButton size="sm" label="Видалити замовлення" tone="red" onClick={() => deleteOrder(o._id)}>
                        <FiTrash2 size={16} />
                      </IconButton>
                    </div>
                  </div>

                  <div className="hidden lg:flex items-center justify-end gap-1">
                    <IconButton size="sm" label={open ? 'Згорнути' : 'Розгорнути'} tone="gold" onClick={() => toggleExpand(o._id)}>
                      <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring} className="flex"><FiChevronDown size={18} /></motion.span>
                    </IconButton>
                    <IconButton size="sm" label="Видалити замовлення" tone="red" onClick={() => deleteOrder(o._id)}>
                      <FiTrash2 size={16} />
                    </IconButton>
                  </div>
                </div>

                {/* Products (expand / collapse) */}
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.25, 0.1, 0.25, 1] }}
                      className="overflow-hidden"
                    >
                      <ul className="mx-4 hairline-t">
                        {o.products.map((p, i) => (
                          <li
                            key={i}
                            className="flex items-center gap-3 py-2.5 [&+&]:hairline-t"
                          >
                            <span className="flex-1 min-w-0 break-words text-subhead">
                              {p.name}
                            </span>
                            <div className="text-right whitespace-nowrap">
                              <div className="text-subhead font-medium tabular">{computeSubtotal(p)} ₴</div>
                              <div className="text-caption text-label-secondary tabular">
                                {round1(computeSubtotal(p) / (p.price || 1))} × {p.price} ₴
                              </div>
                            </div>
                            <IconButton size="sm" label="Видалити товар із замовлення" tone="red" onClick={() => removeItem(o._id, p.productId)}>
                              <FiTrash2 size={15} />
                            </IconButton>
                          </li>
                        ))}
                      </ul>
                      <div className="px-4 py-3 hairline-t bg-grouped/60 flex justify-between items-baseline">
                        <span className="text-subhead text-label-secondary">Всього</span>
                        <span className="text-headline tabular">{total} ₴</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            )
          })}
        </motion.ul>
      )}
      {ConfirmUI}
    </div>
  )
}
