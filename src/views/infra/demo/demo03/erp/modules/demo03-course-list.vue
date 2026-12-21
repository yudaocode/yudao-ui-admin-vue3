<script setup lang="ts">
import type { Demo03Course } from '@/api/infra/demo/demo03/erp'

import {
  deleteDemo03Course,
  deleteDemo03CourseList,
  getDemo03CoursePage
} from '@/api/infra/demo/demo03/erp'
import { dateTimeColumnFormatter } from '@/utils/date'
import { isEmpty } from '@/utils'

import Demo03CourseForm from './demo03-course-form.vue'

const props = defineProps<{
  studentId?: number // 学生编号，未选中学生时为空
}>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const total = ref(0)
const list = ref<Demo03Course[]>([])
const queryParams = reactive<PageParam>({
  pageNo: 1,
  pageSize: 10
})
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof Demo03CourseForm>>()

/** 刷新子表 */
async function handleRefresh() {
  if (!props.studentId) {
    return
  }
  loading.value = true
  try {
    const data = await getDemo03CoursePage({ ...queryParams, studentId: props.studentId })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增或编辑学生课程 */
function handleForm(id?: number) {
  if (!props.studentId) {
    message.error('请选择一个学生')
    return
  }
  formRef.value?.open(props.studentId, id)
}

/** 删除学生课程 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDemo03Course(id)
  message.success(t('common.delSuccess'))
  // 刷新子表
  await handleRefresh()
}

/** 记录勾选的学生课程编号 */
function handleRowCheckboxChange(rows: Demo03Course[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 批量删除学生课程 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDemo03CourseList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新子表
  await handleRefresh()
}

watch(
  () => props.studentId,
  (studentId) => {
    if (!studentId) {
      list.value = []
      total.value = 0
      return
    }
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>
<template>
  <!-- 列表 -->
  <ContentWrap>
    <ElButton
      type="primary"
      plain
      @click="handleForm()"
      v-hasPermi="['infra:demo03-student:create']"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 新增
    </ElButton>
    <ElButton
      type="danger"
      plain
      :disabled="isEmpty(checkedIds)"
      @click="handleDeleteBatch"
      v-hasPermi="['infra:demo03-student:delete']"
    >
      <Icon icon="ep:delete" class="mr-5px" /> 批量删除
    </ElButton>
    <ElTable
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleRowCheckboxChange"
    >
      <ElTableColumn type="selection" width="55" />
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
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:demo03-student:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:demo03-student:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <Demo03CourseForm ref="formRef" @success="handleRefresh" />
</template>
