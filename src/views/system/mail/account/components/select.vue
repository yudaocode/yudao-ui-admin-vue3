<!-- 系统邮箱账号选择器 -->
<script lang="ts" setup>
import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'

import { getSimpleMailAccountList } from '@/api/system/mail/account'

defineOptions({ name: 'SystemMailAccountSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    placeholder?: string
  }>(),
  {
    placeholder: '请选择邮箱账号'
  }
)
const modelValue = defineModel<number>() // 邮箱账号编号

const list = ref<MailAccountSimpleRespVO[]>([])

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.mail ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleMailAccountList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.mail" :value="item.id" />
  </ElSelect>
</template>
