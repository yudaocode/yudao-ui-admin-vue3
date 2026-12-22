<!-- 素材下拉选择；按 channelId 联动 -->
<script lang="ts" setup>
import type { ImChannelMaterialRespVO } from '@/api/im/manager/channel/material'

import { getSimpleManagerChannelMaterialList } from '@/api/im/manager/channel/material'

defineOptions({ name: 'ImMaterialSelect' })

const props = defineProps<{
  modelValue?: number // 素材编号
  channelId?: number // 频道编号
}>()
const emit = defineEmits<{ 'update:modelValue': [value?: number] }>()

const materialId = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const materialList = ref<ImChannelMaterialRespVO[]>([])

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return materialList.value.find((item) => item.id === id)?.title ?? ''
}

watch(
  () => props.channelId,
  async (id) => {
    emit('update:modelValue', undefined)
    materialList.value = id ? await getSimpleManagerChannelMaterialList(id) : []
  },
  { immediate: true }
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="materialId" :disabled="!channelId" class="!w-full" placeholder="请选择素材">
    <ElOption v-for="m in materialList" :key="m.id" :label="m.title" :value="m.id" />
  </ElSelect>
</template>
