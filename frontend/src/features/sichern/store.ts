import { defineStore } from 'pinia'
import { computed } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { downloadText } from '@/app/download'
import { useLive } from '@/app/useLive'
import { toTimestamp } from '@/data'
import type { ImportSummary } from '@/data'
import { backupFileName, lastBackupKey, parseBackupText } from './domain/backup'

export const useBackupStore = defineStore('backup', () => {
  const data = dataLayer()
  const stored = useLive(() => data.settings.watch(lastBackupKey), null)
  const lastBackupAt = computed(() =>
    typeof stored.state.value === 'string' ? stored.state.value : null,
  )

  async function exportToFile(): Promise<void> {
    const file = await data.exportData()
    const now = data.clock()
    downloadText(backupFileName(now), JSON.stringify(file), 'application/json')
    await data.settings.set(lastBackupKey, toTimestamp(now))
  }

  async function importFromText(text: string): Promise<ImportSummary> {
    return data.importData(parseBackupText(text))
  }

  return { lastBackupAt, exportToFile, importFromText }
})
