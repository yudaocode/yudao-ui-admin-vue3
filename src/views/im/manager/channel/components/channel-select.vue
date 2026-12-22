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

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return channelList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="channelId" class="!w-full" placeholder="请选择频道">
    <ElOption v-for="c in channelList" :key="c.id" :label="c.name" :value="c.id" />
  </ElSelect>
</template>
