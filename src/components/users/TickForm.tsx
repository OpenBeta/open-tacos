import { Fragment, useEffect, useState, type JSX } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { useMutation } from '@apollo/client'
import { useSession } from 'next-auth/react'
import { freeClimbing } from '@openbeta/sandbag'
import { TickType } from '@/js/types'
import { formatTickDateInput, parseTickDateInput } from '@/js/tickDate'
import Tooltip from '../ui/Tooltip'
import { graphqlClient } from '@/js/graphql/Client'
import { MUTATION_ADD_TICK, MUTATION_EDIT_TICK } from '@/js/graphql/gql/fragments'
import ComboBox from '../ui/ComboBox'
import * as Yup from 'yup'
import { Info } from '@phosphor-icons/react/dist/ssr'

const climbingGlossaryLink = 'https://en.wikipedia.org/wiki/Glossary_of_climbing_terms#'
const CustomTooltip: React.FC<any> = () => {
  return (<p>A Glossary of Climbing Terms<br />can be found <a href={climbingGlossaryLink} target='_blank' rel='noreferrer' className='ml-2 mt-1 text-blue-500 underline'>Here</a></p>)
}

// validation schema for ticks
export const TickSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, 'Minimum 2 characters')
    .required('Something went wrong, please try again'),
  notes: Yup.string()
    .nullable()
    .max(400, 'Notes can be a maximum of 400 characters'),
  climbId: Yup.string()
    .required('Something went wrong fetching the climb Id, please try again'),
  userId: Yup.string()
    .required('Something went wrong fetching your user Id, please try again'),
  style: Yup.string().nullable(),
  attemptType: Yup.string().nullable(),
  dateClimbed: Yup.date()
    .nullable()
    .notRequired()
    .transform((curr, orig) => orig === '' ? null : curr)
    .max(new Date(), 'Please include a date in the past'),
  grade: Yup.string().nullable()
})

/**
 * Options for the dropdown comboboxes
 * Tick validation logic is complicated. see [tick_logic.md](https://github.com/OpenBeta/openbeta-graphql/blob/develop/documentation/tick_logic.md).
 **/
const emptyOption = { id: 10, name: '\u00A0' }

const boulderGrades = ['VB', ...Array.from({ length: 18 }, (_, i) => `V${i}`)]

const allStyles = [
  { id: 1, name: 'Lead' },
  { id: 2, name: 'Follow' },
  { id: 3, name: 'TR' },
  { id: 4, name: 'Solo' },
  { id: 5, name: 'Boulder' },
  { id: 6, name: 'Aid' }
]

const allAttemptTypes = [
  { id: 1, name: 'Onsight' },
  { id: 2, name: 'Flash' },
  { id: 3, name: 'Redpoint' },
  { id: 4, name: 'Pinkpoint' },
  { id: 5, name: 'Send' },
  { id: 6, name: 'Attempt' },
  { id: 7, name: 'Frenchfree' },
  { id: 8, name: 'Repeat' }
]

function hasKey (climbType: object, myList: string[]): boolean { return Object.keys(climbType).some(key => myList.includes(key)) }

function stylesForClimbType (climbType: object): Array<{ id: number, name: string }> {
  const leadable = hasKey(climbType, ['trad', 'sport', 'snow', 'ice', 'mixed', 'alpine'])
  const topropeable = hasKey(climbType, ['tr']) || (leadable)
  const aidable = hasKey(climbType, ['aid'])
  const boulderable = hasKey(climbType, ['bouldering'])
  const soloable = hasKey(climbType, ['deepwatersolo']) || leadable || aidable || (topropeable && !boulderable)

  let styles: Array<{ id: number, name: string }> = []

  if (leadable) { styles.push(...allStyles.filter(style => ['Lead', 'Follow'].includes(style.name))) }
  if (boulderable) { styles.push(...allStyles.filter(style => ['Boulder'].includes(style.name))) }
  if (topropeable) { styles.push(...allStyles.filter(style => ['TR'].includes(style.name))) }
  if (aidable) { styles.push(...allStyles.filter(style => ['Aid'].includes(style.name))) }
  if (soloable) { styles.push(...allStyles.filter(style => ['Solo'].includes(style.name))) }
  if (styles.length === 0) { styles = [...allStyles] } // If a climb doesn't have a type, anything goes
  styles.push(emptyOption)
  return styles
}

function attemptTypesForStyle (styleName: string): Array<{ id: number, name: string }> {
  switch (styleName) {
    case 'Lead':
      return [...allAttemptTypes.filter(type => ['Onsight', 'Flash', 'Redpoint', 'Pinkpoint', 'Attempt', 'Frenchfree', 'Repeat'].includes(type.name)), emptyOption]
    case 'Solo':
      return [...allAttemptTypes.filter(type => ['Onsight', 'Flash', 'Redpoint', 'Attempt', 'Repeat'].includes(type.name)), emptyOption]
    case 'Boulder':
      return [...allAttemptTypes.filter(type => ['Flash', 'Send', 'Attempt', 'Repeat'].includes(type.name)), emptyOption]
    case 'TR':
    case 'Follow':
    case 'Aid':
      return [...allAttemptTypes.filter(type => ['Send', 'Attempt'].includes(type.name)), emptyOption]
    default:
      return [emptyOption]
  }
}

function defaultAttemptTypeForStyle (
  styleName: string,
  attemptTypes: Array<{ id: number, name: string }>
): { id: number, name: string } {
  if (styleName === 'Boulder') {
    return attemptTypes.find(type => type.name === 'Send') ?? attemptTypes[0]
  }
  return attemptTypes[0]
}

function resolveEditStyle (
  tickStyle: string | null | undefined,
  availableStyles: Array<{ id: number, name: string }>
): { id: number, name: string } {
  if (tickStyle == null || tickStyle === '') {
    return availableStyles.find(s => s.name === '\u00A0') ?? emptyOption
  }
  return availableStyles.find(s => s.name === tickStyle) ??
    allStyles.find(s => s.name === tickStyle) ??
    emptyOption
}

function resolveEditAttemptType (
  tickAttemptType: string | null | undefined,
  availableAttemptTypes: Array<{ id: number, name: string }>
): { id: number, name: string } {
  if (tickAttemptType == null || tickAttemptType === '') {
    return availableAttemptTypes.find(a => a.name === '\u00A0') ?? emptyOption
  }
  return availableAttemptTypes.find(a => a.name === tickAttemptType) ??
    allAttemptTypes.find(a => a.name === tickAttemptType) ??
    emptyOption
}

interface Props {
  open: boolean
  setOpen: Function
  setTicks: Function
  ticks: TickType[]
  isTicked: Function
  climbId: string
  name?: string
  grade?: string
  climbType: object
  editingTick?: TickType | null
  onClose?: () => void
}

export default function TickForm ({ open, setOpen, setTicks, ticks, isTicked, climbId, name, grade, climbType, editingTick, onClose }: Props): JSX.Element {
  const isEditing = editingTick != null
  const styles = stylesForClimbType(climbType)

  const initialStyle = isEditing ? resolveEditStyle(editingTick.style, styles) : styles[0]
  const initialAttemptTypes = attemptTypesForStyle(initialStyle.name)
  const initialAttemptType = isEditing
    ? resolveEditAttemptType(editingTick.attemptType, initialAttemptTypes)
    : defaultAttemptTypeForStyle(initialStyle.name, initialAttemptTypes)

  const [style, setStyle] = useState(initialStyle)
  const [attemptType, setAttemptType] = useState(initialAttemptType)
  const [dateClimbed, setDateClimbed] = useState<string>(
    isEditing ? formatTickDateInput(editingTick.dateClimbed) : formatTickDateInput(Date.now())
  )
  const initialGrade = isEditing ? editingTick.grade : grade
  const [selectedGrade, setSelectedGrade] = useState(initialGrade)
  const grades = style.name === 'Boulder' ? boulderGrades : freeClimbing.clean.yds
  const [notes, setNotes] = useState<string>(isEditing ? (editingTick.notes ?? '') : '')
  const [errors, setErrors] = useState<string[]>()
  const session = useSession()
  const [addTick, { loading: addingTick }] = useMutation(
    MUTATION_ADD_TICK, {
      client: graphqlClient,
      errorPolicy: 'none'
    })
  const [editTick, { loading: editingTickLoading }] = useMutation(
    MUTATION_EDIT_TICK, {
      client: graphqlClient,
      errorPolicy: 'none'
    })
  const isSubmitting = addingTick || editingTickLoading

  /**
   * reset our inputs whenever a form is successfully submitted or reopened in add mode
   *
   */
  function resetInputs (): void {
    const defaultStyles = stylesForClimbType(climbType)
    setDateClimbed(formatTickDateInput(Date.now()))
    const newAttemptTypes = attemptTypesForStyle(defaultStyles[0].name)
    setAttemptType(defaultAttemptTypeForStyle(defaultStyles[0].name, newAttemptTypes))
    setSelectedGrade(grade)
    setNotes('')
    setStyle(defaultStyles[0])
  }

  useEffect(() => {
    if (!open) return
    setErrors(undefined)
    if (editingTick != null) {
      const editStyles = stylesForClimbType(climbType)
      const nextStyle = resolveEditStyle(editingTick.style, editStyles)
      const nextAttemptTypes = attemptTypesForStyle(nextStyle.name)
      setStyle(nextStyle)
      setAttemptType(resolveEditAttemptType(editingTick.attemptType, nextAttemptTypes))
      setDateClimbed(formatTickDateInput(editingTick.dateClimbed))
      setSelectedGrade(editingTick.grade)
      setNotes(editingTick.notes ?? '')
    } else {
      resetInputs()
    }
  }, [open, editingTick])

  function handleClose (): void {
    setErrors(undefined)
    setOpen(false)
    onClose?.()
  }

  function handleStyleChange (newStyle: { id: number, name: string }): void {
    if ((newStyle.name === 'Boulder') !== (style.name === 'Boulder')) setSelectedGrade(initialGrade)
    setStyle(newStyle)
    const newAttemptTypes = attemptTypesForStyle(newStyle.name)
    setAttemptType(defaultAttemptTypeForStyle(newStyle.name, newAttemptTypes))
  }

  async function submitTick (): Promise<void> {
    setErrors(undefined)
    // build a tick object to send to the GraphQL backend
    const tick = editingTick != null
      ? {
          name: editingTick.name !== '' && editingTick.name != null ? editingTick.name : name,
          notes,
          climbId: editingTick.climbId !== '' && editingTick.climbId != null ? editingTick.climbId : climbId,
          userId: editingTick.userId !== '' && editingTick.userId != null ? editingTick.userId : session.data?.user.metadata.uuid,
          style: style.name === '\u00A0' ? null : style.name,
          attemptType: attemptType.name === '\u00A0' ? null : attemptType.name,
          dateClimbed: parseTickDateInput(dateClimbed),
          grade: selectedGrade,
          source: (editingTick.source === 'MP' || editingTick.source === 'OB') ? editingTick.source : 'OB'
        }
      : {
          name,
          notes,
          climbId,
          userId: session.data?.user.metadata.uuid,
          style: style.name === '\u00A0' ? undefined : style.name,
          attemptType: attemptType.name === '\u00A0' ? undefined : attemptType.name,
          dateClimbed: parseTickDateInput(dateClimbed), // Date.parse without timezone converts dateClimbed into local timezone.
          grade: selectedGrade,
          source: 'OB' // source manually set as Open Beta
        }
    // validate the tick object using the YUP schema declared above
    // if it doesn't validate or there is some sort of error, render the errors in the form
    TickSchema.validate(tick)
      .then(async (validTick) => {
        if (editingTick != null) {
          // The backend takes the UTC calendar day. Validate locally, then send
          // the original timestamp or the selected day at UTC midnight.
          const originalDate = editingTick.dateClimbed
          const editDate = originalDate != null && dateClimbed === formatTickDateInput(originalDate)
            ? new Date(originalDate)
            : dateClimbed === '' ? null : new Date(dateClimbed)
          const updatedResult = await editTick({
            variables: {
              input: {
                _id: editingTick._id,
                updatedTick: { ...validTick, dateClimbed: editDate }
              }
            }
          })
          if (updatedResult.data?.editTick != null) {
            const updatedTick = updatedResult.data.editTick
            setTicks(ticks.map(existing => existing._id === editingTick._id ? updatedTick : existing))
            handleClose()
          }
          return
        }

        const newTick = await addTick({
          variables: {
            input: validTick
          }
        })
        if (newTick.data != null) {
          const { data } = newTick
          // if the tick is persisted in the database
          // change the ticks button to the isticked button
          isTicked(true)
          // todo: add new tick to store whenever that is setup???
          handleClose()
          resetInputs()
          // add tick to the previous state
          const newTicks = [...ticks, data.addTick]
          setTicks(newTicks)
        }
      })
      .catch((error) => {
        const gqlErrs = error.graphQLErrors ?? []
        if (gqlErrs.length > 0) {
          const code = gqlErrs[0].extensions?.exception?.code
          switch (code) {
            case 11000:
            case 11001:
              setErrors(['Error, duplicate tick found'])
              break
            default:
              setErrors([error.message])
          }
        } else {
          setErrors([error.message])
        }
      })
  }

  const styleOptions = styles.some(s => s.name === style.name) ? styles : [style, ...styles]
  const baseAttemptTypes = attemptTypesForStyle(style.name)
  const attemptTypeOptions = baseAttemptTypes.some(a => a.name === attemptType.name)
    ? baseAttemptTypes
    : [attemptType, ...baseAttemptTypes]

  return (
    <Transition.Root show={open} as={Fragment}>
      <Dialog as='div' className='relative z-50' onClose={handleClose}>
        <Transition.Child
          as={Fragment}
          enter='ease-out duration-300'
          enterFrom='opacity-0'
          enterTo='opacity-100'
          leave='ease-in duration-200'
          leaveFrom='opacity-100'
          leaveTo='opacity-0'
        >
          <div className='fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity' />
        </Transition.Child>

        <div className='fixed z-50 inset-0 overflow-y-auto'>
          <div className='flex items-end sm:items-center justify-center min-h-full p-4 text-center sm:p-0'>
            <Transition.Child
              as={Fragment}
              enter='ease-out duration-300'
              enterFrom='opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
              enterTo='opacity-100 translate-y-0 sm:scale-100'
              leave='ease-in duration-200'
              leaveFrom='opacity-100 translate-y-0 sm:scale-100'
              leaveTo='opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
            >
              <Dialog.Panel className='relative bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:max-w-sm sm:w-full sm:p-6'>
                <div>
                  {isEditing && (
                    <Dialog.Title as='h3' className='text-lg font-medium pb-4 leading-6 text-gray-900 text-center'>
                      Edit Tick
                    </Dialog.Title>
                  )}
                  {(errors != null) && errors.length > 0 && errors.map((err, i) => <p className='mt-2 text-ob-primary' key={i}>{err}</p>)}
                  <label htmlFor='date' className='block text-sm font-medium text-gray-700'>
                    Date Climbed <span className='text-xs text-gray-400'>(optional)</span>
                  </label>
                  <div className='mt-1'>
                    <input
                      type='date'
                      name='date'
                      value={dateClimbed}
                      onChange={(e) => setDateClimbed(e.target.value)}
                      id='date'
                      className='py-2 px-3 border border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md'
                    />
                  </div>
                  <label className='block mt-2 text-sm font-medium text-gray-700'>
                    Grade
                    <select
                      className='block w-full mt-1 rounded-md border-gray-300'
                      value={selectedGrade ?? ''}
                      onChange={e => setSelectedGrade(e.target.value === '' ? initialGrade : e.target.value)}
                    >
                      {Array.from(new Set([...grades, initialGrade ?? ''])).map(value => (
                        <option key={value} value={value}>{value === '' ? '—' : value}</option>
                      ))}
                    </select>
                  </label>
                  <ComboBox options={styleOptions} value={style} onChange={handleStyleChange} label='Style' />
                  <div className='flex items-center'>
                    <label htmlFor='attemptType' className='block text-sm font-medium text-gray-700'>
                      Attempt Type
                    </label>
                    <Tooltip content={<CustomTooltip />}>
                      <Info className='h-5 w-5' />
                    </Tooltip>
                  </div>
                  <ComboBox options={attemptTypeOptions} value={attemptType} onChange={setAttemptType} label='' />
                  <div>
                    <label htmlFor='comment' className='block text-sm font-medium text-gray-700 mt-2'>
                      Notes
                    </label>
                    <div className='mt-1'>
                      <textarea
                        rows={6}
                        name='comment'
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        id='comment'
                        className='py-2 px-3 border border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md'
                      />
                    </div>
                  </div>
                </div>
                <div className='mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3'>
                  <button
                    type='button'
                    disabled={isSubmitting}
                    className='inline-flex w-full justify-center p-2 border-2 rounded-xl border-ob-primary transition
                      text-ob-primary hover:bg-ob-primary hover:ring hover:ring-ob-primary ring-offset-2
                      hover:text-white font-bold sm:col-start-2 sm:text-sm disabled:opacity-50'
                    onClick={() => { void submitTick() }}
                  >
                    {isEditing ? 'Save Changes' : 'Submit Tick'}
                  </button>
                  <button
                    type='button'
                    className='mt-3 inline-flex w-full justify-center rounded-xl border border-ob-primary bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ob-primary focus:ring-offset-2 sm:col-start-1 sm:mt-0 sm:text-sm'
                    onClick={handleClose}
                  >
                    Cancel
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
}
