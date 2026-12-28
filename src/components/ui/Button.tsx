import React, { type JSX } from 'react'
import { Link } from '@/i18n/navigation'

export const Button: React.FC<any> = ({ label, onClick, className }) => {
  return (
    <button
      className={`${className as string} btn whitespace-nowrap 
      ${'btn-secondary'} ${'px-4'}`}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

export interface LinkButtonProps {
  href: string
  children: JSX.Element | JSX.Element[] | string
  className: string
  linkProps?: any
  buttonProps?: any
}

/**
 * Make URL link looks like a button.  In most cases you should try to use
 * HTML `<a href=` for external link and NextJS `Link` for client-side routing.
 */
export const LinkButton = ({ href, children, className, linkProps, buttonProps }: LinkButtonProps): any => {
  if (href == null) {
    return null
  }
  if (href.startsWith('http')) {
    return (
      <a href={href} {...linkProps}>
        <button className={className} {...buttonProps}>
          {children}
        </button>
      </a>
    )
  }
  return (
    (
      <Link href={href} {...linkProps}>

        <button className={className} {...buttonProps}>
          {children}
        </button>

      </Link>
    )
  )
}
