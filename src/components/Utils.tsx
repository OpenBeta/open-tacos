import { ReactNode } from 'react'
import Link from 'next/link'

interface AtagWrapperProps {
  href: string | null
  children: ReactNode
  className?: string
}
/**
 * Conditionally wrap a component with a Next.js link.
 */
export const ATagWrapper: React.FC<AtagWrapperProps> = ({ href, children, className }) => {
  return href == null
    ? (<>{children}</>)
    : (<Link href={href} className={className}>{children}</Link>)
}
