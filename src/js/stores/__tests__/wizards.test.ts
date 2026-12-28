import { addAreaStore, addCountryStore, rootStore, useWizardStore, wizardActions, wizardStore } from '../wizards'

describe('wizard stores', () => {
  beforeEach(() => {
    addCountryStore.set.mergeState({
      isoCode: undefined,
      official: undefined,
      steps: [false]
    })
    addAreaStore.set.mergeState({
      name: '',
      refContext: '',
      refContextData: {
        latlng: [0, 0],
        countryCode: ''
      },
      refAreaName: '',
      refAreaData: '',
      steps: [false, false, false]
    })
  })

  it('records country step 1 state', () => {
    addCountryStore.set.recordStep1({ isoCode: 'US', official: 'United States' }, true)

    expect(addCountryStore.get.isoCode()).toBe('US')
    expect(addCountryStore.get.official()).toBe('United States')
    expect(addCountryStore.get.steps()).toEqual([true])
  })

  it('records and resets area reference location', () => {
    addAreaStore.set.recordStep1b('Valley', 'data-1')
    addAreaStore.set.recordStep1a('Yosemite', [37.7, -119.5], 'US')

    expect(addAreaStore.get.refContext()).toBe('Yosemite')
    expect(addAreaStore.get.refContextData()).toEqual({
      latlng: [-119.5, 37.7],
      countryCode: 'US'
    })
    expect(addAreaStore.get.steps()).toEqual([true, false, false])

    addAreaStore.set.resetLocation()
    expect(addAreaStore.get.refContext()).toBe('')
    expect(addAreaStore.get.refContextData()).toEqual({
      latlng: [0, 0],
      countryCode: ''
    })
    expect(addAreaStore.get.refAreaName()).toBe('')
    expect(addAreaStore.get.refAreaData()).toBe('')
    expect(addAreaStore.get.steps()).toEqual([false, false, false])
  })

  it('records and resets area reference and step completion', () => {
    addAreaStore.set.recordStep1b('Valley', 'data-1')
    expect(addAreaStore.get.refAreaName()).toBe('Valley')
    expect(addAreaStore.get.refAreaData()).toBe('data-1')

    addAreaStore.set.resetStep1b()
    expect(addAreaStore.get.refAreaName()).toBe('')
    expect(addAreaStore.get.refAreaData()).toBe('')

    addAreaStore.set.recordStep2(true)
    addAreaStore.set.recordStepFinal()
    expect(addAreaStore.get.steps()).toEqual([false, true, true])

    addAreaStore.set.resetStepFinal()
    expect(addAreaStore.get.steps()).toEqual([false, true, false])
  })

  it('resets all area wizard state', () => {
    addAreaStore.set.recordStep1a('Yosemite', [37.7, -119.5], 'US')
    addAreaStore.set.recordStep1b('Valley', 'data-1')
    addAreaStore.set.recordStep2(true)
    addAreaStore.set.recordStepFinal()

    addAreaStore.set.resetAll()

    expect(addAreaStore.get.state()).toEqual({
      name: '',
      refContext: '',
      refContextData: {
        latlng: [0, 0],
        countryCode: ''
      },
      refAreaName: '',
      refAreaData: '',
      steps: [false, false, false]
    })
  })

  it('exposes mapped store getters and actions', () => {
    expect(rootStore.addCountryStore).toBe(addCountryStore)
    expect(rootStore.addAreaStore).toBe(addAreaStore)

    wizardActions.addCountryStore.recordStep1({ isoCode: 'CA', official: 'Canada' }, true)
    expect(wizardStore.addCountryStore.state()).toEqual({
      isoCode: 'CA',
      official: 'Canada',
      steps: [true]
    })
    expect(useWizardStore()).toBeDefined()
  })
})
