import React from 'react'
import ''
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import Chip from '../Chip'

test('Chip has route_name', () => {
  const element = render(<Chip type='sport' />)
  expect(element.getByLabelText('climb-discipline')).toHaveTextContent('sport')
})
