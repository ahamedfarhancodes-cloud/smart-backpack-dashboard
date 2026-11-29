import { loadSettings, saveSettings } from '../settings'
import { formatEventId, seedDrafts } from '../simulator'

export function createLocalSource() {
  let counter = 0
  const withIds = (drafts) =>
    drafts.map((draft) => ({ ...draft, id: formatEventId(++counter) }))

  return {
    mode: 'local',

    async load() {
      // Oldest first gets the smallest id; the dashboard wants newest first
      const events = withIds(seedDrafts()).reverse()
      return { events, settings: loadSettings(), status: null }
    },

    async insertEvents(drafts) {
      return withIds(drafts)
    },

    async saveSettings(patch) {
      const current = loadSettings()
      saveSettings({
        ...current,
        ...patch,
        notifications: { ...current.notifications, ...patch.notifications },
      })
    },

    async saveStatus() {},

    async clearSimulated() {},

    async seedHistory() {
      return withIds(seedDrafts()).reverse()
    },
  }
}