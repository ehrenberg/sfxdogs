declare const __APP_VERSION__: string

declare module '*?sfx-icon' {
  const body: string
  export default body
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}
