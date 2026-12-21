<!-- AI Hook 选择器：多选，只列出已开启的 Hook；选择顺序就是执行顺序 -->
<script lang="ts" setup>
import type { AiHookRespVO } from '@/api/ai/hook'

import { DICT_TYPE } from '@/utils/constants'
import { getSimpleHookList } from '@/api/ai/hook'

defineOptions({ name: 'AiHookSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number[]
    placeholder?: string
  }>(),
  {
    placeholder: '请选择 Hook'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const loaded = ref(false) // 是否已加载列表：加载前不判断已选的 Hook 是否可用
const list = ref<Pick<AiHookRespVO, 'id' | 'name' | 'type'>[]>([])
const selectValue = computed({
  get: () => props.modelValue ?? [],
  set: (value) => emit('update:modelValue', value)
})
const unavailableIds = computed(() =>
  loaded.value ? selectValue.value.filter((id) => !list.value.some((item) => item.id === id)) : []
) // 已选用、但已停用或已删除的 Hook

/** 格式化选中值 */
function format(value?: number[]) {
  const ids = (arguments.length > 0 ? value : props.modelValue) ?? []
  return ids
    .map((id) => {
      const name = list.value.find((item) => item.id === id)?.name
      return name ?? (loaded.value ? `Hook #${id}（已停用或已删除）` : '')
    })
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleHookList()
  loaded.value = true
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    multiple
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <span class="float-left">{{ item.name }}</span>
      <DictTag class="float-right mt-5px" :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
    </ElOption>
    <!-- 已选用、但已停用或已删除的 Hook：保留选择，运行时跳过 -->
    <ElOption
      v-for="id in unavailableIds"
      :key="id"
      :label="`Hook #${id}（已停用或已删除）`"
      :value="id"
    />
  </ElSelect>
</template>
