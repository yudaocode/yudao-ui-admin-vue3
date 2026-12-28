<script setup lang="ts">
import type { Demo03Course } from '@/api/infra/demo/demo03/inner'

import { getDemo03CourseListByStudentId } from '@/api/infra/demo/demo03/inner'
import { dateTimeColumnFormatter } from '@/utils/date'

const props = defineProps<{
  studentId: number // 学生编号
}>()

const loading = ref(false)
const list = ref<Demo03Course[]>([])

/** 刷新子表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getDemo03CourseListByStudentId(props.studentId)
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
    <ElTable
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="名字" align="center" prop="name" />
      <ElTableColumn label="分数" align="center" prop="score" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
    </ElTable>
  </ContentWrap>
</template>
