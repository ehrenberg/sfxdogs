<template>
  <ul class="list-group">
    <slot />
  </ul>
</template>

<style scoped>
.list-group {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--card);
  list-style: none;
}

.list-group > :deep(li) {
  position: relative;
}

.list-group > :deep(li + li)::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 2.5rem;
  height: 1px;
  background: var(--line);
  content: '';
}
</style>
