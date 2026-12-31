import React from 'react'

// Vite/vinext POC stand-in for next/image.
// vinext ignores next.config.js `images.loader`/`loaderFile`, so recreate the
// app's CDN loader (src/image-loader.js) in a plain <img> wrapper.

interface StaticImageData {
  src: string
  width?: number
  height?: number
}

interface LoaderProps {
  src: string
  width: number
  quality?: number
}

export type ImageProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  src: string | StaticImageData
  alt: string
  width?: number | string
  height?: number | string
  fill?: boolean
  priority?: boolean
  quality?: number
  sizes?: string
  loader?: (props: LoaderProps) => string
  unoptimized?: boolean
}

const DEVICE_SIZES = [640, 750, 828, 1080, 1200, 1920, 2048, 3840]
const IMAGE_SIZES = [32, 48, 64, 96, 128, 256, 384]

function cdnLoader ({ src, width, quality }: LoaderProps): string {
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/_next/')
  ) {
    return src
  }
  const cdn = process.env.NEXT_PUBLIC_CDN_URL ?? ''
  return `${cdn}${src}?w=${width}&q=${quality ?? 75}`
}

const Image = React.forwardRef<HTMLImageElement, ImageProps>(function Image ({
  src: srcProp,
  alt,
  width,
  height,
  fill = false,
  priority = false,
  quality = 75,
  sizes,
  loader,
  unoptimized = false,
  className,
  style,
  loading,
  ...rest
}, ref) {
  const staticData = typeof srcProp === 'object' && srcProp !== null ? srcProp : null
  const src = staticData != null ? staticData.src : String(srcProp ?? '')
  const resolvedWidth = width ?? staticData?.width
  const resolvedHeight = height ?? staticData?.height
  const imgLoader = loader ?? cdnLoader

  if (unoptimized || src.startsWith('data:') || src.startsWith('blob:')) {
    return (
      <img
        ref={ref}
        src={src}
        alt={alt}
        width={fill ? undefined : resolvedWidth}
        height={fill ? undefined : resolvedHeight}
        loading={loading ?? (priority ? 'eager' : 'lazy')}
        fetchPriority={priority ? 'high' : undefined}
        decoding='async'
        className={className}
        style={getStyle(fill, style)}
        {...rest}
      />
    )
  }

  const numericWidth = typeof resolvedWidth === 'number' ? resolvedWidth : undefined
  const widths = fill
    ? [...new Set([...IMAGE_SIZES, ...DEVICE_SIZES])].sort((a, b) => a - b)
    : [...new Set([
        ...IMAGE_SIZES.filter(w => numericWidth == null || w <= numericWidth * 2),
        ...(numericWidth != null ? [numericWidth] : [])
      ])].sort((a, b) => a - b)
  const fallbackWidth = fill ? 1200 : (numericWidth ?? 1200)
  const srcSet = widths
    .filter(w => w > 0)
    .map(w => `${imgLoader({ src, width: w, quality })} ${w}w`)
    .join(', ')

  return (
    <img
      ref={ref}
      src={imgLoader({ src, width: fallbackWidth, quality })}
      srcSet={srcSet}
      sizes={sizes ?? (fill ? '100vw' : undefined)}
      alt={alt}
      width={fill ? undefined : resolvedWidth}
      height={fill ? undefined : resolvedHeight}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      fetchPriority={priority ? 'high' : undefined}
      decoding='async'
      className={className}
      style={getStyle(fill, style)}
      {...rest}
    />
  )
})

function getStyle (
  fill: boolean,
  style?: React.CSSProperties
): React.CSSProperties | undefined {
  if (!fill) return style
  return {
    position: 'absolute',
    height: '100%',
    width: '100%',
    inset: 0,
    color: 'transparent',
    ...style
  }
}

export default Image
