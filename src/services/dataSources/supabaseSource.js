import { supabase } from '../supabaseClient'
import { draftToRow, rowToEvent, rowsToSettings, settingsToRows, statusRow } from '../mappers'
import { seedDrafts } from '../simulator'

const MAX_EVENTS = 500

// Supabase returns { data, error } instead of crashing. This turns an error into a real Error.
function unwrap(result) {
  if (result.error) {
    const message = String(result.error.message ?? result.error)
    if (/fetch|network|failed to load/i.test(message)) {
      throw new Error('Cannot reach Supabase. Check the internet connection and try again.')
    }
    throw new Error(message)
  }
  return result.data
}

// An update that matched no row (for example because RLS hid it) is not an error to
// Supabase, but it IS a problem for us
function unwrapUpdated(result) {
  const data = unwrap(result)
  if (Array.isArray(data) && data.length === 0) {
    throw new Error('The update was blocked: no matching row was changed.')
  }
  return data
}

export function createSupabaseSource(userId) {
  let deviceId = null

  return {
    mode: 'supabase',

    async load() {
      const device = unwrap(
        await supabase
          .from('devices')
          .select('id, name')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle(),
      )
      if (!device) {
        throw new Error(
          'No device is registered for this account yet. Run supabase/schema.sql in the Supabase SQL editor (see SETUP_GUIDE.md), then sign in again.',
        )
      }
      deviceId = device.id

      // Four independent reads run at the same time
      const [settingsResult, userResult, statusResult, eventsResult] = await Promise.all([
        supabase.from('device_settings').select('*').eq('device_id', deviceId).maybeSingle(),
        supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('device_status').select('*').eq('device_id', deviceId).maybeSingle(),
        supabase
          .from('security_events')
          .select('*')
          .eq('device_id', deviceId)
          .order('occurred_at', { ascending: false })
          .limit(MAX_EVENTS),
      ])

      const deviceSettings = unwrap(settingsResult)
      const userSettings = unwrap(userResult)
      const status = unwrap(statusResult)
      const events = unwrap(eventsResult).map(rowToEvent)

      return {
        events,
        settings: rowsToSettings({ device, deviceSettings, userSettings }),
        status: status
          ? { armed: status.armed, battery: Number(status.battery_percent) }
          : null,
      }
    },

    async insertEvents(drafts) {
      if (drafts.length === 0) return []
      const rows = drafts.map((draft) => draftToRow(draft, deviceId))
      const saved = unwrap(await supabase.from('security_events').insert(rows).select())
      return saved.map(rowToEvent)
    },

    async saveSettings(patch) {
      const rows = settingsToRows(patch)
      const now = new Date().toISOString()
      const jobs = []

      if (rows.device) {
        jobs.push(
          supabase.from('devices').update(rows.device).eq('id', deviceId).select('id').then(unwrapUpdated),
        )
      }
      if (rows.deviceSettings) {
        jobs.push(
          supabase
            .from('device_settings')
            .update({ ...rows.deviceSettings, updated_at: now })
            .eq('device_id', deviceId)
            .select('device_id')
            .then(unwrapUpdated),
        )
      }
      if (rows.userSettings) {
        jobs.push(
          supabase
            .from('user_settings')
            .upsert({ user_id: userId, ...rows.userSettings, updated_at: now }, { onConflict: 'user_id' })
            .then(unwrap),
        )
      }
      await Promise.all(jobs)
    },

    async saveStatus(device) {
      const row = statusRow(device)
      const updated = unwrap(
        await supabase
          .from('device_status')
          .update(row)
          .eq('device_id', deviceId)
          .select('device_id'),
      )
      // No status row exists yet (first run): create it once instead of failing forever
      if (Array.isArray(updated) && updated.length === 0) {
        unwrap(await supabase.from('device_status').insert({ device_id: deviceId, ...row }))
      }
    },

    async clearSimulated() {
      unwrap(
        await supabase
          .from('security_events')
          .delete()
          .eq('device_id', deviceId)
          .eq('simulated', true),
      )
    },

    async seedHistory() {
      return this.insertEvents(seedDrafts())
    },
  }
}