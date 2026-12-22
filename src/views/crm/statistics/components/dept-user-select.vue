<!-- 统计搜索栏的归属部门与员工联动筛选 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleUserList } from '@/api/system/user'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'DeptUserSelect' })

const deptId = defineModel<number>('deptId')
const userId = defineModel<number>('userId')
const emit = defineEmits<{
  change: [] // 部门或员工变化，部门变化时已清空员工
}>()

const userList = ref<UserSimpleRespVO[]>([])
const userListByDeptId = computed(() =>
  deptId.value ? userList.value.filter((user) => user.deptId === deptId.value) : []
)

/** 部门变化：先清空员工再通知 */
function handleDeptChange() {
  userId.value = undefined
  emit('change')
}

/** 初始化 */
onMounted(async () => {
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <ElFormItem label="归属部门" prop="deptId">
    <DeptSelect
      v-model="deptId"
      :clearable="false"
      placeholder="请选择归属部门"
      class="!w-240px"
      @update:model-value="handleDeptChange"
    />
  </ElFormItem>
  <ElFormItem label="员工" prop="userId">
    <ElSelect
      v-model="userId"
      class="!w-240px"
      clearable
      placeholder="请选择员工"
      @change="emit('change')"
    >
      <ElOption
        v-for="user in userListByDeptId"
        :key="user.id"
        :label="user.nickname"
        :value="user.id"
      />
    </ElSelect>
  </ElFormItem>
</template>
