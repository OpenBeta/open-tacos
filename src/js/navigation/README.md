# Translating the navigation

The language selector lives below the OpenBeta logo in the footer. It changes the navigation in the default layout, including the mobile menu. Route names, user contributions and page content stay in their original language.

The first render is in English. After hydration the browser uses the first supported language in its preference list, so `es-MX` selects Spanish. A manual choice takes priority on future visits when local storage is available.

## Adding a language

1. Copy `en.json` to a file named for the language code. Translate the values and keep the keys. Leave product names and link destinations alone.
2. Import the file in `NavigationLanguage.tsx` and add it to `messages`. TypeScript checks for missing English keys.
3. Add an option in `PageFooter.tsx` with the language's own name. Use its code for both `value` and `lang`.
4. Exercise the selector in `navigationLanguage.test.tsx`. Check the menu at narrow widths, then reload to verify the saved choice.

## Spanish example

This preview shows the header and footer together with sample data and no page content.

![Spanish navigation with the language selector under the footer logo](navigation-es.png)
