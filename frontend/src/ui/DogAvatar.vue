<script setup lang="ts">
import { computed } from 'vue'

export type DogTone = 'sun' | 'card' | 'spark' | 'dusk' | 'leash' | 'calm'
export type DogAvatarSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    name: string
    photo?: string
    tone?: DogTone
    size?: DogAvatarSize
  }>(),
  { photo: '', tone: 'sun', size: 'md' },
)

const initial = computed(() => props.name.trim().charAt(0).toLocaleUpperCase('de'))
</script>

<template>
  <span
    class="dog-avatar"
    :class="[`dog-avatar--${tone}`, `dog-avatar--${size}`]"
    aria-hidden="true"
  >
    <img v-if="photo !== ''" class="dog-avatar__photo" :src="photo" alt="" />
    <span v-else class="dog-avatar__initial">{{ initial }}</span>
  </span>
</template>

<style scoped>
.dog-avatar {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 4rem;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--sun);
  color: var(--leash);
  font: 800 1.75rem/1 var(--font-display);
}

.dog-avatar--sm {
  width: 2rem;
  height: 2rem;
  font-size: 1rem;
}

.dog-avatar--lg {
  width: 5.5rem;
  height: 5.5rem;
  font-size: 2.5rem;
}

.dog-avatar--card {
  background: var(--card);
}

.dog-avatar--spark {
  background: var(--spark-strong);
  color: var(--white);
}

.dog-avatar--dusk {
  background: var(--dusk);
  color: var(--white);
}

.dog-avatar--leash {
  background: var(--leash);
  color: var(--on-dark);
}

.dog-avatar--calm {
  background: var(--calm);
}

.dog-avatar__photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
