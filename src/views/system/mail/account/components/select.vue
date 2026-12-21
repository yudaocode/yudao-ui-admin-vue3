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

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleMailAccountList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption v-for="item in list" :key="item.id" :label="item.mail" :value="item.id" />
  </ElSelect>
</template>
