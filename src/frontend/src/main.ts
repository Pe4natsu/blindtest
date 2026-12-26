import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

// <site>/dev shows every screen with made-up data. Left out of the built site.
if (import.meta.env.DEV && /^dev(\/|$)/.test(location.pathname.slice(import.meta.env.BASE_URL.length))) {
  void import('./dev/DevApp.vue').then((dev) => createApp(dev.default).mount('#app'))
} else {
  createApp(App).mount('#app')
}
