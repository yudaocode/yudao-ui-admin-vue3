<script setup lang="ts">
import type { OaMailAccountRespVO } from '@/api/oa/mail/account'

defineOptions({ name: 'OaMailAccountSelect' })

const props = defineProps<{
  accounts: OaMailAccountRespVO[]
  disabled?: boolean
}>()

const selectValue = defineModel<number>() // 当前邮箱账号编号
const emit = defineEmits<{ change: [] }>() // 账号切换事件

/** 格式化邮箱账号 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : selectValue.value
  return props.accounts.find((item) => item.id === id)?.mail ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 邮箱账号选择 -->
  <ElSelect
    v-model="selectValue"
    placeholder="请选择邮箱账号"
    :disabled="disabled"
    filterable
    @change="emit('change')"
  >
    <ElOption
      v-for="account in accounts"
      :key="account.id"
      :value="account.id!"
      :label="account.mail"
    />
  </ElSelect>
</template>
