import { defineStore } from 'pinia'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import type { Topic } from '@/data'
import { useDogsStore } from '@/features/hunde/store'

export const useTopicsStore = defineStore('topics', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const live = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.topics.watchForDog(dogs.currentDogId)),
    [],
  )

  async function add(title: string, dogId: string = dogs.currentDogId): Promise<Topic> {
    return data.topics.create({ dogId, title: title.trim().slice(0, 120) })
  }

  return { topics: live.state, loaded: live.loaded, add }
})
