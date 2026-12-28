import { Climb } from '@/js/types'
import { WikiMarkdown } from '@/components/ui/WikiMarkdown'

export const ContentBlock: React.FC<Pick<Climb, 'content'>> = ({ content: { description } }) => {
  return (
    <>
      <div className='mb-3 flex justify-between items-center'>
        <h3>Description</h3>
      </div>
      <WikiMarkdown>{description}</WikiMarkdown>
    </>
  )
}
