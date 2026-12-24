<script lang="ts" setup>
import type { MemberLevelSimpleRespVO } from '@/api/member/level'

import { getSimpleLevelList } from '@/api/member/level'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'MemberLevelSelect' })

const props = defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const levelId = computed({
  get() {
    return props.modelValue
  },
  set(value: number | undefined) {
    emit('update:modelValue', value)
  }
})

const levelOptions = ref<MemberLevelSimpleRespVO[]>([])

/** 加载会员等级选项 */
async function loadLevelOptions() {
  levelOptions.value = await getSimpleLevelList()
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return levelOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(loadLevelOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="levelId" placeholder="请选择用户等级" clearable class="!w-240px">
    <ElOption
      v-for="level in buildStatusOptions(levelOptions)"
      :key="level.id"
      :disabled="level.disabled"
      :label="level.name"
      :value="level.id"
    >
      <span class="flex items-center gap-x-8px">
        <ElAvatar :src="level.icon" size="small" />
        {{ level.name }}
      </span>
    </ElOption>
  </ElSelect>
</template>
