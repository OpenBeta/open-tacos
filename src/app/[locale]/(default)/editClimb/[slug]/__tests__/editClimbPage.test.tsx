import { render, screen } from '@testing-library/react'
import { notFound } from 'next/navigation'
import { getClimbByIdRSC } from '../../../../../../js/graphql/getClimbRSC'
import ClimbEditPage, { dynamic as climbPageDynamic, fetchCache as climbFetchCache, generateMetadata } from '../page'

jest.mock('next/navigation', () => ({
  notFound: jest.fn()
}))
jest.mock('../../../../../../js/graphql/getClimbRSC', () => ({
  getClimbByIdRSC: jest.fn()
}))
jest.mock('../../../../../../components/breadcrumbs/AreaCrumbs', () => ({
  AreaCrumbs: ({ pathTokens, ancestors, editMode }: any) => (
    <div data-testid='area-crumbs' data-edit={String(editMode)}>
      {pathTokens.join('/')}|{ancestors.join(',')}
    </div>
  )
}))
jest.mock('../components/SidebarNav', () => ({
  SidebarNav: ({ uuid, parentId, pageDataForEdit }: any) => (
    <div
      data-testid='climb-sidebar'
      data-uuid={uuid}
      data-parent-id={parentId}
      data-climb-name={pageDataForEdit.name}
    />
  )
}))
jest.mock('../components/ClimbNameForm', () => ({
  ClimbNameForm: ({ initialValue, uuid, parentId }: any) => (
    <div
      data-testid='climb-name-form'
      data-value={initialValue}
      data-uuid={uuid}
      data-parent-id={parentId}
    />
  )
}))
jest.mock('../components/ClimbDescriptionForm', () => ({
  ClimbDescriptionForm: ({ initialValue, uuid, parentId }: any) => (
    <div
      data-testid='climb-description-form'
      data-value={initialValue}
      data-uuid={uuid}
      data-parent-id={parentId}
    />
  )
}))
jest.mock('../components/ClimbLocationForm', () => ({
  ClimbLocationForm: ({ initialValue, uuid, parentId }: any) => (
    <div
      data-testid='climb-location-form'
      data-value={initialValue}
      data-uuid={uuid}
      data-parent-id={parentId}
    />
  )
}))
jest.mock('../components/ClimbProtectionForm', () => ({
  ClimbProtectionForm: ({ initialValue, uuid, parentId }: any) => (
    <div
      data-testid='climb-protection-form'
      data-value={initialValue}
      data-uuid={uuid}
      data-parent-id={parentId}
    />
  )
}))

const mockedNotFound = notFound as unknown as jest.Mock
const mockedGetClimbByIdRSC = getClimbByIdRSC as unknown as jest.Mock

const validUuid = '22222222-2222-4222-8222-222222222222'

function makeClimb (overrides: any = {}): any {
  return {
    id: 'climb-1',
    name: 'Regular Northwest Face',
    content: {
      description: 'Classic route',
      location: 'East face',
      protection: 'Bolts and gear'
    },
    ancestors: ['USA', 'California'],
    pathTokens: ['USA', 'California', 'Yosemite'],
    parent: { uuid: 'area-1' },
    ...overrides
  }
}

describe('editClimb page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedNotFound.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
    mockedGetClimbByIdRSC.mockResolvedValue(makeClimb())
  })

  it('renders climb edit page with forms, sidebar and crumbs', async () => {
    expect(climbPageDynamic).toBe('force-dynamic')
    expect(climbFetchCache).toBe('force-no-store')

    const element = await ClimbEditPage({ params: Promise.resolve({ slug: validUuid }) })
    render(element)

    expect(screen.getByText('Edit climb')).toBeInTheDocument()
    const returnLink = screen.getByRole('link', { name: /Return to public version/ })
    expect(returnLink).toHaveAttribute('href', '/climb/climb-1/regular-northwest-face')
    expect(screen.getByTestId('area-crumbs')).toHaveTextContent('USA/California/Yosemite|USA,California')
    expect(screen.getByTestId('area-crumbs')).toHaveAttribute('data-edit', 'true')

    expect(screen.getByTestId('climb-sidebar')).toHaveAttribute('data-uuid', 'climb-1')
    expect(screen.getByTestId('climb-sidebar')).toHaveAttribute('data-parent-id', 'area-1')
    expect(screen.getByTestId('climb-sidebar')).toHaveAttribute('data-climb-name', 'Regular Northwest Face')

    expect(screen.getByTestId('climb-name-form')).toHaveAttribute('data-value', 'Regular Northwest Face')
    expect(screen.getByTestId('climb-name-form')).toHaveAttribute('data-uuid', 'climb-1')
    expect(screen.getByTestId('climb-name-form')).toHaveAttribute('data-parent-id', 'area-1')
    expect(screen.getByTestId('climb-description-form')).toHaveAttribute('data-value', 'Classic route')
    expect(screen.getByTestId('climb-location-form')).toHaveAttribute('data-value', 'East face')
    expect(screen.getByTestId('climb-protection-form')).toHaveAttribute('data-value', 'Bolts and gear')
    expect(mockedGetClimbByIdRSC).toHaveBeenCalledWith(validUuid, undefined)
  })

  it('generates metadata for existing climbs and handles missing data', async () => {
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({
      title: 'Editing climb Regular Northwest Face'
    })
    expect(mockedGetClimbByIdRSC).toHaveBeenCalledWith(validUuid, 'cache-first')

    mockedNotFound.mockImplementationOnce(() => undefined as never)
    mockedGetClimbByIdRSC.mockResolvedValueOnce(null)
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({})
  })

  it('validates page slugs and calls notFound for invalid or missing climbs', async () => {
    mockedGetClimbByIdRSC.mockClear()
    await expect(ClimbEditPage({ params: Promise.resolve({ slug: 'not-a-uuid' }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedGetClimbByIdRSC).not.toHaveBeenCalled()

    await expect(ClimbEditPage({ params: Promise.resolve({ slug: null as any }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedGetClimbByIdRSC).not.toHaveBeenCalled()

    mockedGetClimbByIdRSC.mockResolvedValueOnce(null)
    await expect(ClimbEditPage({ params: Promise.resolve({ slug: validUuid }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedNotFound).toHaveBeenCalledTimes(3)
  })

  it('handles climb content defaults', async () => {
    mockedGetClimbByIdRSC.mockResolvedValueOnce(
      makeClimb({ content: undefined })
    )
    const element = await ClimbEditPage({ params: Promise.resolve({ slug: validUuid }) })
    render(element)
    expect(screen.getByTestId('climb-description-form')).not.toHaveAttribute('data-value')
    expect(screen.getByTestId('climb-location-form')).not.toHaveAttribute('data-value')
    expect(screen.getByTestId('climb-protection-form')).not.toHaveAttribute('data-value')
  })
})
