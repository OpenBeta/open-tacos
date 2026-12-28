import { type JSX } from 'react'
import { SectionContainer } from '../components/AreaAndClimb/EditAreaContainers'

/**
 * Loading skeleton for the edit area route. This boundary sits above the
 * [slug] layout so it can render immediately while page data is loading.
 */
export default function Loading (): JSX.Element {
  return (
    <SectionContainer id='loading'>
      <div className='card card-compact card-bordered w-full h-56 bg-base-300/20' />
      <div className='card card-compact card-bordered w-full h-56 bg-base-300/20' />
      <div className='card card-compact card-bordered w-full h-56 bg-base-300/20' />
    </SectionContainer>
  )
}
