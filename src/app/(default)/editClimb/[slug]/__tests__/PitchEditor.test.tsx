import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PitchEditor } from '../components/PitchEditor'

const mockUpdate = jest.fn()
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { accessToken: 'test' } }) }))
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }))
jest.mock('../../../../../js/hooks/useUpdateClimbsCmd', () => () => ({ updateClimbCmd: mockUpdate }))

beforeEach(() => mockUpdate.mockReset())

it('saves the ordered replacement, preserving existing IDs and omitting removed pitches', async () => {
  const user = userEvent.setup()
  const original = { id: 'one', parentId: 'c', pitchNumber: 1, grades: { yds: '5.9', __typename: 'GradeType' }, type: { trad: true }, length: 30, boltsCount: 0, description: 'Slab' }
  render(<PitchEditor climbId='c' parentId='area' pitches={[original, { ...original, pitchNumber: 2, id: 'two' }]} />)
  const pitch = (n: number): ReturnType<typeof within> => within(screen.getByRole('group', { name: `Pitch ${n}` }))
  await user.click(pitch(2).getByText('Remove'))
  await user.clear(pitch(1).getByLabelText('Grade (yds)'))
  await user.type(pitch(1).getByLabelText('Grade (yds)'), '5.10a')
  await user.click(screen.getByText('Add pitch'))
  await user.type(pitch(2).getByLabelText('Length (m)'), '20')
  await user.type(pitch(2).getByLabelText('Bolts'), '6')
  await user.type(pitch(2).getByLabelText('Description'), 'Face')
  await user.click(pitch(2).getByLabelText('sport'))
  await user.click(pitch(2).getByText('Move up'))
  await user.click(screen.getByText('Save pitches'))
  expect(mockUpdate).toHaveBeenCalledWith({
    parentId: 'area',
    changes: [{
      id: 'c',
      pitches: [
        { pitchNumber: 1, disciplines: { sport: true }, length: 20, boltsCount: 6, description: 'Face' },
        { id: 'one', pitchNumber: 2, grades: { yds: '5.10a' }, disciplines: { trad: true }, length: 30, boltsCount: 0, description: 'Slab' }
      ]
    }]
  })
})

it('blocks duplicate numbers and invalid grades, and allows removing all pitches', async () => {
  const user = userEvent.setup()
  render(<PitchEditor climbId='c' parentId='area' pitches={[]} />)
  await user.click(screen.getByText('Add pitch'))
  await user.click(screen.getByText('Add pitch'))
  const number = screen.getAllByLabelText('Pitch number')[1]
  await user.clear(number)
  await user.type(number, '1')
  await user.click(screen.getByText('Save pitches'))
  expect(screen.getByRole('alert')).toHaveTextContent('different number')
  await user.click(screen.getAllByText('Remove')[1])
  await user.type(screen.getByLabelText('Grade (yds)'), 'invalid')
  await user.click(screen.getByText('Save pitches'))
  expect(screen.getByRole('alert')).toHaveTextContent('grade')
  expect(mockUpdate).not.toHaveBeenCalled()
  await user.click(screen.getByText('Remove'))
  await user.click(screen.getByText('Save pitches'))
  expect(mockUpdate).toHaveBeenCalledWith({ parentId: 'area', changes: [{ id: 'c', pitches: [] }] })
})
