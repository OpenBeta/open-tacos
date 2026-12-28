import { useTranslations } from 'next-intl'
import type { Translator } from '@/i18n/translator'
import RangeSlider from './RangeSlider'
import { RadiusRange } from '../../js/types'

/**
 * Range slider for radius filter
 */
export const RadiusRangeSlider: React.FC<any> = ({ onChange, defaultValue }) => {
  const t = useTranslations()
  return (
    <RangeSlider
      step={null}
      marks={radiusMarks(t)}
      max={4}
      pushable={1} // enforce at least 1 range apart
      defaultValue={defaultValue}
      onChange={(range) =>
        onChange(sliderRangeToStore(range as number[]))}
    />
  )
}

export const prettifyLabel = (t: Translator, range: RadiusRange): string => {
  const [min, max] = range.rangeIndices
  if (min === 0 && max > min) {
    return t('Filters.within', { distance: RADIUS_DEF[max].miles })
  }
  return t('Filters.distance', { min: RADIUS_DEF[min].miles, max: RADIUS_DEF[max].miles })
}

export const sliderRangeToStore = (rangeIndices: number[]): RadiusRange => ({
  rangeMeters: [RADIUS_DEF[rangeIndices[0]].value,
    RADIUS_DEF[rangeIndices[1]].value],
  rangeIndices
})

export const radiusRangeToString = (t: Translator, range: RadiusRange): { min: string, max: string } => ({
  min: radiusMarks(t)[range.rangeIndices[0]].label,
  max: radiusMarks(t)[range.rangeIndices[1]].label
})

const RADIUS_DEF = [
  { value: 0, miles: 0 },
  { value: 48000, miles: 30 },
  { value: 96000, miles: 60 },
  { value: 160000, miles: 100 },
  { value: 240000, miles: 150 }
]

type RadiusDefType = Record<number, { label: string, value: number, miles: number }>

const radiusMarks = (t: Translator): RadiusDefType => ({
  0: {
    label: t('Filters.center'),
    ...RADIUS_DEF[0]
  },
  1: {
    label: t('Filters.thirty'),
    ...RADIUS_DEF[1]
  },
  2: {
    label: t('Filters.sixty'),
    ...RADIUS_DEF[2]
  },
  3: {
    label: t('Filters.hundred'),
    ...RADIUS_DEF[3]
  },
  4: {
    label: t('Filters.far'),
    ...RADIUS_DEF[4]
  }
})
