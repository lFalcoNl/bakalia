// Turns a failed request into a sentence that says why it failed.
const BY_STATUS = {
  400: 'Сервер не прийняв дані. Перевірте введене.',
  401: 'Сесія закінчилась. Увійдіть ще раз.',
  403: 'Немає доступу до цієї дії.',
  404: 'Потрібні дані не знайдено.',
  409: 'Такі дані вже існують.',
  413: 'Файл або запит завеликий.',
  429: 'Забагато спроб. Зачекайте кілька хвилин.',
  502: 'Сервер тимчасово недоступний. Спробуйте за кілька хвилин.',
  503: 'Сервер тимчасово недоступний. Спробуйте за кілька хвилин.',
  504: 'Сервер тимчасово недоступний. Спробуйте за кілька хвилин.',
}

export function errorReason(err) {
  const res = err?.response
  if (res) {
    const text = res.data?.message || res.data?.msg
    // Only messages written for people; technical English ones get a general reason
    if (typeof text === 'string' && /[а-яіїєґ]/i.test(text)) return text
    return BY_STATUS[res.status] || (res.status >= 500 ? 'Помилка на сервері. Спробуйте за кілька хвилин.' : `Помилка ${res.status}.`)
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'Немає інтернету. Перевірте з’єднання.'
  if (err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT') {
    const method = (err.config?.method || 'get').toLowerCase()
    // The server may have finished the change after we stopped waiting
    return method === 'get' || /\/auth\/login$/.test(err.config?.url || '')
      ? 'Сервер не відповідає. Спробуйте за хвилину.'
      : 'Сервер не відповів вчасно. Перевірте, чи зміни збереглися, перш ніж повторювати.'
  }
  if (err?.isAxiosError) return 'Немає зв’язку із сервером. Спробуйте за кілька хвилин.'
  return 'Щось пішло не так. Оновіть сторінку.'
}

// "Не вдалося увійти. База даних тимчасово недоступна."
export function errorText(err, action) {
  const reason = errorReason(err)
  return action ? `${action}. ${reason}` : reason
}
