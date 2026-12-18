// frontend/src/pages/RegisterPage.jsx
import React, { useState, useContext } from 'react'
import { useNotification } from '../context/NotificationContext'
import { AuthContext } from '../context/AuthContext'
import { useNavigate, NavLink } from 'react-router-dom'
import AuthShell, { FieldGroup, groupInput } from '../components/ui/AuthShell'
import { Button } from '../components/ui'

const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7
         -1.274 4.057-5.064 7-9.542 7z" />
  </svg>
)

const EyeOffIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7
         a9.958 9.958 0 012.223-3.607M6.1 6.1A9.958 9.958 0 0112 5c4.478 0 
         8.268 2.943 9.542 7a10.05 10.05 0 01-.777 2.082M3 3l18 18" />
  </svg>
)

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
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handlePhoneChange = e => {
    const digits = e.target.value.replace(/\D/g, '')
    const rest = digits.length > 3 ? digits.slice(3, 12) : ''
    setPhone('+380' + rest)
  }

  const handleSubmit = async e => {
    e.preventDefault()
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

  const eyeBtn = 'absolute inset-y-0 right-0 w-12 flex items-center justify-center text-label-secondary hover:text-label transition-colors'
  const prefixSelect = 'h-[50px] pl-4 pr-1 bg-transparent text-body text-tint font-medium outline-none cursor-pointer appearance-none'

  return (
    <AuthShell
      title="Реєстрація"
      subtitle="Після реєстрації адміністратор підтвердить ваш акаунт."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <p className="px-4 mb-1.5 text-footnote text-label-secondary">Контакти</p>
          <FieldGroup>
            <input
              type="text"
              autoComplete="family-name"
              placeholder="Прізвище"
              value={surname}
              onChange={e => setSurname(e.target.value)}
              className={groupInput}
              required
            />
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+380XXXXXXXXX"
              value={phone}
              onChange={handlePhoneChange}
              className={`${groupInput} tabular`}
              pattern="\+380\d{9}"
              required
            />
          </FieldGroup>
        </div>

        <div>
          <p className="px-4 mb-1.5 text-footnote text-label-secondary">Адреса</p>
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
                placeholder="Назва вулиці"
                value={streetName}
                onChange={e => setStreetName(e.target.value)}
                className={`${groupInput} flex-1 min-w-0`}
                required
              />
            </div>
          </FieldGroup>
        </div>

        <div>
          <p className="px-4 mb-1.5 text-footnote text-label-secondary">Пароль</p>
          <FieldGroup>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Пароль (мін. 8 символів)"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={`${groupInput} pr-12`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className={eyeBtn}
                aria-label={showPassword ? 'Сховати пароль' : 'Показати пароль'}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>

            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Підтвердіть пароль"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className={`${groupInput} pr-12`}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(v => !v)}
                className={eyeBtn}
                aria-label={showConfirm ? 'Сховати підтвердження' : 'Показати підтвердження'}
              >
                {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </FieldGroup>
        </div>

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
