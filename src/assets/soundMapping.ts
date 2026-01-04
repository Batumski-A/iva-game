export const SOUND_EVENTS = [
  'spike_warning',
  'spike_activate',
  'level_fail',
  'level_complete',
  'laser_warning',
  'laser_activate',
  'gate_open',
  'gate_close',
  'checkpoint',
  'trap_trigger',
] as const

export type SoundEventId = (typeof SOUND_EVENTS)[number]

export type SoundStyle = 'industrial' | 'digital_punch' | 'minimal' | 'mechanical'

export const SOUND_EVENT_DESCRIPTIONS: Record<SoundEventId, string> = {
  spike_warning: 'A short warning cue before spikes activate.',
  spike_activate: 'A sharp activation cue when spikes become lethal.',
  level_fail: 'A failure sting when the player dies or soft-fails.',
  level_complete: 'A completion cue when the level is beaten.',
  laser_warning: 'A warning cue before a laser turns on.',
  laser_activate: 'A laser activation zap.',
  gate_open: 'A gate opening mechanical cue.',
  gate_close: 'A gate closing mechanical cue.',
  checkpoint: 'A checkpoint activation chime (not musical).',
  trap_trigger: 'A generic trap trigger click/snap.',
}

export type SoundFormat = 'wav' | 'ogg'


