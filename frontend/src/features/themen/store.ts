import { defineStore } from 'pinia'
import { computed } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { useLive } from '@/app/useLive'
import type { InboxItem, Method, MethodStatus, Task, Topic, TopicPlace, TopicStatus } from '@/data'
import { useDogsStore } from '@/features/hunde/store'

export interface TopicDraft {
  title: string
  place: TopicPlace | null
}

export interface MethodDraft {
  title: string
  source: string | null
  url: string | null
  status: MethodStatus
}

export const useTopicsStore = defineStore('topics', () => {
  const data = dataLayer()
  const dogs = useDogsStore()
  const live = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.topics.watchForDog(dogs.currentDogId)),
    [],
  )
  const topicIds = computed(() => live.state.value.map((topic) => topic.id))
  const methods = useLive(() => data.methods.watchForTopics(topicIds.value), [])
  const tasks = useLive(
    () => (dogs.currentDogId === '' ? undefined : data.tasks.watchForDog(dogs.currentDogId)),
    [],
  )
  const inbox = useLive(() => data.inboxItems.watchNewestFirst(), [])
  const activeTaskCount = computed(() => tasks.state.value.filter((task) => task.active).length)

  async function add(
    title: string,
    dogId: string = dogs.currentDogId,
    place: TopicPlace | null = null,
  ): Promise<Topic> {
    return data.topics.create({ dogId, title: title.trim().slice(0, 120), place })
  }

  async function change(id: string, draft: TopicDraft): Promise<void> {
    await data.topics.update(id, { title: draft.title.trim().slice(0, 120), place: draft.place })
  }

  async function setStatus(id: string, status: TopicStatus): Promise<void> {
    await data.topics.setStatus(id, status)
  }

  async function remove(id: string): Promise<void> {
    await data.topics.softDelete(id)
  }

  async function restore(id: string): Promise<void> {
    await data.topics.restore(id)
  }

  async function topicExists(id: string): Promise<boolean> {
    return (await data.topics.byId(id)) !== undefined
  }

  function momentsOf(topicId: string) {
    return data.moments.listForTopic(topicId)
  }

  async function addMethod(topicId: string, draft: MethodDraft): Promise<Method> {
    return data.methods.create({ topicId, ...draft })
  }

  async function changeMethod(id: string, draft: MethodDraft): Promise<void> {
    await data.methods.update(id, draft)
  }

  async function removeMethod(id: string): Promise<void> {
    await data.methods.softDelete(id)
  }

  async function restoreMethod(id: string): Promise<void> {
    await data.methods.restore(id)
  }

  async function addTask(topicId: string, title: string): Promise<Task> {
    const dogId = dogs.currentDogId
    return data.tasks.create({
      dogId,
      topicId,
      title: title.trim().slice(0, 200),
      active: await data.tasks.canActivateAnother(dogId),
    })
  }

  async function setTaskActive(id: string, active: boolean): Promise<void> {
    await data.tasks.update(id, { active })
  }

  async function removeTask(id: string): Promise<void> {
    await data.tasks.softDelete(id)
  }

  async function restoreTask(id: string): Promise<void> {
    await data.tasks.restore(id)
  }

  function inboxItemById(id: string): Promise<InboxItem | undefined> {
    return data.inboxItems.byId(id)
  }

  async function addInboxItem(url: string, title: string): Promise<InboxItem> {
    return data.inboxItems.create({ url, title: title === '' ? null : title.slice(0, 200) })
  }

  async function removeInboxItem(id: string): Promise<void> {
    await data.inboxItems.softDelete(id)
  }

  async function restoreInboxItem(id: string): Promise<void> {
    await data.inboxItems.restore(id)
  }

  return {
    topics: live.state,
    loaded: live.loaded,
    methods: methods.state,
    tasks: tasks.state,
    inbox: inbox.state,
    activeTaskCount,
    add,
    change,
    setStatus,
    remove,
    restore,
    topicExists,
    momentsOf,
    addMethod,
    changeMethod,
    removeMethod,
    restoreMethod,
    addTask,
    setTaskActive,
    removeTask,
    restoreTask,
    inboxItemById,
    addInboxItem,
    removeInboxItem,
    restoreInboxItem,
  }
})
