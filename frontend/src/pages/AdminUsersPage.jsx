// frontend/src/pages/AdminUsersPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import api from '../api/api'
import { useNotification } from '../context/NotificationContext'
import dayjs from 'dayjs'
import { FiRefreshCw, FiCheck, FiTrash2, FiX, FiDownload, FiKey } from 'react-icons/fi'
import { useConfirm } from '../hooks/useConfirm'
import ServerStatus from '../components/ServerStatus'
import { PageHeader, Spinner, SearchField, IconButton, Button, Pill, SortTh, EmptyState, LoadError, plural, listVariants, itemVariants } from '../components/ui'
import { errorText, errorReason } from '../utils/errorText'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: 'role', direction: 'ascending' })
  const { addNotification } = useNotification()
  const [confirm, ConfirmUI] = useConfirm()

  const [loadError, setLoadError] = useState(null)
  const fetchUsers = useCallback(async () => {
    setRefreshing(true)
    try {
      const { data } = await api.get('/users')
      setUsers(data)
      setLoadError(null)
    } catch (err) {
      setLoadError(errorReason(err))
    } finally {
      setRefreshing(false)
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const computeDays = u =>
    u.role === 'admin'
      ? Infinity
      : Math.max(0, dayjs().diff(dayjs(u.createdAt), 'day'))

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return users
    const t = searchTerm.toLowerCase()
    return users.filter(u =>
      u.surname.toLowerCase().includes(t) ||
      u.phone.includes(t) ||
      u.street.toLowerCase().includes(t)
    )
  }, [users, searchTerm])

  const sortedUsers = useMemo(() => {
    const arr = [...filtered]
    const getKey = u => {
      switch (sortConfig.key) {
        case 'user': return u.surname.toLowerCase()
        case 'phone': return u.phone
        case 'street': return u.street.toLowerCase()
        case 'role': return u.role
        case 'isApproved': return u.isApproved ? 1 : 0
        case 'days': return computeDays(u)
        default: return ''
      }
    }
    arr.sort((a, b) => {
      const aK = getKey(a), bK = getKey(b)
      if (aK < bK) return sortConfig.direction === 'ascending' ? -1 : 1
      if (aK > bK) return sortConfig.direction === 'ascending' ? 1 : -1
      return 0
    })
    return arr
  }, [filtered, sortConfig])

  const requestSort = key =>
    setSortConfig(prev => ({
      key,
      direction:
        prev.key === key && prev.direction === 'ascending'
          ? 'descending'
          : 'ascending'
    }))
  const approveUser = async id => {
    try {
      const { data } = await api.patch(`/users/${id}/approve`)
      setUsers(us => us.map(u => u._id === data._id ? data : u))
      addNotification('Користувача підтверджено')
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося підтвердити користувача'))
    }
  }
  const deleteUser = async u => {
    const id = u._id
    if (u.role === 'admin') {
      addNotification('Неможливо видалити адміністратора')
      return
    }

    const confirmed = await confirm({
      title: 'Видалити користувача?',
      subject: u.surname,
      detail: u.phone,
      text: 'Обліковий запис буде видалено назавжди.',
    })
    if (!confirmed) return

    try {
      await api.delete(`/users/${id}`)
      setUsers(us => us.filter(u => u._id !== id))
      addNotification('Користувача видалено')
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося видалити користувача'))
    }
  }

  const approveReset = async id => {
    try {
      await api.patch(`/auth/forgot-password/${id}/approve`)
      addNotification('Запит на скидання пароля підтверджено')
      fetchUsers()
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося підтвердити скидання пароля'))
    }
  }
  const rejectReset = async id => {
    try {
      await api.patch(`/auth/forgot-password/${id}/reject`)
      addNotification('Запит на скидання пароля відхилено')
      fetchUsers()
    } catch (err) {
      addNotification(errorText(err, 'Не вдалося відхилити скидання пароля'))
    }
  }
  const handleDownloadBackup = async () => {
    try {
      const response = await api.get('/backup', {
        responseType: 'blob',
      })

      const blob = response.data

      // Формуємо назву файлу: backup-03-07-2025_14-32.zip
      const now = new Date()
      const day = String(now.getDate()).padStart(2, '0')
      const month = String(now.getMonth() + 1).padStart(2, '0')
      const year = now.getFullYear()
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')

      const fileName = `backup-${day}-${month}-${year}_${hours}-${minutes}.zip`

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Помилка завантаження резервної копії:', err)
      addNotification(errorText(err, 'Не вдалося завантажити резервну копію'))
    }
  }

  const sortDir = sortConfig.direction
  const pendingResets = users.filter(u => u.resetRequested).length
  const pendingApprovals = users.filter(u => !u.isApproved).length
  const daysLabel = d => (d === Infinity ? '∞' : `${d} ${plural(d, 'день', 'дні', 'днів')}`)

  const actions = (u, compact) => (
    <div className={`flex items-center gap-1 ${compact ? 'flex-wrap justify-end' : 'justify-end'}`}>
      {u.resetRequested && (
        <>
          <Button size="sm" variant="tinted" onClick={() => approveReset(u._id)} title="Підтвердити скидання">
            <FiKey size={13} /> Скинути
          </Button>
          <IconButton size="sm" tone="gold" label="Відхилити скидання" onClick={() => rejectReset(u._id)}>
            <FiX size={17} />
          </IconButton>
        </>
      )}
      {!u.isApproved && (
        <Button size="sm" onClick={() => approveUser(u._id)} title="Підтвердити користувача">
          <FiCheck size={14} strokeWidth={3} /> Підтвердити
        </Button>
      )}
      {u.role !== 'admin' && (
        <IconButton size="sm" tone="red" label="Видалити користувача" onClick={() => deleteUser(u)}>
          <FiTrash2 size={16} />
        </IconButton>
      )}
    </div>
  )

  return (
    <div>
      {/* Header */}
      <PageHeader
        title="Користувачі"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-3 min-h-[1lh]">
            {!loading && <span>{`${users.length} ${plural(users.length, 'користувач', 'користувачі', 'користувачів')}`}</span>}
            <ServerStatus />
          </span>
        }
        actions={
          <>
            <IconButton label="Завантажити резервну копію" tone="blue" onClick={handleDownloadBackup}>
              <FiDownload size={20} />
            </IconButton>
            <IconButton label="Оновити" tone="tint" onClick={fetchUsers} disabled={refreshing}>
              <FiRefreshCw size={19} className={(loading || refreshing) ? 'animate-spin' : ''} />
            </IconButton>
          </>
        }
      />

      {/* Things that need the admin's attention */}
      {!loading && (pendingApprovals > 0 || pendingResets > 0) && (
        <div className="flex flex-wrap gap-2 mb-4">
          {pendingApprovals > 0 && <Pill tone="orange">Очікують підтвердження: {pendingApprovals}</Pill>}
          {pendingResets > 0 && <Pill tone="blue">Запити на скидання пароля: {pendingResets}</Pill>}
        </div>
      )}

      {/* Search */}
      <SearchField
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Пошук за прізвищем, телефоном або адресою"
        className="mb-4"
      />

      {/* Loading */}
      {loading ? (
        <Spinner className="py-16" label="Завантаження користувачів" />
      ) : loadError ? (
        <LoadError title="Не вдалося завантажити користувачів" reason={loadError} onRetry={fetchUsers} />
      ) : sortedUsers.length === 0 ? (
        <EmptyState title="Нікого не знайдено" text={searchTerm ? `За запитом «${searchTerm}» користувачів немає.` : undefined} />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block surface shadow-card overflow-x-auto">
            <table className="min-w-full text-subhead">
              <thead className="hairline-b">
                <tr>
                  <SortTh label="Прізвище" active={sortConfig.key === 'user'} direction={sortDir} onClick={() => requestSort('user')} />
                  <SortTh label="Телефон" active={sortConfig.key === 'phone'} direction={sortDir} onClick={() => requestSort('phone')} />
                  <SortTh label="Адреса" active={sortConfig.key === 'street'} direction={sortDir} onClick={() => requestSort('street')} />
                  <SortTh label="Роль" active={sortConfig.key === 'role'} direction={sortDir} onClick={() => requestSort('role')} />
                  <SortTh label="Статус" align="center" active={sortConfig.key === 'isApproved'} direction={sortDir} onClick={() => requestSort('isApproved')} />
                  <SortTh label="Дні" align="center" active={sortConfig.key === 'days'} direction={sortDir} onClick={() => requestSort('days')} />
                  <th className="px-3 py-2.5 text-footnote font-semibold text-label-secondary text-right">Дії</th>
                </tr>
              </thead>
              <tbody>
                {sortedUsers.map(u => {
                  const days = computeDays(u)
                  return (
                    <tr key={u._id} className={`[&+&]:hairline-t transition-colors ${u.resetRequested || !u.isApproved ? 'bg-[rgba(255,149,0,0.05)]' : 'hover:bg-black/[0.02]'}`}>
                      <td className="px-3 py-2.5 font-medium">{u.surname}</td>
                      <td className="px-3 py-2.5">
                        <a
                          href={`tel:${u.phone.replace(/[^\d+]/g, '')}`}
                          className="text-tint tabular hover:underline underline-offset-2"
                        >
                          {u.phone}
                        </a>
                      </td>
                      <td className="px-3 py-2.5 text-label-secondary">{u.street}</td>
                      <td className="px-3 py-2.5">
                        {u.role === 'admin' ? <Pill tone="green">admin</Pill> : <span className="text-label-secondary">{u.role}</span>}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {u.isApproved
                          ? <FiCheck className="inline text-tint" size={18} strokeWidth={2.6} aria-label="Підтверджено" />
                          : <FiX className="inline text-sys-red" size={18} strokeWidth={2.6} aria-label="Не підтверджено" />}
                      </td>
                      <td className="px-3 py-2.5 text-center tabular text-label-secondary">
                        {days === Infinity ? '∞' : days}
                      </td>
                      <td className="px-3 py-2">{actions(u)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <motion.ul className="md:hidden surface shadow-card overflow-hidden" variants={listVariants} initial="hidden" animate="visible">
            {sortedUsers.map(u => {
              const days = computeDays(u)
              return (
                <motion.li key={u._id} variants={itemVariants} className="p-4 [&+&]:hairline-t">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="flex items-center gap-2 text-headline">
                        <span className="truncate">{u.surname}</span>
                        {u.role === 'admin' && <Pill tone="green">admin</Pill>}
                        {!u.isApproved && <Pill tone="orange">новий</Pill>}
                      </p>
                      <a
                        href={`tel:${u.phone.replace(/[^\d+]/g, '')}`}
                        className="text-subhead text-tint tabular"
                      >
                        {u.phone}
                      </a>
                      <p className="text-footnote text-label-secondary break-words">{u.street}</p>
                      <p className="mt-0.5 text-caption text-label-tertiary">{daysLabel(days)}</p>
                    </div>
                  </div>
                  {(u.resetRequested || !u.isApproved || u.role !== 'admin') && (
                    <div className="mt-3">{actions(u, true)}</div>
                  )}
                </motion.li>
              )
            })}
          </motion.ul>
        </>
      )}
      {ConfirmUI}
    </div>
  )
}
