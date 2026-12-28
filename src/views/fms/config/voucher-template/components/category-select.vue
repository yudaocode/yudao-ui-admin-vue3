<script lang="ts" setup>
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'

import FmsVoucherTemplateCategoryManage from './category-manage.vue'

defineOptions({ name: 'FmsVoucherTemplateCategorySelect' })

const props = withDefaults(
  defineProps<{
    accountSetId?: number
    categories: FmsVoucherTemplateCategoryRespVO[]
    modelValue?: number
    disabled?: boolean
    placeholder?: string
  }>(),
  {
    accountSetId: undefined,
    modelValue: undefined,
    disabled: false,
    placeholder: '请选择模板分类'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [categories: FmsVoucherTemplateCategoryRespVO[]]
}>()

const categoryManageRef = ref<InstanceType<typeof FmsVoucherTemplateCategoryManage>>()

/** 格式化模板分类 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return props.categories.find((item) => item.id === id)?.name ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <div class="flex w-full gap-8px [&_.el-select]:flex-1">
    <ElSelect
      :model-value="modelValue"
      :disabled="disabled"
      :placeholder="placeholder"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <ElOption v-for="item in categories" :key="item.id" :label="item.name" :value="item.id!" />
    </ElSelect>
    <ElButton :disabled="disabled" @click="categoryManageRef?.open()">管理分类</ElButton>
  </div>
  <FmsVoucherTemplateCategoryManage
    ref="categoryManageRef"
    :account-set-id="accountSetId"
    @change="emit('change', $event)"
    @select="emit('update:modelValue', $event)"
  />
</template>
