'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import en from './en.json'
import es from './es.json'

const messages = { en, es } satisfies Record<string, typeof en>
type Language = keyof typeof messages
const preferenceKey = 'openbeta-navigation-language'

function isLanguage (value: string | null): value is Language {
  return value != null && Object.prototype.hasOwnProperty.call(messages, value)
}

function preferredLanguage (): Language {
  try {
    const saved = localStorage.getItem(preferenceKey)
    if (isLanguage(saved)) return saved
  } catch {
    // Storage may be blocked. Browser preferences still work.
  }

  for (const locale of navigator.languages) {
    const language = locale.split('-')[0].toLowerCase()
    if (isLanguage(language)) return language
  }
  return 'en'
}

interface NavigationLanguage {
  language: Language
  text: typeof en
  changeLanguage: (value: string) => void
}

const NavigationContext = createContext<NavigationLanguage>({
  language: 'en',
  text: en,
  changeLanguage: () => {}
})

export const useNavigationLanguage = (): NavigationLanguage => useContext(NavigationContext)

export const NavigationLanguageProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  // Match the server's English markup on the first render.
  const [language, setLanguage] = useState<Language>('en')
  useEffect(() => setLanguage(preferredLanguage()), [])

  const changeLanguage = (value: string): void => {
    if (!isLanguage(value)) return
    setLanguage(value)
    try {
      localStorage.setItem(preferenceKey, value)
    } catch {
      // Keep the selection for this visit even if it cannot be saved.
    }
  }

  return (
    <NavigationContext.Provider value={{ language, text: messages[language], changeLanguage }}>
      {children}
    </NavigationContext.Provider>
  )
}
