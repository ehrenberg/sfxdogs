<script setup lang="ts">
import { computed } from 'vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxCard from '@/ui/SfxCard.vue'
import AdminFrame from '../components/AdminFrame.vue'
import { overviewAreas, overviewFigures } from '../domain/adminText'
import { useAdminStore } from '../store'

const admin = useAdminStore()
const figures = computed(() => (admin.overview === null ? [] : overviewFigures(admin.overview)))
const areas = computed(() => overviewAreas(admin.overview))
</script>

<template>
  <AdminFrame title="Admin" back-to="/mehr" back-label="Mehr" :load="admin.loadOverview">
    <ListGroup>
      <ListRow
        v-for="area in areas"
        :key="area.to"
        :title="area.title"
        :subtitle="area.subtitle"
        :icon="area.icon"
        :to="area.to"
      />
    </ListGroup>

    <section v-if="figures.length > 0" class="admin-section">
      <SectionHeading title="Zahlen" />
      <SfxCard as="div">
        <dl class="admin-figures">
          <div v-for="figure in figures" :key="figure.label" class="admin-figures__row">
            <dt>{{ figure.label }}</dt>
            <dd>{{ figure.value }}</dd>
          </div>
        </dl>
      </SfxCard>
      <p class="admin-meta">Nur Zahlen. Inhalte der Tagebücher sind verschlüsselt.</p>
    </section>
  </AdminFrame>
</template>

<style scoped>
.admin-figures {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
}

.admin-figures__row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
}

.admin-figures__row dt {
  font-weight: 700;
}

.admin-figures__row dd {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 800;
}
</style>
