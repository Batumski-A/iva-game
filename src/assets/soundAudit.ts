import { SOUND_EVENTS } from './soundMapping'
import { hasAnySoundForEvent, listSoundFilesForEvent } from './soundLoader'

let didRun = false

export function auditSoundsDev(): void {
  if (didRun) return
  didRun = true

  console.groupCollapsed('[IVA][sounds] Audit (dev-only)')

  const any = SOUND_EVENTS.some((e) => hasAnySoundForEvent(e))
  if (!any) {
    console.info('[IVA][sounds] No sounds detected yet. (No missing-event warnings until at least one exists.)')
    console.groupEnd()
    return
  }

  const missing = SOUND_EVENTS.filter((e) => !hasAnySoundForEvent(e))
  if (missing.length > 0) {
    console.warn(`[IVA][sounds] Missing sound events: ${missing.join(', ')}`)
  } else {
    console.info('[IVA][sounds] All sound events have at least one file/override.')
  }

  for (const e of SOUND_EVENTS) {
    const files = listSoundFilesForEvent(e)
    if (files.length > 0) {
      console.info(`[IVA][sounds] ${e}: ${files.join(', ')}`)
    }
  }

  console.groupEnd()
}


