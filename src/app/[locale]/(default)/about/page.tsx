import type { Metadata } from 'next'
import { alternates } from '@/i18n/metadata'
import { requireLocale } from '@/i18n/requireLocale'
import type { LocaleProps } from '@/i18n/routing'
import React, { ReactNode } from 'react'

import { Hero } from './components/Hero'
import { About } from './components/About'

export default function AboutPage (): ReactNode {
  return (
    <article>
      <Hero />
      <About />
    </article>
  )
}

export async function generateMetadata ({ params }: LocaleProps): Promise<Metadata> {
  return { alternates: alternates('/about', requireLocale((await params).locale)) }
}
