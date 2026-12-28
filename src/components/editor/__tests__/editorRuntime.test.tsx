import { fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useController, useFormContext } from 'react-hook-form'
import { useSession, signIn } from 'next-auth/react'
import { $convertFromMarkdownString, $convertToMarkdownString, TRANSFORMERS } from '@lexical/markdown'
import {
  $createInitialPlainTextState,
  $createInitialPlainTextState2,
  PlainTextResetPlugin
} from '../plugins/PlainTextResetPlugin'
import { ForceParagraphBreaks } from '../plugins/ForceParagraphBreaks'
import { MarkdownPreviewPlugin } from '../plugins/MarkdownPreviewPlugin'
import { ReactHookFormFieldPlugin } from '../plugins/ReactHookFormFieldPlugin'
import { SingleLinePlugin } from '../plugins/SingleLinePlugin'
import { PlainTextModePlugin } from '../plugins/PlainTextEditModePlugin'
import { CsvResetPlugin, individualClimbToTokenDelimitedStr } from '../plugins/CsvResetPlugin'
import { editorConfigRichText, mdeditorConfig, editorConfigPlain, editorConfigCsv } from '../editorConfig'
import onChange, { onChangeCsv, csvToClimb } from '../onChange'
import EditModeToggle from '../EditModeToggle'
import { FormSaveAction } from '../FormSaveAction'
import { MarkdownEditor } from '../MarkdownEditor'
import InplaceTextInput from '../InplaceTextInput'
import InplaceEditor, { Placeholder } from '../InplaceEditor'
import { MarkdownTextArea } from '../../ui/form/MarkdownTextArea'

const mockRoot: any = {
  textContent: '',
  children: [] as any[],
  clear: jest.fn(),
  append: jest.fn(),
  getTextContent: jest.fn(() => mockRoot.textContent),
  getAllTextNodes: jest.fn(() => []),
  selectEnd: jest.fn()
}
mockRoot.clear.mockImplementation(() => { mockRoot.children = []; return mockRoot })
mockRoot.append.mockImplementation((child: any) => { mockRoot.children.push(child); return mockRoot })

const mockCreatedText: Array<{ text: string }> = []
const mockEditor: any = {
  update: jest.fn((fn: () => void) => fn()),
  getEditorState: jest.fn(() => mockEditorState),
  setEditable: jest.fn(),
  registerNodeTransform: jest.fn(() => jest.fn())
}
const mockEditorState: any = {
  read: jest.fn((fn: () => void) => fn())
}
const mockField: any = {
  value: '',
  onChange: jest.fn(),
  onBlur: jest.fn()
}
const mockFieldState: any = { error: undefined }
const mockFormContext: any = {
  formState: { isDirty: true, isSubmitting: false, isValid: true },
  reset: jest.fn()
}
const mockFirstMount = { value: true }
let mockSessionStatus = 'unauthenticated'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))
jest.mock('react-hook-form', () => ({
  useController: jest.fn(),
  useFormContext: jest.fn()
}))
jest.mock('next/dynamic', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: () => (props: any) => React.createElement('div', {
      'data-testid': 'lazy-markdown-editor',
      'data-preview': String(props.preview),
      'data-field': props.fieldName ?? ''
    })
  }
})
jest.mock('react-use', () => ({
  useFirstMountState: () => mockFirstMount.value
}))
jest.mock('lexical', () => {
  class LineBreakNode { nodeName = 'LineBreak' }
  class RootNode { nodeName = 'Root' }
  return {
    $getRoot: () => mockRoot,
    $createTextNode: (text: string) => {
      const node = { text, getTextContent: () => text }
      mockCreatedText.push(node)
      return node
    },
    $createParagraphNode: () => {
      const paragraph: any = {
        children: [] as any[],
        append: jest.fn((node: any) => { paragraph.children.push(node); return paragraph })
      }
      return paragraph
    },
    LineBreakNode,
    RootNode
  }
})
jest.mock('@lexical/markdown', () => ({
  $convertFromMarkdownString: jest.fn(),
  $convertToMarkdownString: jest.fn(() => 'converted markdown'),
  TRANSFORMERS: []
}))
jest.mock('@lexical/react/LexicalComposerContext', () => ({
  useLexicalComposerContext: () => [mockEditor]
}))
jest.mock('@lexical/react/LexicalComposer', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return { LexicalComposer: ({ children }: any) => React.createElement('div', { 'data-testid': 'lexical-composer' }, children) }
})
jest.mock('@lexical/react/LexicalRichTextPlugin', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return { RichTextPlugin: ({ contentEditable, placeholder }: any) => React.createElement('div', { 'data-testid': 'rich-text-plugin' }, contentEditable, placeholder) }
})
jest.mock('@lexical/react/LexicalPlainTextPlugin', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return { PlainTextPlugin: ({ contentEditable, placeholder }: any) => React.createElement('div', { 'data-testid': 'plain-text-plugin' }, contentEditable, placeholder) }
})
jest.mock('@lexical/react/LexicalContentEditable', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return { ContentEditable: React.forwardRef((props: any, ref: any) => React.createElement('div', { ...props, 'data-testid': 'content-editable', ref })) }
})
jest.mock('@lexical/react/LexicalHistoryPlugin', () => ({ HistoryPlugin: () => null }))
jest.mock('@lexical/react/LexicalListPlugin', () => ({ ListPlugin: () => null }))
jest.mock('@lexical/react/LexicalLinkPlugin', () => ({ LinkPlugin: () => null }))
jest.mock('@lexical/react/LexicalErrorBoundary', () => ({ __esModule: true, default: () => null }))
jest.mock('@lexical/react/LexicalOnChangePlugin', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    OnChangePlugin: ({ onChange }: any) => React.createElement(
      'button',
      { type: 'button', 'data-testid': 'lexical-on-change', onClick: () => onChange(mockEditorState, mockEditor) },
      'Change'
    )
  }
})
jest.mock('@lexical/rich-text', () => ({ HeadingNode: class HeadingNode { nodeName = 'HeadingNode' }, QuoteNode: class QuoteNode { nodeName = 'QuoteNode' } }))
jest.mock('@lexical/link', () => ({ LinkNode: class LinkNode { nodeName = 'LinkNode' } }))
jest.mock('@lexical/list', () => ({ ListItemNode: class ListItemNode { nodeName = 'ListItemNode' }, ListNode: class ListNode { nodeName = 'ListNode' } }))
jest.mock('@lexical/mark', () => ({ MarkNode: class MarkNode { nodeName = 'MarkNode' } }))
jest.mock('@lexical/code', () => ({ CodeNode: class CodeNode { nodeName = 'CodeNode' } }))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseController = useController as jest.Mock
const mockedUseFormContext = useFormContext as jest.Mock

function lastParagraphText (): string {
  const last = mockRoot.children[mockRoot.children.length - 1]
  return last?.children?.map((child: any) => child.text).join('') ?? ''
}

describe('editor runtime and plugins', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockRoot.textContent = ''
    mockRoot.children = []
    mockCreatedText.length = 0
    mockEditor.update.mockImplementation((fn: () => void) => fn())
    mockEditorState.read.mockImplementation((fn: () => void) => fn())
    mockEditor.registerNodeTransform.mockReturnValue(jest.fn())
    mockFirstMount.value = true
    mockField.value = ''
    mockField.onChange.mockReset()
    mockField.onBlur.mockReset()
    mockFieldState.error = undefined
    mockFormContext.formState = { isDirty: true, isSubmitting: false, isValid: true }
    mockFormContext.reset.mockReset()
    mockedUseController.mockImplementation(() => ({ field: mockField, fieldState: mockFieldState }))
    mockedUseFormContext.mockImplementation(() => mockFormContext)
    mockSessionStatus = 'unauthenticated'
    mockedUseSession.mockImplementation(() => ({ status: mockSessionStatus }))
    mockedSignIn.mockResolvedValue(undefined)
    sessionStorage.clear()
  })

  it('builds rich text, markdown, plain text and CSV editor configs', () => {
    $convertFromMarkdownString.mockClear()
    const richEditable = editorConfigRichText('rich text', true)
    expect(richEditable.namespace).toBe('editor')
    expect(richEditable.editorState).toBeInstanceOf(Function)
    richEditable.editorState?.({} as any)
    expect(lastParagraphText()).toBe('rich text')
    expect($convertFromMarkdownString).not.toHaveBeenCalled()

    const richPreview = editorConfigRichText('markdown **bold**', false)
    richPreview.editorState?.({} as any)
    expect($convertFromMarkdownString).toHaveBeenCalledWith('markdown **bold**', TRANSFORMERS)

    const mdPreview = mdeditorConfig('preview md', true)
    expect(mdPreview.namespace).toBe('mdeditor')
    mdPreview.editorState?.({} as any)
    expect($convertFromMarkdownString).toHaveBeenCalledWith('preview md', TRANSFORMERS)

    const mdWrite = mdeditorConfig('plain md', false)
    mdWrite.editorState?.({} as any)
    expect(lastParagraphText()).toBe('plain md')

    const plain = editorConfigPlain('plain value')
    plain.editorState?.({} as any)
    expect(lastParagraphText()).toBe('plain value')

    const csv = editorConfigCsv([{
      id: 'c1',
      climbId: 'c1',
      name: 'Csv Route',
      gradeStr: '5.10a',
      leftRightIndex: 0,
      disciplines: { sport: true }
    }])
    csv.editorState?.({} as any)
    expect(lastParagraphText()).toBe('c1 | Csv Route | 5.10a | S')

    expect(() => richEditable.onError?.(new Error('boom'))).toThrow('boom')
    expect(() => mdPreview.onError?.(new Error('boom'))).toThrow('boom')
    expect(() => plain.onError?.(new Error('boom'))).toThrow('boom')
    expect(() => csv.onError?.(new Error('boom'))).toThrow('boom')
  })

  it('resets plain text content from initial value, climb list and reset signal', () => {
    $createInitialPlainTextState('hello plain')
    expect(lastParagraphText()).toBe('hello plain')

    $createInitialPlainTextState2([
      { id: 'c1', climbId: 'c1', name: 'First', gradeStr: '', leftRightIndex: 0, disciplines: {} },
      { id: 'c2', climbId: 'c2', name: 'Second', gradeStr: '', leftRightIndex: 1, disciplines: {} }
    ])
    expect(mockRoot.children).toHaveLength(2)
    expect(mockRoot.children[0].children[0].text).toBe('c1 | First')

    const { rerender, unmount } = render(
      <PlainTextResetPlugin initialValue='reset me' editable resetSignal={1} />
    )
    expect(mockEditor.update).not.toHaveBeenCalled()
    rerender(<PlainTextResetPlugin initialValue='reset me' editable resetSignal={2} />)
    expect(mockEditor.update).toHaveBeenCalled()
    expect(lastParagraphText()).toBe('reset me')

    mockEditor.update.mockClear()
    rerender(<PlainTextResetPlugin initialValue='reset me' editable={false} resetSignal={3} />)
    rerender(<PlainTextResetPlugin initialValue='reset me' editable={false} resetSignal={4} />)
    expect(mockEditor.update).not.toHaveBeenCalled()
    unmount()
  })

  it('resets CSV content on editable reset signals and formats token lines', () => {
    const climbs = [{
      id: 'c1',
      climbId: 'c1',
      name: 'Csv Route',
      gradeStr: '5.10a',
      leftRightIndex: 0,
      disciplines: { sport: true, trad: true }
    }]
    const { rerender } = render(<CsvResetPlugin initialValue={climbs} editable resetSignal={1} />)
    rerender(<CsvResetPlugin initialValue={climbs} editable resetSignal={2} />)
    expect(mockEditor.update).not.toHaveBeenCalled()

    mockFirstMount.value = false
    rerender(<CsvResetPlugin initialValue={climbs} editable resetSignal={3} />)
    expect(mockEditor.update).toHaveBeenCalled()
    expect(lastParagraphText()).toBe('c1 | Csv Route | 5.10a | S T')

    expect(individualClimbToTokenDelimitedStr({
      id: 'id',
      climbId: undefined as any,
      name: 'No Id',
      gradeStr: undefined,
      leftRightIndex: 1,
      disciplines: { trad: true }
    })).toBe(' | No Id |  | T')
  })

  it('handles markdown preview mode switching', () => {
    const { rerender } = render(<MarkdownPreviewPlugin editable={false} />)
    expect(mockEditor.setEditable).toHaveBeenCalledWith(false)
    expect($convertToMarkdownString).not.toHaveBeenCalled()

    mockFirstMount.value = false
    mockRoot.textContent = '**markdown**'
    rerender(<MarkdownPreviewPlugin editable />)
    expect($convertToMarkdownString).toHaveBeenCalledWith(TRANSFORMERS)
    expect(lastParagraphText()).toBe('converted markdown')

    $convertFromMarkdownString.mockClear()
    mockRoot.textContent = 'source markdown'
    rerender(<MarkdownPreviewPlugin editable={false} />)
    expect($convertFromMarkdownString).toHaveBeenCalledWith('source markdown', TRANSFORMERS)
  })

  it('installs single line and paragraph break transforms and cleans up', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {})
    const { unmount: unmountSingle } = render(<SingleLinePlugin />)
    const singleLineTransform = mockEditor.registerNodeTransform.mock.calls[0][1]
    mockRoot.textContent = 'line one\nline two'
    mockRoot.selectEnd.mockClear()
    singleLineTransform(mockRoot)
    expect(lastParagraphText()).toBe('line oneline two')
    expect(mockRoot.selectEnd).toHaveBeenCalled()

    mockRoot.textContent = 'single line'
    mockRoot.clear.mockClear()
    singleLineTransform(mockRoot)
    expect(mockRoot.clear).not.toHaveBeenCalled()
    unmountSingle()

    const { unmount: unmountBreaks } = render(<ForceParagraphBreaks />)
    const breakTransform = mockEditor.registerNodeTransform.mock.calls[1][1]
    breakTransform({})
    expect(log).toHaveBeenCalledWith('#Break', {})
    expect(log).toHaveBeenCalledWith('#onchange')
    const cleanup = mockEditor.registerNodeTransform.mock.results[1].value
    unmountBreaks()
    expect(cleanup).toHaveBeenCalled()
    log.mockRestore()
  })

  it('toggles editor editable state with plain text mode plugin', () => {
    const { rerender } = render(<PlainTextModePlugin editable />)
    expect(mockEditor.setEditable).toHaveBeenCalledWith(true)
    rerender(<PlainTextModePlugin editable={false} />)
    expect(mockEditor.setEditable).toHaveBeenCalledWith(false)
  })

  it('streams editor text to react-hook-form fields', () => {
    const field: any = { onChange: jest.fn() }
    onChange(mockEditorState, mockEditor, field)
    expect(field.onChange).toHaveBeenCalledWith('')
    onChange(mockEditorState, mockEditor, null as any)
    onChange(mockEditorState, mockEditor, {} as any)
    mockEditorState.read.mockClear()
    onChange(mockEditorState, mockEditor, { onChange: null } as any)
    expect(mockEditorState.read).not.toHaveBeenCalled()

    mockRoot.textContent = '  trimmed text  '
    onChange(mockEditorState, mockEditor, field)
    expect(field.onChange).toHaveBeenLastCalledWith('trimmed text')

    render(<ReactHookFormFieldPlugin fieldName='description' rules={{} as any} />)
    expect(mockedUseController).toHaveBeenCalledWith({ name: 'description', rules: {} })
    mockRoot.textContent = 'plugin value'
    fireEvent.click(screen.getByTestId('lexical-on-change'))
    expect(mockField.onChange).toHaveBeenCalledWith('plugin value')
  })

  it('parses CSV lines and single climb tokens', () => {
    const knownId = '68003e52-4c6c-4051-bd3e-349dbebc3205'
    const gradeHelper: any = { validate: jest.fn((grade: string) => grade === 'bad' ? 'Invalid grade' : undefined) }
    const defaultDict: any = {
      [knownId]: {
        climbId: knownId,
        gradeStr: '5.10a',
        disciplines: { sport: true }
      }
    }

    const updated = csvToClimb([knownId, 'Updated Route', '5.11a', 'T S'], 2, defaultDict, gradeHelper)
    expect(updated).toMatchObject({
      climbId: knownId,
      name: 'Updated Route',
      leftRightIndex: 2,
      gradeStr: '5.11a',
      isNew: false,
      disciplines: { trad: true, sport: true }
    })
    expect(gradeHelper.validate).toHaveBeenCalledWith('5.11a')

    const untitled = csvToClimb([knownId, '   ', '5.10a', 'BAD'], 0, defaultDict, gradeHelper)
    expect(untitled).toMatchObject({
      name: 'Untitled',
      errors: { disciplines: 'Disciplines formatting error.  Valid codes: B S T TR A.' }
    })

    const withInvalidGrade = csvToClimb(['New Route', 'bad', 'S'], 0, {}, gradeHelper)
    expect(withInvalidGrade).toMatchObject({
      name: 'New Route',
      gradeStr: 'bad',
      isNew: true,
      errors: { gradeStr: 'Invalid grade' }
    })

    const knownSingle = csvToClimb([knownId], 3, defaultDict, gradeHelper)
    expect(knownSingle).toMatchObject({
      id: '3',
      climbId: knownId,
      name: 'Untitled 4',
      leftRightIndex: 3,
      gradeStr: '5.10a',
      disciplines: { sport: true }
    })

    const newSingle = csvToClimb(['Solo Climb'], 0, {}, gradeHelper)
    expect(newSingle).toMatchObject({
      id: '0',
      name: 'Solo Climb',
      leftRightIndex: 0,
      gradeStr: '',
      isNew: true,
      errors: { gradeStr: 'Grade not set', disciplines: 'Disciplines not set' }
    })
    expect(newSingle?.climbId).toHaveLength(36)

    const empty = csvToClimb([], 4, {}, gradeHelper)
    expect(empty).toMatchObject({
      id: '4',
      name: 'Untitled 5',
      leftRightIndex: 4,
      isNew: true
    })
  })

  it('replaces field array entries from CSV text nodes', () => {
    mockRoot.getAllTextNodes.mockReturnValue([
      { getTextContent: () => 'Route One | 5.10a | S' },
      { getTextContent: () => 'Route Two | 5.11b | T' }
    ])
    const replace = jest.fn()
    const gradeHelper: any = { validate: jest.fn() }
    onChangeCsv(mockEditorState, mockEditor, replace, [], gradeHelper)
    expect(replace).toHaveBeenCalledTimes(1)
    const rows = replace.mock.calls[0][0]
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      name: 'Route One',
      gradeStr: '5.10a',
      disciplines: { sport: true },
      leftRightIndex: 0
    })
    expect(rows[1]).toMatchObject({
      name: 'Route Two',
      gradeStr: '5.11b',
      disciplines: { trad: true },
      leftRightIndex: 1
    })
  })

  it('toggles edit mode and persists to session storage', () => {
    sessionStorage.setItem('editMode', 'true')
    const onChange = jest.fn()
    const { rerender } = render(<EditModeToggle onChange={onChange} />)
    const checkbox = screen.getByRole('checkbox', { name: /Edit mode/ })
    expect(checkbox).toBeChecked()
    expect(onChange).toHaveBeenCalledWith(true)
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')

    fireEvent.click(checkbox)
    expect(checkbox).not.toBeChecked()
    expect(sessionStorage.getItem('editMode')).toBe('false')
    const updater = onChange.mock.calls[onChange.mock.calls.length - 1][0]
    expect(typeof updater).toBe('function')
    expect(updater(true)).toBe(false)

    rerender(<EditModeToggle onChange={onChange} showSkeleton />)
    expect(screen.getByRole('checkbox', { name: /Edit mode/ })).toBeDisabled()
  })

  it('renders FormSaveAction reset/save states and invokes reset callback', () => {
    const onReset = jest.fn()
    const { rerender, container } = render(
      <FormSaveAction editMode={false} cache={{ a: 1 }} onReset={onReset} />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(<FormSaveAction editMode cache={{ a: 1 }} onReset={onReset} />)
    const resetButton = screen.getByRole('button', { name: 'Reset' })
    const saveButton = screen.getByRole('button', { name: 'Save' })
    expect(resetButton).toBeEnabled()
    expect(saveButton).toBeEnabled()
    fireEvent.click(resetButton)
    expect(mockFormContext.reset).toHaveBeenCalledWith({ a: 1 }, { keepValues: false })
    expect(onReset).toHaveBeenCalled()

    mockFormContext.formState = { isDirty: false, isSubmitting: true, isValid: false }
    rerender(<FormSaveAction editMode cache={{ a: 1 }} onReset={onReset} />)
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
  })

  it('renders MarkdownEditor in write and preview modes', () => {
    const { rerender, container } = render(
      <MarkdownEditor
        fieldName='description'
        initialValue='Initial markdown'
        placeholder='Type markdown'
        className='custom-editor'
        previewClassname='preview-class'
        rules={{} as any}
      />
    )
    expect(screen.getByTestId('plain-text-plugin')).toBeInTheDocument()
    expect(screen.getByText('Type markdown')).toBeInTheDocument()
    expect(screen.getByTestId('content-editable')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('custom-editor')
    expect(screen.getByTestId('lexical-on-change')).toBeInTheDocument()

    rerender(
      <MarkdownEditor
        fieldName='description'
        initialValue='Initial markdown'
        preview
        previewClassname='preview-class'
      />
    )
    expect(screen.getByTestId('rich-text-plugin')).toBeInTheDocument()
    expect(screen.getByText('Nothing to preview')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('preview-class')
  })

  it('renders InplaceTextInput with validation and change handling', () => {
    mockRoot.textContent = 'new single line'
    const { rerender, container } = render(
      <InplaceTextInput
        initialValue='initial'
        name='areaName'
        editable
        reset={0}
        placeholder='Area name'
        helperText='Helper text'
      />
    )
    expect(screen.getByText('Area name')).toBeInTheDocument()
    expect(screen.getByText('Helper text')).toBeInTheDocument()
    expect(container.querySelector('.editor-container')).toHaveClass('bg-slate-200')
    fireEvent.click(screen.getByTestId('lexical-on-change'))
    expect(mockField.onChange).toHaveBeenCalledWith('new single line')
    fireEvent.blur(container.querySelector('.editor-container') as Element)
    expect(mockField.onBlur).toHaveBeenCalled()

    mockFieldState.error = { message: 'Name is required' }
    rerender(
      <InplaceTextInput
        initialValue='initial'
        name='areaName'
        editable={false}
        reset={1}
        helperText='Helper text'
      />
    )
    expect(screen.getByText('Name is required')).toBeInTheDocument()
    expect(screen.queryByText('Helper text')).not.toBeInTheDocument()
    expect(container.querySelector('.editor-container')).not.toHaveClass('bg-slate-200')
  })

  it('renders InplaceEditor edit/preview modes and Placeholder', () => {
    mockFieldState.error = { message: 'Description error' }
    const { rerender, container } = render(
      <InplaceEditor initialValue='initial' name='description' editable reset={0} placeholder='Desc placeholder' />
    )
    expect(screen.getByTestId('plain-text-plugin')).toBeInTheDocument()
    expect(screen.getByText('Desc placeholder')).toBeInTheDocument()
    expect(screen.getByText('Description error')).toBeInTheDocument()
    expect(container.querySelector('.editor-container')).toHaveClass('bg-slate-200')
    mockRoot.textContent = 'updated description'
    fireEvent.click(screen.getByTestId('lexical-on-change'))
    expect(mockField.onChange).toHaveBeenCalledWith('updated description')

    mockFieldState.error = undefined
    rerender(
      <InplaceEditor initialValue='initial' name='description' editable={false} reset={1} placeholder='Desc placeholder' />
    )
    expect(screen.getByTestId('rich-text-plugin')).toBeInTheDocument()
    expect(container.querySelector('.editor-container')).not.toHaveClass('bg-slate-200')

    render(<Placeholder text='Standalone placeholder' />)
    expect(screen.getByText('Standalone placeholder')).toBeInTheDocument()
  })

  it('renders MarkdownTextArea tabs, preview toggling and error state', () => {
    mockFieldState.error = { message: 'Description too long' }
    const { rerender } = render(
      <MarkdownTextArea initialValue='Initial' name='description' label='Description field' rules={{} as any} />
    )
    expect(screen.getByText('Description field')).toBeInTheDocument()
    expect(screen.getByText('Description too long')).toBeInTheDocument()
    expect(screen.getByTestId('lazy-markdown-editor')).toHaveAttribute('data-preview', 'false')
    expect(screen.getByTestId('lazy-markdown-editor')).toHaveAttribute('data-field', 'description')

    fireEvent.click(screen.getByText('Preview'))
    expect(screen.getByTestId('lazy-markdown-editor')).toHaveAttribute('data-preview', 'true')
    fireEvent.click(screen.getByText('Write'))
    expect(screen.getByTestId('lazy-markdown-editor')).toHaveAttribute('data-preview', 'false')

    mockFieldState.error = undefined
    rerender(<MarkdownTextArea initialValue='Initial' name='description' label='Description field' />)
    expect(screen.queryByText('Description too long')).not.toBeInTheDocument()
  })
})
