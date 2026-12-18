<!-- 单个属性的编辑控件：按属性目录的控件类型渲染，按取值类型转换；空值表示恢复引擎默认 -->
<script lang="ts" setup>
import type { PrintOptionMeta } from '../option-catalog'

import { getSwitchContract } from '../option-catalog'
import DraftInput from './draft-input.vue'

defineOptions({ name: 'PrintOptionEditor' })

/** name：属性名，开关按该属性自己的序列化合同读写（见 optionCatalog 的 getSwitchContract） */
const props = defineProps<{ meta: PrintOptionMeta; value: any; name?: string }>()
const emit = defineEmits<{ change: [value: any] }>()

const switchContract = computed(() => getSwitchContract(props.name))

const selectValue = computed(() =>
  props.value === undefined || props.value === null ? '' : String(props.value)
)

/** 按取值类型转换：空串恢复默认 */
function emitValue(raw: any) {
  if (raw === '' || raw === null || raw === undefined) {
    emit('change', undefined)
    return
  }
  if (props.meta.valueType === 'number') {
    const number = Number(raw)
    emit('change', Number.isFinite(number) ? number : undefined)
  } else if (props.meta.valueType === 'boolean') {
    emit('change', raw === true || raw === 'true')
  } else {
    emit('change', String(raw))
  }
}
</script>

<template>
  <el-select
    v-if="meta.control === 'select'"
    :model-value="selectValue"
    filterable
    allow-create
    default-first-option
    class="!w-full"
    @change="(value) => emitValue(value)"
  >
    <el-option
      v-for="item in meta.options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </el-select>
  <el-switch
    v-else-if="meta.control === 'switch'"
    :model-value="switchContract.isOn(value)"
    @change="(checked) => emit('change', checked ? switchContract.on : switchContract.off)"
  />
  <el-input-number
    v-else-if="meta.control === 'number'"
    :model-value="typeof value === 'number' ? value : value ? Number(value) : undefined"
    controls-position="right"
    class="!w-full"
    @change="(number) => emit('change', number ?? undefined)"
  />
  <div v-else-if="meta.control === 'color'" class="flex items-center gap-6px w-full">
    <el-color-picker
      :model-value="value || ''"
      show-alpha
      @change="(color) => emit('change', color || undefined)"
    />
    <DraftInput :value="value" clearable @change="(text) => emit('change', text || undefined)" />
  </div>
  <DraftInput
    v-else
    :value="value"
    :type="meta.control === 'textarea' ? 'textarea' : 'text'"
    :rows="2"
    clearable
    @change="(text) => emitValue(text)"
  />
</template>
