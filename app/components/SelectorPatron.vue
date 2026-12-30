<script setup>
// Patrón de cobro (COB): semanal + día, quincenal + 2 días del mes, mensual + 1 día.
const modelo = defineModel({ type: Object, required: true }); // { frecuencia, diaSemana, diasMes }

const frecuencias = [
  { v: 'SEMANAL', t: 'Semanal' },
  { v: 'QUINCENAL', t: 'Quincenal' },
  { v: 'MENSUAL', t: 'Mensual' },
];

function elegir(f) {
  if (f === 'SEMANAL') modelo.value = { frecuencia: f, diaSemana: modelo.value.diaSemana ?? 1, diasMes: [] };
  if (f === 'QUINCENAL') modelo.value = { frecuencia: f, diaSemana: null, diasMes: [1, 16] };
  if (f === 'MENSUAL') modelo.value = { frecuencia: f, diaSemana: null, diasMes: [modelo.value.diasMes?.[0] ?? 1] };
}
function dia(i, valor) {
  const d = Math.max(1, Math.min(31, Number(valor) || 1));
  const dias = [...modelo.value.diasMes];
  dias[i] = d;
  modelo.value = { ...modelo.value, diasMes: dias };
}
</script>

<template>
  <div class="space-y-3">
    <div class="grid grid-cols-3 gap-2">
      <Button v-for="f in frecuencias" :key="f.v" type="button" size="lg" :variant="modelo.frecuencia === f.v ? 'default' : 'outline'" @click="elegir(f.v)">
        {{ f.t }}
      </Button>
    </div>

    <div v-if="modelo.frecuencia === 'SEMANAL'" class="grid grid-cols-4 gap-2">
      <Button
        v-for="(d, i) in DIAS_SEMANA"
        :key="d"
        type="button"
        size="sm"
        :variant="modelo.diaSemana === i + 1 ? 'default' : 'secondary'"
        @click="modelo = { ...modelo, diaSemana: i + 1 }"
      >
        {{ d.slice(0, 3) }}
      </Button>
    </div>

    <div v-else-if="modelo.frecuencia === 'QUINCENAL'" class="flex items-center gap-2">
      <span class="text-sm">Días</span>
      <Input :model-value="modelo.diasMes[0]" type="number" min="1" max="31" inputmode="numeric" class="w-20" aria-label="Primer día" @update:model-value="(v) => dia(0, v)" />
      <span class="text-sm">y</span>
      <Input :model-value="modelo.diasMes[1]" type="number" min="1" max="31" inputmode="numeric" class="w-20" aria-label="Segundo día" @update:model-value="(v) => dia(1, v)" />
      <span class="text-sm">de cada mes</span>
    </div>

    <div v-else-if="modelo.frecuencia === 'MENSUAL'" class="flex items-center gap-2">
      <span class="text-sm">El día</span>
      <Input :model-value="modelo.diasMes[0]" type="number" min="1" max="31" inputmode="numeric" class="w-20" aria-label="Día del mes" @update:model-value="(v) => dia(0, v)" />
      <span class="text-sm">de cada mes</span>
    </div>

    <p class="text-sm text-muted-foreground">Pagará {{ textoPatron(modelo) }}<span v-if="modelo.diasMes?.some((d) => d > 28)"> (en meses cortos, el último día)</span></p>
  </div>
</template>
