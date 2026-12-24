<!-- 系统邮箱账号选择器 -->
<script lang="ts" setup>
import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'

import { getSimpleMailAccountList } from '@/api/system/mail/account'

defineOptions({ name: 'SystemMailAccountSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: MailAccountSimpleRespVO[] // 父级已加载的选项，传入后（含空数组）不再自查
    placeholder?: string
  }>(),
  {
    placeholder: '请选择邮箱账号'
  }
)
const modelValue = defineModel<number>() // 邮箱账号编号

const simpleList = ref<MailAccountSimpleRespVO[]>([]) // 组件自查的选项
const list = computed(() => props.options ?? simpleList.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.mail ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options !== undefined) {
    return
  }
  simpleList.value = await getSimpleMailAccountList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.mail" :value="item.id" />
  </ElSelect>
</template>
