<script lang="ts" setup>
import type { ImChannelRespVO } from '@/api/im/manager/channel'

import { getSimpleChannelList } from '@/api/im/manager/channel'

defineOptions({ name: 'ImChannelSelect' })

const props = defineProps<{
  modelValue?: number // 频道编号
}>()
const emit = defineEmits<{ 'update:modelValue': [value?: number] }>()

const channelId = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const channelList = ref<ImChannelRespVO[]>([])

/** 加载频道精简列表 */
async function getList() {
  channelList.value = await getSimpleChannelList()
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>

<template>
  <el-select v-model="channelId" class="!w-full">
    <el-option v-for="c in channelList" :key="c.id" :label="c.name" :value="c.id" />
  </el-select>
</template>
