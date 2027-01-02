<!-- 模板标签筛选：展示开启的模板使用的标签，没有标签时不展示 -->
<script lang="ts" setup>
import { getSurveyTemplateTagList } from '@/api/survey/template'

defineOptions({ name: 'SurveyTemplateTagFilter' })

const props = defineProps<{
  type: number // 模板类型，参见 SurveyTemplateTypeEnum 枚举
}>()
const emit = defineEmits<{ change: [] }>()
const modelValue = defineModel<string>() // 选中的标签，为空时不限

const tags = ref<string[]>([])

const visibleTags = computed(() =>
  modelValue.value && !tags.value.includes(modelValue.value)
    ? [modelValue.value, ...tags.value]
    : tags.value
) // 选中的标签不再使用时仍然展示，便于取消

/** 查询标签列表 */
async function getList() {
  const { type } = props
  try {
    const data = await getSurveyTemplateTagList(type)
    // 切换类型后，忽略之前类型的结果
    if (type === props.type) {
      tags.value = data
    }
  } catch {
    // 标签只用于辅助筛选，加载失败时不影响查询模板
    if (type === props.type) {
      tags.value = []
    }
  }
}

/** 选择标签；再次点击已选中的标签时取消 */
function handleSelect(tag?: string) {
  const value = tag === modelValue.value ? undefined : tag
  if (value === modelValue.value) {
    return
  }
  modelValue.value = value
  emit('change')
}

/** 切换模板类型时重新加载标签 */
watch(
  () => props.type,
  () => {
    tags.value = []
    return getList()
  },
  { immediate: true }
)

/** 供父组件在模板变更后刷新 */
defineExpose({ reload: getList })
</script>

<template>
  <div
    v-if="visibleTags.length"
    class="max-h-92px flex flex-wrap items-center gap-6px overflow-y-auto"
    role="group"
    aria-label="按标签筛选"
  >
    <ElButton
      size="small"
      :type="modelValue ? undefined : 'primary'"
      :plain="!modelValue"
      :aria-pressed="!modelValue"
      @click="handleSelect()"
    >
      全部标签
    </ElButton>
    <ElButton
      v-for="tag in visibleTags"
      :key="tag"
      size="small"
      :type="modelValue === tag ? 'primary' : undefined"
      :plain="modelValue === tag"
      :aria-pressed="modelValue === tag"
      class="!ml-0"
      @click="handleSelect(tag)"
    >
      {{ tag }}
    </ElButton>
  </div>
</template>
