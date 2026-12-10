<script lang="ts" setup>
import type { ImChannelMaterialRespVO } from '@/api/im/manager/channel/material'

import { getSimpleManagerChannelMaterialList } from '@/api/im/manager/channel/material'

/** 素材下拉选择；按 channelId 联动 */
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

/** 切换频道时清空已选素材，并加载该频道的素材精简列表 */
watch(
  () => props.channelId,
  async (id) => {
    emit('update:modelValue', undefined)
    materialList.value = id ? await getSimpleManagerChannelMaterialList(id) : []
  },
  { immediate: true }
)
</script>

<template>
  <el-select v-model="materialId" :disabled="!channelId" class="!w-full">
    <el-option v-for="m in materialList" :key="m.id" :label="m.title" :value="m.id" />
  </el-select>
</template>
