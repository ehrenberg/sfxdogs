<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import BottomNav from '@/ui/BottomNav.vue'
import Sidebar from '@/ui/Sidebar.vue'
import UndoToast from '@/ui/UndoToast.vue'
import UpdatePrompt from './UpdatePrompt.vue'
import { contentId } from './contentScroll'
import { appName, homeLabel, homePath, navigationEntries } from './navigation'
import { toastDuration, useToastStore } from './toastStore'

const navigationLabel = 'Hauptnavigation'
const route = useRoute()
const content = ref<HTMLElement | null>(null)
const toast = useToastStore()
const bare = computed(() => route.meta.bare === true)
const welcome = computed(() => route.meta.onboarding === true)

function focusContent(): void {
  content.value?.focus()
}

watch(() => route.path, focusContent, { flush: 'post' })
</script>

<template>
  <div class="app-layout" :class="{ 'app-layout--bare': bare, 'app-layout--welcome': welcome }">
    <a class="app-layout__skip" :href="`#${contentId}`" @click.prevent="focusContent"
      >Zum Inhalt springen</a
    >
    <Sidebar
      v-if="!welcome"
      class="app-layout__sidebar"
      :items="navigationEntries"
      :label="navigationLabel"
      :app-name="appName"
      :home-path="homePath"
      :home-label="homeLabel"
    />
    <main :id="contentId" ref="content" class="app-layout__content" tabindex="-1">
      <RouterView />
    </main>
    <div class="app-layout__notices">
      <UndoToast
        :open="toast.open"
        :message="toast.message"
        :action-label="toast.canUndo ? 'Rückgängig' : ''"
        :duration="toastDuration"
        @action="toast.undo"
        @dismiss="toast.dismiss"
      />
      <UpdatePrompt />
    </div>
    <BottomNav
      v-if="!bare"
      class="app-layout__bottom-nav"
      :items="navigationEntries"
      :label="navigationLabel"
    />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

.app-layout__skip {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--leash);
  color: var(--on-dark);
  font-weight: 800;
  text-decoration: none;
  transform: translateY(-200%);
}

.app-layout__skip:focus {
  transform: none;
}

.app-layout__content {
  --content-max: 720px;
  --content-pad: var(--space-4);
  flex: 1;
  min-height: 0;
  padding: var(--space-6)
    max(var(--content-pad), calc((100% - var(--content-max)) / 2 + var(--content-pad)))
    var(--space-8);
  overflow-y: auto;
  overscroll-behavior-y: contain;
  outline: none;
}

.app-layout__sidebar {
  display: none;
}

.app-layout__bottom-nav {
  flex: none;
  z-index: 1;
}

.app-layout__notices {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  position: fixed;
  right: var(--space-4);
  bottom: calc(var(--nav-height) + var(--space-3) + env(safe-area-inset-bottom, 0px));
  left: var(--space-4);
  z-index: 2;
}

.app-layout--bare .app-layout__content {
  padding-bottom: calc(var(--space-8) + env(safe-area-inset-bottom, 0px));
}

.app-layout--bare .app-layout__notices {
  bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0px));
}

@media (min-width: 960px) {
  .app-layout {
    padding-left: var(--sidebar-width);
  }

  .app-layout--welcome {
    padding-left: 0;
  }

  .app-layout--welcome .app-layout__content {
    --content-max: 560px;
    padding-right: max(
      var(--content-pad),
      calc((100% - var(--content-max)) / 2 + var(--content-pad))
    );
    padding-left: max(
      var(--content-pad),
      calc((100% - var(--content-max)) / 2 + var(--content-pad))
    );
  }

  .app-layout__sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    display: flex;
    overflow-y: auto;
  }

  .app-layout__bottom-nav {
    display: none;
  }

  .app-layout__content {
    --content-max: 960px;
    --content-pad: var(--space-8);
    padding: var(--space-12)
      max(var(--content-pad), calc(100% - var(--content-max) + var(--content-pad))) var(--space-12)
      var(--content-pad);
  }

  .app-layout__notices {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    right: var(--space-8);
    bottom: var(--space-8);
    left: auto;
    max-width: 420px;
  }
}
</style>
