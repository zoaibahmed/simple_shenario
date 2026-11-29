import type { ReactNode } from 'react'
import * as Accordion from '@radix-ui/react-accordion'
import { Minus, Plus } from 'lucide-react'

export function HouseAccordion({ items, label }: { label: string; items: { id: string; title: string; content: ReactNode }[] }) {
  return <Accordion.Root type="multiple" defaultValue={[]} className="house-accordion" role="group" aria-label={label}>{items.map(item => <Accordion.Item className="house-accordion-item" value={item.id} key={item.id}><Accordion.Header><Accordion.Trigger className="house-accordion-trigger"><span>{item.title}</span><span className="house-accordion-symbol" aria-hidden="true"><Plus className="house-accordion-plus" size={18} strokeWidth={1.2} /><Minus className="house-accordion-minus" size={18} strokeWidth={1.2} /></span></Accordion.Trigger></Accordion.Header><Accordion.Content className="house-accordion-content"><div>{item.content}</div></Accordion.Content></Accordion.Item>)}</Accordion.Root>
}
