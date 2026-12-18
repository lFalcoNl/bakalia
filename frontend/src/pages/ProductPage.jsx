import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/api'
import { PageHeader, Spinner } from '../components/ui'
import { formatMoney } from '../utils/pricing'

export default function ProductPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)

  useEffect(() => {
    let isMounted = true

    api.get(`/products/${id}`)
      .then(res => {
        if (isMounted) setProduct(res.data)
      })
      .catch(err => {
        console.error(`Помилка завантаження товару з id=${id}:`, err)
        // Optionally show notification here
      })

    return () => {
      isMounted = false
    }
  }, [id])
  

  if (!product) return <Spinner className="py-24" label="Завантаження" />

  return (
    <div>
      <PageHeader back title={product.name} />
      <div className="surface shadow-card p-4 sm:p-6 grid sm:grid-cols-[minmax(0,360px)_1fr] gap-6">
        <img src={product.image} alt={product.name} className="w-full aspect-square object-cover rounded-2xl bg-fill" />
        <dl className="text-body space-y-3">
          <div><dt className="text-footnote text-label-secondary">Ціна</dt><dd className="text-title2 tabular">{formatMoney(product.price)} ₴</dd></div>
          <div><dt className="text-footnote text-label-secondary">Код</dt><dd>{product.code}</dd></div>
          <div><dt className="text-footnote text-label-secondary">Категорія</dt><dd>{product.category}</dd></div>
        </dl>
      </div>
    </div>
  )
}
