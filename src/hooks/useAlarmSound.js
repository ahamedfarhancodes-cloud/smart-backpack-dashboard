import { useEffect } from 'react'
import { startSiren, stopSiren } from '../utils/alarmSound'

// Plays the siren while `active` is true
export function useAlarmSound(active) {
  useEffect(() => {
    if (active) startSiren()
    else stopSiren()
    return stopSiren
  }, [active])
}
