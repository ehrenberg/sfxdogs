import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { addDays, dayRange } from '@/app/dates'
import { useLive } from '@/app/useLive'
import { toLocalDate } from '@/data'
import type { FirstTimeCategory, Moment, NoteColor } from '@/data'
import { useDogsStore } from '@/features/hunde/store'
import { affirmationIndex } from './domain/affirmation'
import { walkPathDays } from './domain/walkPath'

export interface MomentDraft {
  text: string
  topicId: string | null
  distanceMeters: number | null
  snack: string | null
}

export interface FirstTimeDraft {
  title: string
  happenedOn: string
  category: FirstTimeCategory
  noteColor: NoteColor
}

export const useDiaryStore = defineStore('diary', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const today = ref(data.clock())
  const affirmationSteps = ref(0)

  const todayDate = computed(() => toLocalDate(today.value))
  const range = computed(() => dayRange(addDays(today.value, 1 - walkPathDays), walkPathDays))

  const moments = useLive(
    () =>
      dogs.currentDogId === ''
        ? undefined
        : data.moments.watchForDog(dogs.currentDogId, range.value),
    [],
  )
  const firstTimes = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.firstTimes.watchForDog(dogs.currentDogId)),
    [],
  )
  const affirmations = useLive(() => data.affirmations.watchList(), [])

  const todaysMoments = computed(() =>
    moments.state.value.filter(
      (moment) => toLocalDate(new Date(moment.happenedAt)) === todayDate.value,
    ),
  )
  const affirmation = computed(() => {
    const sorted = [...affirmations.state.value].sort((first, second) =>
      first.id.localeCompare(second.id),
    )
    return sorted[affirmationIndex(today.value, affirmationSteps.value, sorted.length)]?.text ?? ''
  })

  function refreshToday(): void {
    today.value = data.clock()
  }

  function nextAffirmation(): void {
    affirmationSteps.value += 1
  }

  async function addMoment(draft: MomentDraft, asFirstTime: boolean): Promise<Moment> {
    const dogId = dogs.currentDogId
    const moment = await data.moments.create({ dogId, ...draft })
    if (asFirstTime) {
      await data.firstTimes.create({
        dogId,
        title: draft.text.slice(0, 200),
        momentId: moment.id,
      })
    }
    return moment
  }

  function momentById(id: string): Promise<Moment | undefined> {
    return data.moments.byId(id)
  }

  async function changeMoment(id: string, draft: MomentDraft): Promise<void> {
    await data.moments.update(id, draft)
  }

  async function removeMoment(id: string): Promise<void> {
    await data.moments.softDelete(id)
  }

  async function restoreMoment(id: string): Promise<void> {
    await data.moments.restore(id)
  }

  async function addFirstTime(draft: FirstTimeDraft): Promise<string> {
    return (await data.firstTimes.create({ dogId: dogs.currentDogId, ...draft })).id
  }

  function firstTimeById(id: string) {
    return data.firstTimes.byId(id)
  }

  async function changeFirstTime(id: string, draft: FirstTimeDraft): Promise<void> {
    await data.firstTimes.update(id, draft)
  }

  async function removeFirstTime(id: string): Promise<void> {
    await data.firstTimes.softDelete(id)
  }

  async function restoreFirstTime(id: string): Promise<void> {
    await data.firstTimes.restore(id)
  }

  return {
    today,
    todayDate,
    moments: moments.state,
    momentsLoaded: moments.loaded,
    todaysMoments,
    firstTimes: firstTimes.state,
    firstTimesLoaded: firstTimes.loaded,
    affirmation,
    refreshToday,
    nextAffirmation,
    addMoment,
    momentById,
    changeMoment,
    removeMoment,
    restoreMoment,
    addFirstTime,
    firstTimeById,
    changeFirstTime,
    removeFirstTime,
    restoreFirstTime,
  }
})
