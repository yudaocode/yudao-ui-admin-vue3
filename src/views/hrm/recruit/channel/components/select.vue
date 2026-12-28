<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import { getSimpleRecruitChannelList } from '@/api/hrm/recruit/channel'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'HrmRecruitChannelSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    excludeIds?: number[]
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    filterable: true,
    excludeIds: () => [],
    placeholder: '请选择招聘渠道'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [channel: HrmRecruitChannelRespVO | undefined]
}>() // 定义 modelValue 更新和 change 事件

const channelList = ref<HrmRecruitChannelRespVO[]>([]) // 招聘渠道列表
const loading = ref(false) // 招聘渠道列表的加载中
const channelOptions = computed(() =>
  buildStatusOptions(channelList.value.filter((channel) => !props.excludeIds.includes(channel.id)))
)
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    channelOptions.value.find((channel) => channel.id === value)
  )
}

/** 获得招聘渠道列表 */
async function getChannelList() {
  loading.value = true
  try {
    channelList.value = await getSimpleRecruitChannelList()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return channelOptions.value.find((channel) => channel.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(getChannelList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    @change="handleChange"
  >
    <ElOption
      v-for="channel in channelOptions"
      :key="channel.id"
      :label="channel.name"
      :value="channel.id"
      :disabled="channel.disabled"
    />
  </ElSelect>
</template>
