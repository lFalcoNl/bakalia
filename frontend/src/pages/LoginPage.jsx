// frontend/src/pages/LoginPage.jsx
import React, { useState, useContext } from 'react';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import api from '../api/api';
import { motion, AnimatePresence } from 'framer-motion';
import AuthShell, { FieldGroup, groupInput } from '../components/ui/AuthShell';
import { Button } from '../components/ui';

export default function LoginPage() {
  const { login } = useContext(AuthContext);
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [phone, setPhone] = useState('+380');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isReset, setIsReset] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatPhone = v => {
    const d = v.replace(/\D/g, '');
    const rest = d.length > 3 ? d.slice(3, 12) : '';
    return '+380' + rest;
  };
  const handlePhoneChange = e => setPhone(formatPhone(e.target.value));

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(phone, password);
      navigate(from, { replace: true });
    } catch (err) {
      addNotification(err.response?.data?.message || 'Помилка при вході');
    } finally { setLoading(false); }
  };

  const handleReset = async e => {
    e.preventDefault();

    if (newPassword !== confirm) {
      addNotification('Паролі не збігаються');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { phone, newPassword, confirm });
      addNotification('Запит на скидання створено. Очікуйте підтвердження.');
      setIsReset(false);
    } catch (err) {
      addNotification(err.response?.data?.message || 'Не вдалося подати запит. Спробуйте пізніше.');
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <AuthShell
      title={isReset ? 'Відновлення пароля' : 'Вхід'}
      subtitle={isReset
        ? 'Вкажіть номер і новий пароль. Адміністратор підтвердить запит.'
        : 'Бакалійний двір'}
    >
      <form onSubmit={isReset ? handleReset : handleLogin} className="space-y-5">
        <FieldGroup>
          <label className="block">
            <span className="sr-only">Телефон</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="+380XXXXXXXXX"
              className={`${groupInput} tabular`}
              required
            />
          </label>

          <AnimatePresence initial={false} mode="popLayout">
            {isReset ? (
              <motion.div
                key="reset"
                className="[&>*+*]:hairline-t"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Новий пароль (мін. 8 символів)"
                  className={groupInput}
                  required
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Підтвердіть пароль"
                  className={groupInput}
                  required
                />
              </motion.div>
            ) : (
              <motion.div
                key="login"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Пароль"
                  className={groupInput}
                  required
                />
              </motion.div>
            )}
          </AnimatePresence>
        </FieldGroup>

        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading
            ? 'Зачекайте…'
            : isReset
              ? 'Запитати скидання'
              : 'Увійти'}
        </Button>

        <div className="text-center text-subhead">
          {isReset ? (
            <button
              type="button"
              onClick={() => setIsReset(false)}
              className="h-11 px-3 rounded-full text-tint hover:bg-tint-soft transition-colors"
            >
              Повернутись до входу
            </button>
          ) : (
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setIsReset(true)}
                className="h-11 px-3 -ml-3 rounded-full text-tint hover:bg-tint-soft transition-colors"
              >
                Забули пароль?
              </button>
              <NavLink to="/register" className="h-11 px-3 -mr-3 inline-flex items-center rounded-full text-tint font-semibold hover:bg-tint-soft transition-colors">
                Реєстрація
              </NavLink>
            </div>
          )}
        </div>
      </form>
    </AuthShell>
  );
}
