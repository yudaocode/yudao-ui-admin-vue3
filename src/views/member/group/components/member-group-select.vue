<script lang="ts" setup>
import type { MemberGroupSimpleRespVO } from '@/api/member/group'

import { getSimpleGroupList } from '@/api/member/group'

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

/** 初始化 */
onMounted(loadGroupOptions)
</script>

<template>
  <el-select v-model="groupId" placeholder="请选择用户分组" clearable class="!w-240px">
    <el-option
      v-for="group in groupOptions"
      :key="group.id"
      :label="group.name"
      :value="group.id"
    />
  </el-select>
</template>
