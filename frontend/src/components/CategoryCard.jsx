import React, { useState, useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { FiChevronRight } from 'react-icons/fi'

const MIN_DELAY = 200
const MAX_WAIT = 2000

export default function CategoryCard({ category, index = 0 }) {
    const [isLoaded, setIsLoaded] = useState(false)
    const [imgError, setImgError] = useState(false)
    const [showName, setShowName] = useState(false)

    const to = `/category/${category.slug}`

    const fallbackTimeout = useRef(null)
    const showNameTimeout = useRef(null)
    const loadStart = useRef(null)

    useEffect(() => {
        setIsLoaded(false)
        setImgError(false)
        setShowName(false)
        loadStart.current = Date.now()

        // Safety fallback — show image anyway if nothing triggers
        fallbackTimeout.current = setTimeout(() => {
            setIsLoaded(true)
        }, MAX_WAIT)

        return () => {
            clearTimeout(fallbackTimeout.current)
            clearTimeout(showNameTimeout.current)
        }
    }, [category.image])

    const handleLoad = () => {
        clearTimeout(fallbackTimeout.current)
        const elapsed = Date.now() - loadStart.current
        const delay = Math.max(0, MIN_DELAY - elapsed)

        setTimeout(() => {
            setIsLoaded(true)
        }, delay)
    }

    const handleError = () => {
        clearTimeout(fallbackTimeout.current)
        setImgError(true)
        showNameTimeout.current = setTimeout(() => {
            setShowName(true)
        }, 300)
    }

    return (
        <NavLink
            to={to}
            aria-label={category.name}
            className={({ isActive }) => `
        group relative block h-full rounded-3xl overflow-hidden bg-white
        shadow-card transition-[transform,box-shadow] duration-300 ease-ios-out
        hover:shadow-lift hover:-translate-y-0.5 active:scale-[0.97] active:duration-150
        ${isActive ? 'ring-2 ring-tint' : ''}
      `}
        >
            <div className="w-full aspect-square relative bg-fill">
                {/* Skeleton shimmer */}
                {!isLoaded && !imgError && (
                    <div className="absolute inset-0 bg-gradient-to-r from-black/[0.04] via-black/[0.08] to-black/[0.04] bg-[length:200%_100%] animate-shimmer z-0" />
                )}

                {/* Image if no error */}
                {!imgError && (
                    <img
                        src={category.image}
                        alt={category.name}
                        loading={index < 8 ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={handleLoad}
                        onError={handleError}
                        className={`
                absolute inset-0 w-full h-full object-cover
                transition-[opacity,transform,filter] duration-500 ease-ios-out
                group-hover:scale-[1.03]
                ${isLoaded ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-105 blur-sm'}
              `}
                    />
                )}

                {/* Name fallback (shown only after shimmer timeout or error) */}
                {(imgError || (!isLoaded && showName)) && (
                    <div className="absolute inset-0 flex items-center justify-center text-center p-3 z-10">
                        <span className="text-headline text-label">{category.name}</span>
                    </div>
                )}
            </div>
        </NavLink>
    )
}

/* Compact row for the list view: photo, full name, chevron */
export function CategoryRow({ category, index = 0 }) {
    const [loaded, setLoaded] = useState(false)
    const [failed, setFailed] = useState(false)

    return (
        <NavLink
            to={`/category/${category.slug}`}
            className="group flex items-center gap-3 h-full min-h-[76px] p-2.5 pr-3 rounded-2xl bg-white shadow-card transition-[transform,box-shadow] duration-300 ease-ios-out hover:shadow-lift active:scale-[0.98] active:duration-150"
        >
            <div className="relative w-14 h-14 flex-shrink-0 rounded-xl overflow-hidden bg-fill">
                {!loaded && !failed && (
                    <div className="absolute inset-0 bg-gradient-to-r from-black/[0.04] via-black/[0.08] to-black/[0.04] bg-[length:200%_100%] animate-shimmer" />
                )}
                {!failed && (
                    <img
                        src={category.image}
                        alt=""
                        loading={index < 10 ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={() => setLoaded(true)}
                        onError={() => setFailed(true)}
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                    />
                )}
            </div>
            <span className="flex-1 min-w-0 text-headline text-label leading-snug">{category.name}</span>
            <FiChevronRight size={20} className="flex-shrink-0 text-label-tertiary transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
        </NavLink>
    )
}
