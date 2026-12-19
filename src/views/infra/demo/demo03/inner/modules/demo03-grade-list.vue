<script setup lang="ts">
import type { Demo03Grade } from '@/api/infra/demo/demo03/inner'

import { getDemo03GradeByStudentId } from '@/api/infra/demo/demo03/inner'
import { dateTimeColumnFormatter } from '@/utils/date'

const props = defineProps<{
  studentId: number // 学生编号
}>()

const loading = ref(false)
const list = ref<Demo03Grade[]>([])

/** 刷新子表，学生班级未维护时为空 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDemo03GradeByStudentId(props.studentId)
    list.value = data ? [data] : []
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>
<template>
  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="名字" align="center" prop="name" />
      <el-table-column label="班主任" align="center" prop="teacher" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
    </el-table>
  </ContentWrap>
</template>
