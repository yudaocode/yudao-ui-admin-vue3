<!-- 培训计划讨论区 @提及成员选择器：选项由父组件按管理端或学员端接口加载后传入 -->
<script lang="ts" setup>
import type { LmsPlanDiscussionMemberRespVO } from '@/api/lms/plan/discussion'

defineOptions({ name: 'LmsPlanDiscussionMemberSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options: LmsPlanDiscussionMemberRespVO[] // 可提及的成员
    placeholder?: string // 占位文字
  }>(),
  { placeholder: '@提及成员（可多选）' }
)
const modelValue = defineModel<number[]>() // 提及的用户编号

/** 获取成员昵称，多个以顿号分隔；不传参时使用当前选中值 */
function format(...args: [value?: number[]]) {
  const target = args.length > 0 ? args[0] : modelValue.value
  return (target ?? [])
    .map((userId) => props.options.find((item) => item.userId === userId)?.nickname ?? '')
    .filter(Boolean)
    .join('、')
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :placeholder="placeholder"
    clearable
    collapse-tags
    collapse-tags-tooltip
    filterable
    multiple
    v-bind="$attrs"
  >
    <ElOption
      v-for="item in options"
      :key="item.userId"
      :label="item.nickname"
      :value="item.userId"
    >
      <span>{{ item.nickname }}</span>
      <span
        v-if="item.roleLabel"
        class="float-right ml-12px text-12px text-[var(--el-text-color-secondary)]"
      >
        {{ item.roleLabel }}
      </span>
    </ElOption>
  </ElSelect>
</template>
