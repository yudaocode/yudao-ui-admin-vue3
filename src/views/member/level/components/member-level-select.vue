<script lang="ts" setup>
import type { MemberLevelSimpleRespVO } from '@/api/member/level'

import { getSimpleLevelList } from '@/api/member/level'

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

/** 初始化 */
onMounted(loadLevelOptions)
</script>

<template>
  <el-select v-model="levelId" placeholder="请选择用户等级" clearable class="!w-240px">
    <el-option v-for="level in levelOptions" :key="level.id" :label="level.name" :value="level.id">
      <span class="flex items-center gap-x-8px">
        <el-avatar :src="level.icon" size="small" />
        {{ level.name }}
      </span>
    </el-option>
  </el-select>
</template>
