import '@/styles/main.css'
import { startApp } from './bootstrap'

const root = document.querySelector('#app')
if (root) {
  void startApp(root)
}
