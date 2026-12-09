import { createPinia } from 'pinia'
import { createApp } from 'vue'
import '@/styles/main.css'
import App from './App.vue'
import { createAppRouter } from './router'

createApp(App).use(createPinia()).use(createAppRouter()).mount('#app')
