'use client'
import { useTranslations } from 'next-intl'
import { AreaType, ClimbType } from '@/js/types'
import { TopoClimbListSection } from './TopoClimbListSection'
import { useEffect, useState } from 'react'
import testImage1 from './topo2.jpg'
import testImage2 from './topo3.jpg'
import testImage3 from './topo.jpg'
import { Topo } from '@/app/[locale]/(default)/components/Topo/Topo'
import { decodeHtmlEntities } from '@/js/utils'
import { ArrowCounterClockwise, ArrowUp, Check, Circle, NumberCircleZero, Pencil } from '@phosphor-icons/react'
import { ANCHOR, ARROW, RouteInfo, resetRouteTopo, setTerminationStyle, toggleDrawing, setActiveRoute, removeLastPoint, scaleTopo, BELAY } from '@/app/[locale]/(default)/components/Topo/paperFunctions'
import clx from 'classnames'
import * as Slider from '@radix-ui/react-slider'

export const TopoEditor: React.FC<{ area: AreaType }> = ({ area }) => {
  const t = useTranslations()
  const [activeRoute, setActiveRouteState] = useState<RouteInfo | undefined>()
  const [activeTopoImage, setActiveTopoImage] = useState(testImage2)
  const [termination, setTerminationState] = useState(ANCHOR)
  const [drawingState, setDrawingState] = useState(false)
  const [scaleState, setScaleState] = useState(1)

  const handleClimbClick = (climb: ClimbType, index: number): void => {
    const activeRouteInfo: RouteInfo = ({ id: climb.id, routeNumber: index, routeName: decodeHtmlEntities(climb.name) })
    if (drawingState) setDrawingState(false)
    setActiveRouteState(activeRouteInfo)
  }

  const handleScaleValueChange = (value: number[]): void => {
    setScaleState(value[0])
  }

  useEffect(() => {
    scaleTopo(scaleState)
  }, [scaleState])

  useEffect(() => {
    setTerminationStyle(termination)
  }, [termination])

  useEffect(() => {
    toggleDrawing(drawingState)
  }, [drawingState])

  useEffect(() => {
    if (activeRoute != null) {
      if (!setActiveRoute(activeRoute)) setDrawingState(true)
      scaleTopo(scaleState)
      setTerminationStyle(termination)
    }
  }, [activeRoute])

  return (
    <div
      className='' tabIndex={-1} onKeyUp={(e) => {
        e.key === 'Enter' && setDrawingState(!drawingState)
        e.key === 'Escape' && removeLastPoint()
      }} onDoubleClick={(e) => drawingState && setDrawingState(false)}
    >
      <div className='mb-4 bg-amber-100 border-solid border-2 border-amber-200 rounded p-4 inline-block'>
        <div className='mb-2 font-extrabold'>{t.rich('Edit.topoWarning', { link: chunks => <a className='underline' href='https://discord.com/channels/815145484003967026/1195881108093538446'>{chunks}</a> })}</div>
        <div className='mb-2 font-bold'><span>{t('Edit.topoInstructions')}</span></div>
        <div className='mb-2'><p>{t('Edit.choosePhoto')}</p></div>
        <div className='mb-2'><p>{t('Edit.chooseRoute')}</p></div>
        <div className='mb-2'><span className=' font-bold '>{t('Edit.keyboard')} </span><span>{t('Edit.keyboardHelp')}</span></div>
        <div className=''><span className=' font-bold '>{t('Edit.mouse')} </span><span>{t('Edit.mouseHelp')}</span></div>
      </div>
      <div>
        <h3 className=''>{t('Edit.topoImages')}</h3>
        <hr className='mt-2 mb-6 border-2 border-base-content' />
        <div className='flex flex-row h-32 gap-4'>
          <img src={testImage1.src} alt='' className='hover:opacity-75' onClick={() => { setActiveTopoImage(testImage1); setActiveRouteState(undefined) }} />
          <img src={testImage2.src} alt='' className='hover:opacity-75' onClick={() => { setActiveTopoImage(testImage2); setActiveRouteState(undefined) }} />
          <img src={testImage3.src} alt='' className='hover:opacity-75' onClick={() => { setActiveTopoImage(testImage3); setActiveRouteState(undefined) }} />
        </div>
      </div>
      <div className='grid grid-cols-6 my-8 gap-8'>
        <TopoClimbListSection area={area} activeRoute={activeRoute} onClick={handleClimbClick} />
        <div id='topo' className='col-start-2 col-end-7'>
          <h3 className=''>{t('Edit.topoEditor')}</h3>
          <hr className='mt-2 mb-6 border-2 border-base-content' />

          <div className='flex flex-row gap-4 mb-6 items-center'>
            <div className={clx('btn bg-gray-200', drawingState ? '!btn-accent' : '', (activeRoute != null) ? '' : 'btn-disabled')} onClick={() => { setDrawingState(!drawingState) }}>{drawingState ? <Check size={16} /> : <Pencil size={16} />}{drawingState ? t('Edit.finish') : t('Edit.draw')}</div>
            <div className={clx('btn bg-gray-200', (activeRoute != null) ? '' : 'btn-disabled')} onClick={resetRouteTopo}><ArrowCounterClockwise size={16} />{t('Common.reset')}</div>
            <div className='border-r-[1px] h-5 border-solid border-gray-400' />
            <div className='text-sm'>{t('Edit.termination')}</div>
            <div className={clx('btn  bg-gray-200', termination === ANCHOR && (activeRoute != null) ? '!btn-accent' : '', (activeRoute != null) ? '' : 'btn-disabled')} onClick={() => { setTerminationState(ANCHOR) }}>
              <Circle size={16} />
            </div>
            <div className={clx('btn  bg-gray-200', termination === BELAY && (activeRoute != null) ? '!btn-accent' : '', (activeRoute != null) ? '' : 'btn-disabled')} onClick={() => { setTerminationState(BELAY) }}>
              <NumberCircleZero size={16} />
            </div>
            <div className={clx('btn  bg-gray-200', termination === ARROW && (activeRoute != null) ? '!btn-accent' : '', (activeRoute != null) ? '' : 'btn-disabled')} onClick={() => { setTerminationState(ARROW) }}>
              <ArrowUp size={16} />
            </div>
            <div className='border-r-[1px] h-5 border-solid border-gray-400' />
            <div className='text-sm'>{t('Edit.scaleLabel')}</div>
            <ScaleSlider handleScaleValueChange={handleScaleValueChange} enabled={(activeRoute != null)} />
          </div>
          <Topo activeRoute={activeRoute} image={activeTopoImage} isEditor />
        </div>
      </div>
    </div>
  )
}

const ScaleSlider: React.FC<{ handleScaleValueChange: (arg: number[]) => void, enabled: boolean }> = ({ handleScaleValueChange, enabled }) => {
  const t = useTranslations()
  return (
    <form>
      <Slider.Root
        disabled={!enabled}
        className='relative flex items-center select-none touch-none w-[200px] h-5'
        defaultValue={[1]}
        min={0.5}
        max={1.5}
        step={0.25}
        onValueChange={(value) => handleScaleValueChange(value)}
      >
        <Slider.Track className={clx('relative grow rounded-full h-[3px]', enabled ? 'bg-gray-400' : 'bg-gray-300')}>
          <Slider.Range className={clx('absolute rounded-full h-full', enabled ? 'bg-ob-primary' : 'bg-gray-300')} />
        </Slider.Track>
        <Slider.Thumb
          className={clx('block w-5 h-5 shadow-[0_0_0_3px] shadow-shadow rounded-[10px]  focus:outline-none  focus:shadow-shadow', enabled ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-200')}
          aria-label={t('Edit.volume')}
        />
      </Slider.Root>
    </form>
  )
}
