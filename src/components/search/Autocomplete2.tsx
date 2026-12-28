'use client'
import React, { createElement, Fragment, ReactNode, useEffect, useRef, useState, type JSX } from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'

import { autocomplete, AutocompleteOptions, AutocompleteApi } from '@algolia/autocomplete-js'
import '@algolia/autocomplete-theme-classic'

interface AutocompleteProps extends Partial<AutocompleteOptions<any>> {
  queryParams?: {
    text: string
    data: any
  }
  label?: string | JSX.Element
  placeholder?: string
  open?: boolean
  onCancel?: () => void
  detached?: boolean
  resultContainer?: (children: ReactNode[]) => ReactNode
}
/**
 * Autocomplete widget based on Algolia Autocomplete.
 * @param props
 */
export const Autocomplete2 = ({ label, open = false, onCancel, detached = true, queryParams, classNames, resultContainer, ...otherProps }: AutocompleteProps): JSX.Element => {
  const containerRef = useRef<HTMLDivElement>(null)
  const t = useTranslations('Search')
  const [panel, setPanel] = useState<React.ReactPortal | null>(null)
  const [search, setSearch] = useState<AutocompleteApi<any> | null>(null)

  useEffect(() => {
    if (containerRef.current == null) {
      return undefined
    }

    const search = autocomplete({
      openOnFocus: true,
      translations: {
        detachedCancelButtonText: t('cancel'),
        clearButtonTitle: t('clear'),
        submitButtonTitle: t('submit')
      },
      classNames: { ...AA_DEFAULT_CLASSES, ...classNames },
      defaultActiveItemId: 0,
      container: containerRef.current,
      renderer: { createElement, Fragment, render: () => {} },
      onStateChange: props => {
        if (props.prevState.isOpen && !props.state.isOpen) {
          if (onCancel != null) onCancel()
        }
      },
      detachedMediaQuery: detached ? '' : 'none',
      render ({ children, sections }, root) {
        // Keep the detached panel inside the application's locale and router providers.
        setPanel(createPortal(resultContainer != null ? resultContainer(sections) : children, root))
      },
      ...otherProps
    })

    setSearch(search)

    return () => {
      if (search != null) {
        search.destroy()
      }
    }
  }, [])

  useEffect(() => {
    if (search != null) {
      search.setIsOpen(open)
    }
  }, [open])

  const onClickHandler = (): void => {
    if (search != null) {
      search.setIsOpen(true)
    }
  }

  return (
    <>
      <div className='z-40 inline-flex xl:w-full' ref={containerRef} onClick={onClickHandler}>{label}</div>
      {panel}
    </>
  )
}

// For customization see algolia.css
export const AA_DEFAULT_CLASSES = {
  item: 'aa-default-mobile-item',
  form: 'aa-default-mobile-form',
  submitButton: 'aa-default-mobile-submit-button',
  detachedSearchButton: 'aa-default-mobile-trigger-btn',
  detachedSearchButtonIcon: 'aa-default-mobile-trigger-btn-icon',
  detachedCancelButton: 'aa-default-mobile-cancel-button',
  detachedSearchButtonPlaceholder: 'aa-default-mobile-placeholder'
}
