import { defineStore } from 'pinia'
import { computed } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { dayRange } from '@/app/dates'
import { useLive } from '@/app/useLive'
import type { Tag, TagGroup, Walk } from '@/data'
import { useDiaryStore } from '@/features/heute/store'
import { useDogsStore } from '@/features/hunde/store'
import type { Encounters } from './domain/ratio'

export interface WalkDetails {
  walk: Walk
  tagIds: string[]
  note: string
}

export const useWalksStore = defineStore('walks', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const diary = useDiaryStore()

  const todaysWalks = useLive(
    () =>
      dogs.currentDogId === ''
        ? undefined
        : data.walks.watchForDog(dogs.currentDogId, dayRange(diary.today, 1)),
    [],
  )
  const tasks = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.tasks.watchForDog(dogs.currentDogId)),
    [],
  )
  const tags = useLive(() => data.tags.watchOrdered(), [])
  const activeTasks = computed(() => tasks.state.value.filter((task) => task.active))

  async function saveWalk(
    encounters: Encounters,
    checks: Readonly<Record<string, boolean>>,
  ): Promise<Walk> {
    const walk = await data.walks.create({ dogId: dogs.currentDogId, ...encounters })
    for (const [taskId, done] of Object.entries(checks)) {
      await data.taskChecks.setForWalk(walk.id, taskId, done)
    }
    return walk
  }

  async function removeWalk(id: string): Promise<void> {
    await data.walks.softDelete(id)
  }

  async function restoreWalk(id: string): Promise<void> {
    await data.walks.restore(id)
  }

  async function loadDetails(walkId: string): Promise<WalkDetails | undefined> {
    const walk = await data.walks.byId(walkId)
    if (!walk) {
      return undefined
    }
    const walkTags = await data.walkTags.listForWalk(walkId)
    const note = await data.notes.forWalk(walkId)
    return { walk, tagIds: walkTags.map((entry) => entry.tagId), note: note?.text ?? '' }
  }

  async function saveDetails(
    walkId: string,
    tagIds: readonly string[],
    note: string,
  ): Promise<void> {
    await data.walkTags.setForWalk(walkId, tagIds)
    await data.notes.setForWalk(walkId, note.slice(0, 2000))
  }

  async function addTag(name: string, group: TagGroup): Promise<Tag> {
    return data.tags.create({ name: name.trim().slice(0, 40), group })
  }

  return {
    todaysWalks: todaysWalks.state,
    activeTasks,
    tags: tags.state,
    saveWalk,
    removeWalk,
    restoreWalk,
    loadDetails,
    saveDetails,
    addTag,
  }
})
