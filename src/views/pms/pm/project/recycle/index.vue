<!-- 项目回收站列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PmsProjectPageReqVO, PmsProjectRespVO } from '@/api/pms/pm/project'

import { deleteProject, getProjectPage, restoreProject } from '@/api/pms/pm/project'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { PmsProjectSceneType, PmsProjectSortType, PmsProjectStatus } from '@/utils/constants'

defineOptions({ name: 'PmsProjectRecycle' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const projectList = ref<PmsProjectRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<PmsProjectPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  sceneType: PmsProjectSceneType.ALL,
  status: PmsProjectStatus.RECYCLED,
  sortType: PmsProjectSortType.ACCESS_TIME
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProjectPage(queryParams)
    projectList.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 恢复回收站项目 */
async function handleRestore(project: PmsProjectRespVO) {
  try {
    await message.confirm(`确认恢复项目“${project.name}”吗？`)
    // 发起恢复
    await restoreProject(project.id)
    message.success('项目已恢复')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 彻底删除回收站项目 */
async function handleDelete(project: PmsProjectRespVO) {
  try {
    await message.confirm(`彻底删除后不可恢复，确认删除项目“${project.name}”吗？`)
    // 发起彻底删除
    await deleteProject(project.id)
    message.success('项目已彻底删除')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【PMS】项目中心、工作台与项目管理"
    url="https://doc.iocoder.cn/pms/pm/project/"
  />

  <ContentWrap>
    <!-- 搜索 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="项目名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入项目名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="projectList" :show-overflow-tooltip="true">
      <el-table-column label="项目名称" min-width="320" prop="name" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        label="删除时间"
        prop="recycleTime"
        width="220"
      />
      <el-table-column fixed="right" label="操作" width="180">
        <template #default="scope">
          <el-button
            v-if="scope.row.adminStatus && checkPermi(['pms:pm:project:update'])"
            link
            type="primary"
            @click="handleRestore(scope.row)"
          >
            恢复项目
          </el-button>
          <el-button
            v-if="scope.row.ownerStatus && checkPermi(['pms:pm:project:delete'])"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            彻底删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
