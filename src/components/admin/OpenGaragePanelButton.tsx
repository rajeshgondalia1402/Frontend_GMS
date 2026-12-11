import { LogIn } from 'lucide-react'
import { ActionButton } from '@/components/common'
import type { GarageReportGarage } from '@/types/admin'

/**
 * Opens this garage's own panel in a new tab, signed in as the garage in
 * admin view — no garage password asked. The panel is view only.
 */
export function openGaragePanel(garage: Pick<GarageReportGarage, 'id'>): void {
  window.open(`/admin/garages/${garage.id}/open`, '_blank', 'noopener')
}

export function OpenGaragePanelButton({
  garage,
  wide = false,
}: {
  garage: Pick<GarageReportGarage, 'id' | 'garageName'>
  /** Full-width labelled button for the mobile cards; compact in a table row. */
  wide?: boolean
}) {
  const label = `Open ${garage.garageName}'s panel (view only)`
  return (
    <ActionButton
      tone="neutral"
      layout={wide ? 'card' : 'row'}
      title={label}
      aria-label={label}
      icon={<LogIn className={wide ? 'h-4 w-4' : 'h-3.5 w-3.5'} />}
      onClick={() => openGaragePanel(garage)}
      className={wide ? 'w-full' : 'px-2.5'}
    >
      {wide ? 'Open Garage Panel' : <span className="hidden 2xl:inline">Panel</span>}
    </ActionButton>
  )
}
