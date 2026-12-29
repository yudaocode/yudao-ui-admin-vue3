<!-- 题库选择器 -->
<script lang="ts" setup>
import { getSimpleBankList } from '@/api/exam/bank'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ExamBankSelect' })

/** 题库选项 */
interface BankOption {
  id: number // 题库编号
  name: string // 题库名称
  status?: number // 状态，参见 CommonStatusEnum 枚举；为空时不区分启停用
}

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可以清空
    disabled?: boolean // 是否禁用
    loadList?: () => Promise<BankOption[]> // 题库列表的加载方法；不传时加载全部题库
    placeholder?: string // 占位文字
  }>(),
  {
    clearable: true,
    disabled: false,
    loadList: undefined,
    placeholder: '请选择题库'
  }
)
const emit = defineEmits<{ change: [value: number | undefined] }>()

const modelValue = defineModel<number>() // 题库编号

const list = ref<BankOption[]>([])
const options = computed(() => buildStatusOptions(list.value))

/** 初始化；默认包含停用的题库，保证历史数据可以回显名称 */
onMounted(async () => {
  list.value = await (props.loadList ?? getSimpleBankList)()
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
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
