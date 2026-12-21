<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import { getRecruitChannel, getSimpleRecruitChannelList } from '@/api/hrm/recruit/channel'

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
const selectedChannel = ref<HrmRecruitChannelRespVO>() // 当前回显的停用招聘渠道
const loading = ref(false) // 招聘渠道列表的加载中
const channelOptions = computed(() => {
  const options = channelList.value.filter(
    (channel): channel is HrmRecruitChannelRespVO & { id: number } =>
      channel.id !== undefined && !props.excludeIds.includes(channel.id)
  )
  const currentChannel = selectedChannel.value
  if (
    currentChannel?.id === undefined ||
    props.excludeIds.includes(currentChannel.id) ||
    options.some((channel) => channel.id === currentChannel.id)
  ) {
    return options
  }
  return [currentChannel as HrmRecruitChannelRespVO & { id: number }, ...options]
})
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 补充当前选中的招聘渠道，支持已停用渠道回显 */
async function ensureSelectedChannel() {
  const channelId = props.modelValue
  selectedChannel.value = undefined
  if (channelId == null || channelList.value.some((channel) => channel.id === channelId)) {
    return
  }
  const channel = await getRecruitChannel(channelId)
  if (props.modelValue === channelId && channel?.id === channelId) {
    selectedChannel.value = channel
  }
}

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
    await ensureSelectedChannel()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return channelOptions.value.find((channel) => channel.id === id)?.name ?? ''
}

watch(
  () => props.modelValue,
  async () => {
    // 列表加载完成后会统一补查
    if (loading.value) {
      return
    }
    await ensureSelectedChannel()
  }
)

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
    />
  </ElSelect>
</template>
