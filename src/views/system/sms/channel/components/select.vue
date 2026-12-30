<!-- 系统短信渠道选择器 -->
<script lang="ts" setup>
import type { SmsChannelSimpleRespVO } from '@/api/system/sms/channel'

import { getSimpleSmsChannelList } from '@/api/system/sms/channel'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'SystemSmsChannelSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: SmsChannelSimpleRespVO[] // 父级已加载的选项，传入后不自行查询，也不禁用停用项
    placeholder?: string
  }>(),
  {
    placeholder: '请选择短信渠道'
  }
)
const modelValue = defineModel<number>() // 短信渠道编号

const list = ref<SmsChannelSimpleRespVO[]>([])
const channelOptions = computed<(SmsChannelSimpleRespVO & { disabled?: boolean })[]>(
  () => props.options ?? buildStatusOptions(list.value)
)

/** 获取短信渠道的显示文本 */
function getChannelLabel(channel: SmsChannelSimpleRespVO) {
  return (
    channel.signature + `【 ${getDictLabel(DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE, channel.code)}】`
  )
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  const channel = channelOptions.value.find((item) => item.id === id)
  return channel ? getChannelLabel(channel) : ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  list.value = await getSimpleSmsChannelList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption
      v-for="channel in channelOptions"
      :key="channel.id"
      :label="getChannelLabel(channel)"
      :value="channel.id"
      :disabled="channel.disabled"
    />
  </ElSelect>
</template>
