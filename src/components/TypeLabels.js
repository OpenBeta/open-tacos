import { useTranslations } from 'next-intl'
import React from 'react'
// import "./styles.css";

const Chip = (props) => (
  <span {...props} className='chip'>
    {props.children}
  </span>
)
export const LabelMap = ({ types }) => {
  const t = useTranslations()
  const _IconMap = {
    sport: <Chip style={{ backgroundColor: '#c5dedd' }}>{t('Common.sport')}</Chip>,
    trad: <Chip style={{ backgroundColor: '#ff9b85' }}>{t('Common.trad')}</Chip>,
    tr: <Chip style={{ backgroundColor: '#fff1e6' }}>TR</Chip>,
    boulder: <Chip style={{ backgroundColor: '#ffee93' }}>{t('Common.boulder')}</Chip>,
    aid: <Chip style={{ backgroundColor: '#fde2e4' }}>{t('Common.aid')}</Chip>
  }

  return (
    <div>
      {Object.keys(types).reduce((accumulator, key, idx) => {
        if (types[key] && _IconMap[key]) {
          // const Icon = _IconMap[key];
          accumulator.push(<span key={idx}>{_IconMap[key]}</span>)
        }
        return accumulator
      }, [])}
    </div>
  )
}
