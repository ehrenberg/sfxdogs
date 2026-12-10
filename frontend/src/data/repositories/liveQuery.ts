import { liveQuery } from 'dexie'

export interface LiveSubscription {
  unsubscribe(): void
}

export interface LiveObserver<Value> {
  next: (value: Value) => void
  error?: (error: unknown) => void
}

export interface LiveQuery<Value> {
  subscribe(observer: LiveObserver<Value>): LiveSubscription
}

export function observe<Value>(query: () => Promise<Value>): LiveQuery<Value> {
  return liveQuery(async () => await query())
}
