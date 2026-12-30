<script lang="ts" setup>
import type { MemberGroupSimpleRespVO } from '@/api/member/group'

import { getSimpleGroupList } from '@/api/member/group'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'MemberGroupSelect' })

const props = defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const groupId = computed({
  get() {
    return props.modelValue
  },
  set(value: number | undefined) {
    emit('update:modelValue', value)
  }
})

const groupOptions = ref<MemberGroupSimpleRespVO[]>([])

/** 加载用户分组选项 */
async function loadGroupOptions() {
  groupOptions.value = await getSimpleGroupList()
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return groupOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(loadGroupOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="groupId" placeholder="请选择用户分组" clearable class="!w-240px">
    <ElOption
      v-for="group in buildStatusOptions(groupOptions)"
      :key="group.id"
      :disabled="group.disabled"
      :label="group.name"
      :value="group.id"
    />
  </ElSelect>
</template>
