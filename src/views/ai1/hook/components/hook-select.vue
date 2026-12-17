<!-- AI Hook 选择器：多选，只列出已开启的 Hook；选择顺序就是执行顺序 -->
<script lang="ts" setup>
import type { AiHookRespVO } from '@/api/ai1/hook'

import { DICT_TYPE } from '@/utils/constants'
import { getSimpleHookList } from '@/api/ai1/hook'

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

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleHookList()
  loaded.value = true
})
</script>

<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    multiple
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <span class="float-left">{{ item.name }}</span>
      <DictTag class="float-right mt-5px" :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
    </el-option>
    <!-- 已选用、但已停用或已删除的 Hook：保留选择，运行时跳过 -->
    <el-option
      v-for="id in unavailableIds"
      :key="id"
      :label="`Hook #${id}（已停用或已删除）`"
      :value="id"
    />
  </el-select>
</template>
