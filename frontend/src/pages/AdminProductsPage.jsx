// frontend/src/pages/AdminProductsPage.jsx
import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../api/api'
import { useNotification } from '../context/NotificationContext'
import dayjs from 'dayjs'
import { categories } from '../constants/categories'
import { useNavigate } from 'react-router-dom'
import {
  FiPrinter,
  FiRefreshCw,
  FiEdit2,
  FiTrash2,
  FiCheck,
  FiX,
  FiPlus,
  FiChevronDown,
  FiImage,
} from 'react-icons/fi'
import { useConfirm } from '../hooks/useConfirm'
import { formatMoney } from '../utils/pricing'
import ServerStatus from '../components/ServerStatus'
import { PageHeader, Spinner, SearchField, Button, IconButton, SortTh, EmptyState, LoadError, plural, spring, longListVariants, longItemVariants } from '../components/ui'
import useProgressiveList from '../hooks/useProgressiveList'
import useMediaQuery from '../hooks/useMediaQuery'
import { AdminProductSkeletons } from '../components/ui/Skeletons'
import { imgProps } from '../utils/img'
import { getCached, setCached } from '../utils/listCache'
import { errorText, errorReason } from '../utils/errorText'

export default function AdminProductsPage() {
  const { addNotification } = useNotification()
  const navigate = useNavigate()

  // The last loaded list shows at once on a repeat visit; a fresh one loads behind it
  const [products, setProducts] = useState(() => getCached('products') || [])
  const [productsLoading, setProductsLoading] = useState(() => !getCached('products'))
  useEffect(() => { if (products.length) setCached('products', products) }, [products])
  const [refreshing, setRefreshing] = useState(false)

  // Search filter
  const [search, setSearch] = useState('')

  // Add-form state
  const [form, setForm] = useState({
    name: '',
    price: '',
    category: categories[0].name,
    minOrder: 1,
    wholesalePrice: '',
    wholesaleMinQty: '',
  })
  const [file, setFile] = useState(null)

  // Edit-form state
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [editFile, setEditFile] = useState(null)

  // Why the list could not be loaded, while there is nothing to show
  const [loadError, setLoadError] = useState(null)

  // ConfirmModal
  const [confirm, ConfirmUI] = useConfirm()

  // Load products
  useEffect(() => {
    let mounted = true
    api
      .get('/products')
      .then(r => mounted && setProducts(r.data))
      .catch(err => mounted && setLoadError(errorReason(err)))
      .finally(() => mounted && setProductsLoading(false))
    return () => { mounted = false }
  }, [])

  // Refresh products
  const refreshProducts = async () => {
    setRefreshing(true)
    try {
      const { data } = await api.get('/products')
      setProducts(data)
      setLoadError(null)
    } catch (err) {
      if (products.length) addNotification(errorText(err, 'Не вдалося оновити товари'))
      else setLoadError(errorReason(err))
    } finally {
      setRefreshing(false)
    }
  }
  // Avalidate wholesale
  const validateWholesale = (price, minOrder, wholesalePrice, wholesaleMinQty) => {
    if (Number(price) === 0) {
      return null
    }
    if (wholesalePrice !== '' && Number(wholesalePrice) >= Number(price)) {
      return 'Оптова ціна повинна бути меншою за звичайну'
    }

    if (wholesaleMinQty !== '' && Number(wholesaleMinQty) < Number(minOrder)) {
      return 'Оптова кількість не може бути меншою за мінімальне замовлення'
    }

    return null
  }

  // Add a product
  const handleAdd = async e => {
    e.preventDefault()

    const error = validateWholesale(
      form.price,
      form.minOrder,
      form.wholesalePrice,
      form.wholesaleMinQty
    )

    if (error) {
      addNotification(error)
      return
    }
    try {
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => body.append(k, v))
      if (file) body.append('image', file)
      const { data: newProd } = await api.post('/products', body)
      setProducts([newProd, ...products])
      setForm({
        name: '',
        price: '',
        category: categories[0].name,
        minOrder: 1,
        wholesalePrice: '',
        wholesaleMinQty: '',
      })

      setFile(null)
      addNotification('Товар додано')
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося додати товар'))
    }
  }

  // Delete a product
  const deleteProduct = async product => {
    const id = product._id
    const confirmed = await confirm({
      title: 'Видалити товар?',
      photos: [product.image],
      subject: product.name,
      detail: Number(product.price) > 0 ? `${formatMoney(product.price)} ₴` : undefined,
      text: 'Товар зникне з магазину назавжди.',
    })
    if (!confirmed) return
    try {
      await api.delete(`/products/${id}`)
      setProducts(products.filter(p => p._id !== id))
      addNotification('Товар видалено')
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося видалити товар'))
    }
  }

  // Start editing
  const startEdit = p => {
    setEditingId(p._id)
    setEditForm({
      name: p.name,
      price: p.price,
      category: p.category,
      minOrder: p.minOrder,
      wholesalePrice: p.wholesalePrice ?? '',
      wholesaleMinQty: p.wholesaleMinQty ?? '',
    })

    setEditFile(null)
  }
  const cancelEdit = () => setEditingId(null)
  const handleEditChange = e => {
    const { name, value } = e.target
    setEditForm(prev => ({ ...prev, [name]: value }))
  }

  // Save edits
  const saveEdit = async id => {
    const error = validateWholesale(
      editForm.price,
      editForm.minOrder,
      editForm.wholesalePrice,
      editForm.wholesaleMinQty
    )

    if (error) {
      addNotification(error)
      return
    }
    try {
      const body = new FormData()
      Object.entries(editForm).forEach(([k, v]) => body.append(k, v))
      if (editFile) body.append('image', editFile)
      const { data: updated } = await api.put(`/products/${id}`, body)
      setProducts(products.map(p => (p._id === id ? updated : p)))
      setEditingId(null)
      addNotification('Товар оновлено')
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося оновити товар'))
    }
  }

  // Sorting
  const [sortConfig, setSortConfig] = useState({ key: 'updatedAt', direction: 'desc' })
  const requestSort = key => {
    setSortConfig(prev =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    )
  }
  const sortedProducts = useMemo(() => {
    const arr = [...products]
    arr.sort((a, b) => {
      let A, B
      switch (sortConfig.key) {
        case 'name':
          A = a.name.toLowerCase(); B = b.name.toLowerCase(); break
        case 'category':
          A = a.category.toLowerCase(); B = b.category.toLowerCase(); break
        case 'price':
        case 'minOrder':
          A = a[sortConfig.key]; B = b[sortConfig.key]; break
        case 'updatedAt':
          A = new Date(a.updatedAt).getTime()
          B = new Date(b.updatedAt).getTime(); break
        default:
          return 0
      }
      if (A < B) return sortConfig.direction === 'asc' ? -1 : 1
      if (A > B) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return arr
  }, [products, sortConfig])

  // Search filter
  const displayed = useMemo(() => {
    if (!search.trim()) return sortedProducts
    const term = search.toLowerCase()
    return sortedProducts.filter(p =>
      p.name.toLowerCase().includes(term) ||
      p.category.toLowerCase().includes(term)
    )
  }, [search, sortedProducts])

  // Hundreds of rows: draw the first part now, the next ones while scrolling,
  // and only the layout this screen uses (table on desktop, cards on phones)
  const { visible, hasMore, sentinelRef } = useProgressiveList(displayed, 40)
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  // UI-only state: is the "new product" form expanded
  const [addOpen, setAddOpen] = useState(false)

  const Label = ({ children }) => (
    <span className="block mb-1 px-1 text-footnote text-label-secondary">{children}</span>
  )
  const dash = null
  const sortDir = sortConfig.direction

  const editActions = p => (
    editingId === p._id ? (
      <>
        <IconButton label="Зберегти" tone="tint" size="sm" onClick={() => saveEdit(p._id)}>
          <FiCheck size={18} strokeWidth={2.6} />
        </IconButton>
        <IconButton label="Відмінити" size="sm" onClick={cancelEdit}>
          <FiX size={18} />
        </IconButton>
      </>
    ) : (
      <>
        <IconButton label="Редагувати" tone="blue" size="sm" onClick={() => startEdit(p)}>
          <FiEdit2 size={16} />
        </IconButton>
        <IconButton label="Видалити" tone="red" size="sm" onClick={() => deleteProduct(p)}>
          <FiTrash2 size={16} />
        </IconButton>
      </>
    )
  )

  const photoPicker = (
    <label className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full bg-fill text-footnote font-medium text-tint cursor-pointer hover:bg-fill-strong transition-colors">
      <FiImage size={15} />
      {editFile ? 'Обрано' : 'Фото'}
      <input
        type="file"
        accept="image/*"
        onChange={e => setEditFile(e.target.files[0])}
        className="hidden"
      />
    </label>
  )

  return (
    <div className="flex flex-col">
      {/* HEADER */}
      <PageHeader
        title="Товари"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-3 min-h-[1lh]">
            {!productsLoading && <span>{`${products.length} ${plural(products.length, 'товар', 'товари', 'товарів')}`}</span>}
            <ServerStatus />
          </span>
        }
        actions={
          <>
            <IconButton label="Переглянути друковану таблицю" tone="blue" onClick={() => navigate('/admin/print')}>
              <FiPrinter size={20} />
            </IconButton>
            <IconButton label="Оновити товари" tone="tint" onClick={refreshProducts} disabled={productsLoading || refreshing}>
              <FiRefreshCw size={19} className={(productsLoading || refreshing) ? 'animate-spin' : ''} />
            </IconButton>
          </>
        }
      />

      {/* ADD FORM (disclosure) */}
      <section className="surface shadow-card mb-6 overflow-hidden">
        <button
          type="button"
          onClick={() => setAddOpen(o => !o)}
          aria-expanded={addOpen}
          className="w-full flex items-center gap-3 px-4 h-14 text-left hover:bg-black/[0.02] transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-tint text-white flex items-center justify-center"><FiPlus size={18} strokeWidth={2.6} /></span>
          <span className="flex-1 text-headline">Новий товар</span>
          <motion.span animate={{ rotate: addOpen ? 180 : 0 }} transition={spring} className="text-label-secondary">
            <FiChevronDown size={20} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {addOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="overflow-hidden"
            >
              <form
                onSubmit={handleAdd}
                className="hairline-t p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-4"
              >
                {/* NAME */}
                <label className="sm:col-span-2">
                  <Label>Назва</Label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className="field"
                    required
                  />
                </label>

                {/* CATEGORY */}
                <label className="sm:col-span-2">
                  <Label>Категорія</Label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                    className="select"
                  >
                    {categories.map(c => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                {/* PRICE */}
                <label>
                  <Label>Ціна, ₴</Label>
                  <input
                    name="price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={form.price}
                    onChange={e => {
                      const v = e.target.value
                      setForm({
                        ...form,
                        price: v === '' ? '' : Math.max(0, Number(v)),
                        // keep bulk logical
                        wholesalePrice:
                          form.wholesalePrice && Number(v) && Number(form.wholesalePrice) >= Number(v)
                            ? Number(v) - 1
                            : form.wholesalePrice,
                      })
                    }}
                    placeholder="0"
                    className="field tabular"
                    required
                  />
                </label>

                {/* MIN ORDER */}
                <label>
                  <Label>Мін. кількість</Label>
                  <input
                    name="minOrder"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={form.minOrder}
                    onChange={e => {
                      const v = Math.max(1, Number(e.target.value))
                      setForm(prev => ({
                        ...prev,
                        minOrder: v,
                        wholesaleMinQty:
                          prev.wholesaleMinQty && prev.wholesaleMinQty < v
                            ? v
                            : prev.wholesaleMinQty,
                      }))
                    }}
                    placeholder="1"
                    className="field tabular"
                    required
                  />
                </label>

                {/* WHOLESALE PRICE */}
                <label>
                  <Label>Оптова ціна, ₴</Label>
                  <input
                    name="wholesalePrice"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    value={form.wholesalePrice}
                    onChange={e => {
                      const v = e.target.value
                      const num = v === '' ? '' : Math.max(1, Number(v))
                      setForm({
                        ...form,
                        wholesalePrice:
                          num !== '' && form.price && num >= form.price
                            ? Number(form.price) - 1
                            : num,
                      })
                    }}
                    placeholder="Необов’язково"
                    className="field tabular"
                  />
                </label>

                {/* WHOLESALE MIN QTY */}
                <label>
                  <Label>Опт від, шт</Label>
                  <input
                    name="wholesaleMinQty"
                    type="number"
                    inputMode="numeric"
                    min={form.minOrder}
                    value={form.wholesaleMinQty}
                    onChange={e => {
                      const v = e.target.value
                      setForm({ ...form, wholesaleMinQty: v === '' ? '' : Number(v) })
                    }}
                    onBlur={() => {
                      if (form.wholesaleMinQty !== '' && form.wholesaleMinQty < form.minOrder) {
                        setForm(f => ({ ...f, wholesaleMinQty: f.minOrder }))
                      }
                    }}
                    placeholder={`≥ ${form.minOrder}`}
                    className="field tabular"
                  />
                </label>

                {/* IMAGE */}
                <label className="sm:col-span-2 lg:col-span-4 flex items-center gap-3 h-14 px-4 rounded-xl border border-dashed border-separator cursor-pointer hover:bg-black/[0.02] transition-colors">
                  <FiImage size={20} className="text-tint flex-shrink-0" />
                  <span className={`flex-1 truncate text-subhead ${file ? 'text-label' : 'text-label-secondary'}`}>
                    {file ? file.name : 'Додати фото (JPG, PNG, WEBP, до 10 МБ)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={e => setFile(e.target.files[0])}
                    className="hidden"
                  />
                </label>

                {/* SUBMIT */}
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <Button type="submit" className="w-full sm:w-auto">
                    <FiPlus size={18} /> Додати товар
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* SEARCH */}
      <SearchField
        value={search}
        onChange={setSearch}
        placeholder="Пошук за назвою або категорією"
        className="mb-4"
      />

      {/* TABLE OR LOADER */}
      {productsLoading ? (
        <AdminProductSkeletons desktop={isDesktop} />
      ) : loadError ? (
        <LoadError title="Не вдалося завантажити товари" reason={loadError} onRetry={refreshProducts} />
      ) : displayed.length === 0 ? (
        <EmptyState title="Нічого не знайдено" text={search ? `За запитом «${search}» товарів немає.` : undefined} />
      ) : (
        <>
          {/* Desktop table */}
          {isDesktop && <div className="surface shadow-card overflow-x-auto">
            <table className="min-w-full text-subhead">
              <thead className="hairline-b">
                <tr>
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-center w-12">#</th>
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-center w-16">Фото</th>
                  <SortTh label="Назва" active={sortConfig.key === 'name'} direction={sortDir} onClick={() => requestSort('name')} />
                  <SortTh label="Категорія" active={sortConfig.key === 'category'} direction={sortDir} onClick={() => requestSort('category')} />
                  <SortTh label="Ціна" align="right" active={sortConfig.key === 'price'} direction={sortDir} onClick={() => requestSort('price')} />
                  <SortTh label="Мін. к-сть" align="center" active={sortConfig.key === 'minOrder'} direction={sortDir} onClick={() => requestSort('minOrder')} />
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-right">Опт. ціна</th>
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-center">Опт від</th>
                  <SortTh label="Оновлено" active={sortConfig.key === 'updatedAt'} direction={sortDir} onClick={() => requestSort('updatedAt')} />
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-right">Дія</th>
                </tr>
              </thead>

              <tbody>
                {visible.map((p, idx) => {
                  const isEditing = editingId === p._id
                  const rowNumber = displayed.length - idx
                  return (
                    <tr key={p._id} className={`[&+&]:hairline-t transition-colors ${isEditing ? 'bg-tint-soft' : 'hover:bg-black/[0.02]'}`}>
                      <td className="px-3 py-2 text-center text-label-secondary tabular">{rowNumber}</td>
                      <td className="px-3 py-2 text-center">
                        {isEditing ? photoPicker : (
                          <img
                            {...imgProps(p.image || '/images/categories/nophoto.png', 40)}
                            alt={p.name}
                            loading="lazy"
                            decoding="async"
                            width={40}
                            height={40}
                            className="h-10 w-10 object-cover rounded-lg mx-auto bg-fill"
                          />
                        )}
                      </td>
                      <td className="px-3 py-2 align-middle max-w-[200px] xl:max-w-[340px]">
                        {isEditing ? (
                          <input
                            name="name"
                            value={editForm.name}
                            onChange={handleEditChange}
                            className="field field-sm"
                          />
                        ) : (
                          <span className="block break-words whitespace-pre-wrap">{p.name}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-label-secondary">
                        {isEditing ? (
                          <select
                            name="category"
                            value={editForm.category}
                            onChange={handleEditChange}
                            className="select field-sm pr-8"
                          >
                            {categories.map(c => (
                              <option key={c.name} value={c.name}>{c.name}</option>
                            ))}
                          </select>
                        ) : p.category}
                      </td>
                      <td className="px-3 py-2 text-right tabular font-medium">
                        {isEditing ? (
                          <input
                            name="price"
                            type="number"
                            value={editForm.price}
                            onChange={handleEditChange}
                            className="field field-sm w-24 text-right"
                          />
                        ) : `${formatMoney(p.price)} ₴`}
                      </td>
                      <td className="px-3 py-2 text-center tabular">
                        {isEditing ? (
                          <input
                            name="minOrder"
                            type="number"
                            min="1"
                            value={editForm.minOrder}
                            onChange={handleEditChange}
                            className="field field-sm w-20 text-center"
                          />
                        ) : p.minOrder}
                      </td>
                      {/* ✅ ОПТ ЦІНА */}
                      <td className="px-3 py-2 text-right tabular text-gold">
                        {isEditing ? (
                          <input
                            name="wholesalePrice"
                            type="number"
                            min="1"
                            value={editForm.wholesalePrice || ''}
                            onChange={handleEditChange}
                            placeholder="опт ціна"
                            className="field field-sm w-24 text-right"
                          />
                        ) : (p.wholesalePrice ? `${formatMoney(p.wholesalePrice)} ₴` : dash)}
                      </td>
                      {/* ✅ ОПТ К.СТЬ */}
                      <td className="px-3 py-2 text-center tabular">
                        {isEditing ? (
                          <input
                            name="wholesaleMinQty"
                            type="number"
                            min="1"
                            value={editForm.wholesaleMinQty || ''}
                            onChange={handleEditChange}
                            placeholder="опт від"
                            className="field field-sm w-20 text-center"
                          />
                        ) : (p.wholesaleMinQty ? p.wholesaleMinQty : dash)}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="tabular">{dayjs(p.updatedAt).format('DD.MM.YYYY')}</span>
                        <span className="block text-caption text-label-secondary tabular">
                          {dayjs(p.updatedAt).format('HH:mm')}
                        </span>
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">{editActions(p)}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>}

          {/* Phone & tablet cards */}
          {!isDesktop && <motion.ul className="grid sm:grid-cols-2 gap-3" variants={longListVariants} initial="hidden" animate="visible">
            {visible.map((p, idx) => {
              const isEditing = editingId === p._id
              const rowNumber = displayed.length - idx
              return (
                <motion.li
                  key={p._id}
                  variants={longItemVariants}
                  custom={idx}
                  className={`surface shadow-card p-3 ${isEditing ? 'ring-2 ring-tint/40' : ''}`}
                >
                  <div className="flex gap-3">
                    <img
                      {...imgProps(p.image || '/images/categories/nophoto.png', 64)}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      width={64}
                      height={64}
                      className="h-16 w-16 object-cover rounded-xl bg-fill flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <input name="name" value={editForm.name} onChange={handleEditChange} className="field field-sm" aria-label="Назва" />
                      ) : (
                        <p className="text-subhead font-medium break-words">{p.name}</p>
                      )}
                      <p className="mt-0.5 text-caption text-label-secondary">
                        №{rowNumber} · {p.category} · {dayjs(p.updatedAt).format('DD.MM.YYYY HH:mm')}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1 -mr-1 -mt-1">{editActions(p)}</div>
                  </div>

                  {isEditing ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="col-span-2"><Label>Категорія</Label>
                        <select name="category" value={editForm.category} onChange={handleEditChange} className="select field-sm pr-8">
                          {categories.map(c => (<option key={c.name} value={c.name}>{c.name}</option>))}
                        </select>
                      </label>
                      <label><Label>Ціна</Label><input name="price" type="number" inputMode="decimal" value={editForm.price} onChange={handleEditChange} className="field field-sm" /></label>
                      <label><Label>Мін. к-сть</Label><input name="minOrder" type="number" inputMode="numeric" min="1" value={editForm.minOrder} onChange={handleEditChange} className="field field-sm" /></label>
                      <label><Label>Опт. ціна</Label><input name="wholesalePrice" type="number" inputMode="decimal" min="1" value={editForm.wholesalePrice || ''} onChange={handleEditChange} placeholder="опт ціна" className="field field-sm" /></label>
                      <label><Label>Опт від</Label><input name="wholesaleMinQty" type="number" inputMode="numeric" min="1" value={editForm.wholesaleMinQty || ''} onChange={handleEditChange} placeholder="опт від" className="field field-sm" /></label>
                      <div className="col-span-2">{photoPicker}</div>
                    </div>
                  ) : (
                    <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
                      <div className="rounded-xl bg-grouped py-1.5"><dt className="text-caption text-label-secondary">Ціна</dt><dd className="text-subhead font-semibold tabular">{formatMoney(p.price)}</dd></div>
                      <div className="rounded-xl bg-grouped py-1.5"><dt className="text-caption text-label-secondary">Мін.</dt><dd className="text-subhead tabular">{p.minOrder}</dd></div>
                      <div className="rounded-xl bg-grouped py-1.5"><dt className="text-caption text-label-secondary">Опт</dt><dd className="text-subhead tabular text-gold">{(p.wholesalePrice && formatMoney(p.wholesalePrice)) || <span className="text-label-tertiary">немає</span>}</dd></div>
                      <div className="rounded-xl bg-grouped py-1.5"><dt className="text-caption text-label-secondary">Від</dt><dd className="text-subhead tabular">{p.wholesaleMinQty || <span className="text-label-tertiary">немає</span>}</dd></div>
                    </dl>
                  )}
                </motion.li>
              )
            })}
          </motion.ul>}

          {/* Reaching this loads the next part of the list */}
          {hasMore && (
            <div ref={sentinelRef} className="py-6 flex justify-center" aria-hidden="true">
              <Spinner size={22} />
            </div>
          )}
        </>
      )}
      {ConfirmUI}
    </div>
  )
}
