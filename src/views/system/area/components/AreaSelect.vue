<script lang="ts" setup>
import type { CascaderNode, CascaderOption } from 'element-plus'

import { getAreaTree } from '@/api/system/area'
import { defaultProps } from '@/utils/tree'

defineOptions({ name: 'AreaSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    checkStrictly?: boolean
    showAllLevels?: boolean
    selectableLevels?: number[]
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    filterable: true,
    checkStrictly: false,
    showAllLevels: true,
    placeholder: '请选择地区'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const areaTree = ref<Tree[]>([])
const loading = ref(false)

/** 级联选择器配置 */
const cascaderProps = computed(() => ({
  ...defaultProps,
  checkStrictly: props.checkStrictly,
  ...(props.selectableLevels
    ? {
        disabled: (_data: CascaderOption, node: CascaderNode) =>
          !props.selectableLevels?.includes(node.level)
      }
    : {}),
  emitPath: false
}))

/** 选中变化 */
function handleChange(value: unknown) {
  emit('update:modelValue', typeof value === 'number' ? value : undefined)
}

/** 加载地区树 */
async function loadAreaTree() {
  loading.value = true
  try {
    areaTree.value = await getAreaTree()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadAreaTree)
</script>

<template>
  <el-cascader
    v-loading="loading"
    :model-value="modelValue"
    :options="areaTree"
    :props="cascaderProps"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :placeholder="placeholder"
    :show-all-levels="showAllLevels"
    @update:model-value="handleChange"
  />
</template>
