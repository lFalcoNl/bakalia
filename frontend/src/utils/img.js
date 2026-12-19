// Product photos are stored on Cloudinary at full size (up to a few MB).
// Ask Cloudinary for a copy no wider than it is shown, in WebP/AVIF where the
// browser supports it: usually 10-100 times smaller. Other URLs pass through.
const UPLOAD = '/image/upload/'

export function imgUrl(url, width) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes(UPLOAD)) return url
  const [head, tail] = url.split(UPLOAD)
  // Already transformed (a segment like w_400,... before the version)
  if (/^[a-z]{1,3}_[^/]*\//.test(tail) && !/^v\d+\//.test(tail)) return url
  return `${head}${UPLOAD}f_auto,q_auto,c_limit,w_${Math.round(width)}/${tail}`
}

// src + srcSet for an image shown `cssWidth` pixels wide: sharp on 2x screens,
// and 3x screens get the 2x copy (the difference is not visible, the size is)
export function imgProps(url, cssWidth) {
  const src = imgUrl(url, cssWidth * 2)
  if (src === url) return { src: url }
  return { src, srcSet: `${imgUrl(url, cssWidth)} 1x, ${src} 2x` }
}
