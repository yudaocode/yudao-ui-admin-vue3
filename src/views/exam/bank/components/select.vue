<!-- 题库选择器 -->
<!-- TODO DONE @AI：看看代码规范，是不是需要 bank-？还是直接 select 就行了噢；按 admin-vue3.md V3-FORM-009 重命名为 select.vue，目录导出名 ExamBankSelect 不变 -->
<script lang="ts" setup>
import type { ExamBankRespVO } from '@/api/exam/bank'

import { getSimpleBankList } from '@/api/exam/bank'
import { CommonStatusEnum } from '@/utils/constants'

defineOptions({ name: 'ExamBankSelect' })

withDefaults(
  defineProps<{
    clearable?: boolean // 是否可以清空
    disabled?: boolean // 是否禁用
    placeholder?: string // 占位文字
  }>(),
  {
    clearable: true,
    disabled: false,
    placeholder: '请选择题库'
  }
)
const emit = defineEmits<{ change: [value: number | undefined] }>()

const modelValue = defineModel<number>() // 题库编号

const list = ref<ExamBankRespVO[]>([])
// 启用在前，停用置底；组内保持原顺序
const options = computed(() => [
  ...list.value.filter((item) => item.status !== CommonStatusEnum.DISABLE),
  ...list.value.filter((item) => item.status === CommonStatusEnum.DISABLE)
])

/** 初始化；包含停用的题库，保证历史数据可以回显名称 */
onMounted(async () => {
  list.value = await getSimpleBankList()
})
</script>

<template>
  <ElSelect
    v-model="modelValue"
    filterable
    :clearable="clearable"
    :disabled="disabled"
    :placeholder="placeholder"
    @change="emit('change', $event)"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.status === CommonStatusEnum.DISABLE"
    />
  </ElSelect>
</template>
