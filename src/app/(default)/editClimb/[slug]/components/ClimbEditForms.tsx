'use client'

import { useSession } from 'next-auth/react'
import { SectionContainer } from '@/app/(default)/components/AreaAndClimb/EditAreaContainers'
import { ClimbNameForm } from './ClimbNameForm'
import { ClimbDescriptionForm } from './ClimbDescriptionForm'
import { ClimbLocationForm } from './ClimbLocationForm'
import { ClimbProtectionForm } from './ClimbProtectionForm'

interface ClimbEditFormsProps {
  id: string
  parentId: string
  name: string
  description?: string | null
  location?: string | null
  protection?: string | null
}

export function ClimbEditForms ({
  id,
  parentId,
  name,
  description,
  location,
  protection
}: ClimbEditFormsProps): React.ReactElement {
  const { data: session, status } = useSession({ required: true })
  const accessToken = session?.accessToken

  if (status === 'loading' || accessToken == null) {
    return <div>Loading edit forms...</div>
  }

  return (
    <>
      <SectionContainer id='general'>
        <ClimbNameForm initialValue={name} uuid={id} parentId={parentId} accessToken={accessToken} />
      </SectionContainer>
      <SectionContainer id='description'>
        <ClimbDescriptionForm initialValue={description ?? ''} uuid={id} parentId={parentId} accessToken={accessToken} />
      </SectionContainer>
      <SectionContainer id='location'>
        <ClimbLocationForm initialValue={location ?? ''} uuid={id} parentId={parentId} accessToken={accessToken} />
      </SectionContainer>
      <SectionContainer id='protection'>
        <ClimbProtectionForm initialValue={protection ?? ''} uuid={id} parentId={parentId} accessToken={accessToken} />
      </SectionContainer>
    </>
  )
}
