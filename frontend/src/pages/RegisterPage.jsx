// frontend/src/pages/RegisterPage.jsx
import React, { useState, useContext } from 'react'
import { useNotification } from '../context/NotificationContext'
import { AuthContext } from '../context/AuthContext'
import { useNavigate, NavLink } from 'react-router-dom'
import AuthShell, { FieldGroup, FieldRow, PrefixSelect, ApprovalNote } from '../components/ui/AuthShell'
import { PhoneDigits, PhoneHint } from '../components/ui/PhoneField'
import { isValidLocal } from '../utils/phone'
import { Button } from '../components/ui'
import { PasswordField, PasswordStrength, MatchHint } from '../components/ui/PasswordField'
import { passwordIsValid } from '../utils/passwordPolicy'

export default function RegisterPage() {
  const { register } = useContext(AuthContext)
  const { addNotification } = useNotification()
  const navigate = useNavigate()

  const [surname, setSurname] = useState('')
  const [settlementType, setSettlementType] = useState('м.')
  const [settlementName, setSettlementName] = useState('')
  const [streetType, setStreetType] = useState('вул.')
  const [streetName, setStreetName] = useState('')
  const [phoneDigits, setPhoneDigits] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    if (!isValidLocal(phoneDigits)) {
      setPhoneTouched(true)
      addNotification('Перевірте номер телефону: 9 цифр після +380')
      return
    }
    if (!passwordIsValid(password)) {
      addNotification('Пароль має містити щонайменше 8 символів, літери та цифри')
      return
    }
    if (password !== confirmPassword) {
      addNotification('Паролі не співпадають')
      return
    }
    const street = `${settlementType}${settlementName}, ${streetType} ${streetName}`
    try {
      const { data } = await register({ surname, street, phone: '+380' + phoneDigits, password })
      addNotification(data.message || data.msg || 'Реєстрація пройшла успішно')
      navigate('/login', { replace: true })
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.msg || 'Помилка при реєстрації'
      addNotification(msg)
    }
  }

  const rowInput = 'w-full h-full px-3 bg-transparent text-body text-label placeholder:text-label-tertiary outline-none focus:bg-[rgba(30,107,58,0.05)] transition-colors'

  return (
    <AuthShell title="Реєстрація">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FieldGroup>
          <FieldRow label="Прізвище" labelClassName="text-label">
            <input
              type="text"
              autoComplete="family-name"
              placeholder="Ваше прізвище"
              aria-label="Прізвище"
              value={surname}
              onChange={e => setSurname(e.target.value)}
              className={rowInput}
              required
            />
          </FieldRow>
          <FieldRow label="+380" labelClassName="text-label tabular">
            <PhoneDigits
              digits={phoneDigits}
              onChange={setPhoneDigits}
              onBlur={() => phoneDigits && setPhoneTouched(true)}
              invalid={phoneTouched && !isValidLocal(phoneDigits)}
            />
          </FieldRow>
        </FieldGroup>
        <PhoneHint digits={phoneDigits} show={phoneTouched} />

        <FieldGroup>
          <FieldRow label={
            <PrefixSelect
              value={settlementType}
              onChange={setSettlementType}
              ariaLabel="Тип населеного пункту"
              options={[{ value: 'м.', label: 'місто' }, { value: 'с.', label: 'село' }]}
            />
          }>
            <input
              type="text"
              autoComplete="address-level2"
              placeholder="Населений пункт"
              aria-label="Населений пункт"
              value={settlementName}
              onChange={e => setSettlementName(e.target.value)}
              className={rowInput}
              required
            />
          </FieldRow>
          <FieldRow label={
            <PrefixSelect
              value={streetType}
              onChange={setStreetType}
              ariaLabel="Тип вулиці"
              options={['вул.', 'просп.', 'пров.', 'бульв.', 'пл.'].map(v => ({ value: v, label: v }))}
            />
          }>
            <input
              type="text"
              autoComplete="address-line1"
              placeholder="Вулиця і будинок"
              aria-label="Вулиця і будинок"
              value={streetName}
              onChange={e => setStreetName(e.target.value)}
              className={rowInput}
              required
            />
          </FieldRow>
        </FieldGroup>

        <FieldGroup>
          <PasswordField
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Пароль"
          />
          <PasswordField
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Повторіть пароль"
          />
        </FieldGroup>

        <PasswordStrength password={password} />
        <MatchHint password={password} confirm={confirmPassword} />

        <ApprovalNote>
          Після реєстрації акаунт перевіряє адміністратор. Увійти можна буде лише після його підтвердження.
        </ApprovalNote>

        <Button type="submit" size="lg" className="w-full">
          Зареєструватися
        </Button>

        <p className="text-center text-subhead text-label-secondary">
          Вже є акаунт?{' '}
          <NavLink to="/login" className="text-tint font-semibold hover:underline underline-offset-4">
            Увійти
          </NavLink>
        </p>
      </form>
    </AuthShell>
  )
}
