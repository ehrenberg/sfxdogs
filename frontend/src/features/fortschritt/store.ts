import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import type { Moment, Note, Tag, Topic, Walk, WalkTag } from '@/data'
import { useDogsStore } from '@/features/hunde/store'

export const useProgressStore = defineStore('progress', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const now = ref(data.clock())
  const moments = ref<Moment[]>([])
  const walks = ref<Walk[]>([])
  const walkTags = ref<WalkTag[]>([])
  const notes = ref<Note[]>([])
  const tags = ref<Tag[]>([])
  const topics = ref<Topic[]>([])
  const loaded = ref(false)
  const failed = ref(false)

  async function load(): Promise<void> {
    const dogId = dogs.currentDogId
    if (dogId === '') {
      return
    }
    failed.value = false
    try {
      const loadedWalks = await data.walks.listForDog(dogId)
      const walkIds = loadedWalks.map((walk) => walk.id)
      const [loadedMoments, loadedWalkTags, loadedNotes, loadedTags, loadedTopics] =
        await Promise.all([
          data.moments.listForDog(dogId),
          data.walkTags.listForWalks(walkIds),
          data.notes.listForWalks(walkIds),
          data.tags.listOrdered(),
          data.topics.listForDog(dogId),
        ])
      if (dogId !== dogs.currentDogId) {
        return
      }
      now.value = data.clock()
      walks.value = loadedWalks
      moments.value = loadedMoments
      walkTags.value = loadedWalkTags
      notes.value = loadedNotes
      tags.value = loadedTags
      topics.value = loadedTopics
    } catch {
      failed.value = true
    }
    loaded.value = true
  }

  return { now, moments, walks, walkTags, notes, tags, topics, loaded, failed, load }
})
