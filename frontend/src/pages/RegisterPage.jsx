// frontend/src/pages/RegisterPage.jsx
import React, { useState, useContext } from 'react'
import { useNotification } from '../context/NotificationContext'
import { AuthContext } from '../context/AuthContext'
import { useNavigate, NavLink } from 'react-router-dom'
import AuthShell, { FieldGroup, groupInput, ApprovalNote } from '../components/ui/AuthShell'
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
  const [phone, setPhone] = useState('+380')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const handlePhoneChange = e => {
    const digits = e.target.value.replace(/\D/g, '')
    const rest = digits.length > 3 ? digits.slice(3, 12) : ''
    setPhone('+380' + rest)
  }

  const handleSubmit = async e => {
    e.preventDefault()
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
      const { data } = await register({ surname, street, phone, password })
      addNotification(data.message || data.msg || 'Реєстрація пройшла успішно')
      navigate('/login', { replace: true })
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.msg || 'Помилка при реєстрації'
      addNotification(msg)
    }
  }

  const prefixSelect = 'h-[50px] pl-4 pr-1 bg-transparent text-body text-tint font-medium outline-none cursor-pointer appearance-none'

  return (
    <AuthShell title="Реєстрація">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FieldGroup>
          <input
            type="text"
            autoComplete="family-name"
            placeholder="Прізвище"
            aria-label="Прізвище"
            value={surname}
            onChange={e => setSurname(e.target.value)}
            className={groupInput}
            required
          />
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Телефон"
            aria-label="Телефон"
            value={phone}
            onChange={handlePhoneChange}
            className={`${groupInput} tabular`}
            pattern="\+380\d{9}"
            required
          />
        </FieldGroup>

        <FieldGroup>
          <div className="flex items-center">
            <select
              value={settlementType}
              onChange={e => setSettlementType(e.target.value)}
              className={prefixSelect}
              aria-label="Тип населеного пункту"
            >
              <option value="м.">місто</option>
              <option value="с.">село</option>
            </select>
            <span className="w-px h-6 bg-separator" aria-hidden="true" />
            <input
              type="text"
              autoComplete="address-level2"
              placeholder="Населений пункт"
              aria-label="Населений пункт"
              value={settlementName}
              onChange={e => setSettlementName(e.target.value)}
              className={`${groupInput} flex-1 min-w-0`}
              required
            />
          </div>
          <div className="flex items-center">
            <select
              value={streetType}
              onChange={e => setStreetType(e.target.value)}
              className={prefixSelect}
              aria-label="Тип вулиці"
            >
              <option value="вул.">вул.</option>
              <option value="просп.">просп.</option>
              <option value="пров.">пров.</option>
              <option value="бульв.">бульв.</option>
              <option value="пл.">пл.</option>
            </select>
            <span className="w-px h-6 bg-separator" aria-hidden="true" />
            <input
              type="text"
              autoComplete="address-line1"
              placeholder="Вулиця і будинок"
              aria-label="Вулиця і будинок"
              value={streetName}
              onChange={e => setStreetName(e.target.value)}
              className={`${groupInput} flex-1 min-w-0`}
              required
            />
          </div>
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
