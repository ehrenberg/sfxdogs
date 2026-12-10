import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import type { Dog, DogColor, DogSex } from '@/data'
import type { PreparedPhoto } from './domain/photo'

export const currentDogKey = 'device.currentDog'

export interface DogDraft {
  name: string
  born: string | null
  sex: DogSex | null
  color?: DogColor
}

export const useDogsStore = defineStore('dogs', () => {
  const data = dataLayer()
  const all = useLive(() => data.dogs.watchList(), [])
  const chosen = useLive(() => data.settings.watch(currentDogKey), null)
  const storedPhotos = useLive(() => data.dogPhotos.watchAll(), [])
  const photoUrls = ref<Record<string, string>>({})

  const dogs = computed(() =>
    all.state.value
      .filter((dog) => dog.archivedAt === null)
      .sort((first, second) => first.createdAt.localeCompare(second.createdAt)),
  )
  const archivedDogs = computed(() => all.state.value.filter((dog) => dog.archivedAt !== null))
  const currentDog = computed<Dog | undefined>(
    () => dogs.value.find((dog) => dog.id === chosen.state.value) ?? dogs.value[0],
  )
  const currentDogId = computed(() => currentDog.value?.id ?? '')
  const loaded = computed(() => all.loaded.value && chosen.loaded.value)

  watch(storedPhotos.state, (photos) => {
    for (const url of Object.values(photoUrls.value)) {
      URL.revokeObjectURL(url)
    }
    photoUrls.value = Object.fromEntries(
      photos.map((photo) => [
        photo.dogId,
        URL.createObjectURL(new Blob([photo.bytes], { type: photo.mimeType })),
      ]),
    )
  })

  function whenLoaded(): Promise<void> {
    if (loaded.value) {
      return Promise.resolve()
    }
    return new Promise((resolve) => {
      const stop = watch(loaded, (isLoaded) => {
        if (isLoaded) {
          stop()
          resolve()
        }
      })
    })
  }

  async function hasAnyDog(): Promise<boolean> {
    return (await data.dogs.listActive()).length > 0
  }

  async function select(id: string): Promise<void> {
    await data.settings.set(currentDogKey, id)
  }

  async function add(draft: DogDraft, photo?: PreparedPhoto): Promise<Dog> {
    const dog = await data.dogs.create(draft)
    if (photo) {
      await data.dogPhotos.set({ dogId: dog.id, ...photo })
    }
    await select(dog.id)
    return dog
  }

  async function change(id: string, draft: DogDraft): Promise<void> {
    await data.dogs.update(id, draft)
  }

  async function setPhoto(dogId: string, photo: PreparedPhoto): Promise<boolean> {
    return data.dogPhotos.set({ dogId, ...photo })
  }

  async function removePhoto(dogId: string): Promise<void> {
    await data.dogPhotos.remove(dogId)
  }

  async function archive(id: string): Promise<void> {
    await data.dogs.archive(id)
  }

  async function unarchive(id: string): Promise<void> {
    await data.dogs.unarchive(id)
  }

  return {
    dogs,
    archivedDogs,
    currentDog,
    currentDogId,
    photoUrls,
    loaded,
    whenLoaded,
    hasAnyDog,
    select,
    add,
    change,
    setPhoto,
    removePhoto,
    archive,
    unarchive,
  }
})
