<!-- 归档项目列表页 -->
<script lang="ts" setup>
import type { PmsProjectPageReqVO, PmsProjectRespVO } from '@/api/pms/pm/project'

import { getProjectPage, restoreProject } from '@/api/pms/pm/project'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { PmsProjectSceneType, PmsProjectSortType, PmsProjectStatus } from '@/utils/constants'

defineOptions({ name: 'PmsProjectArchive' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const projectList = ref<PmsProjectRespVO[]>([])
const queryParams = reactive<PmsProjectPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  sceneType: PmsProjectSceneType.ALL,
  status: PmsProjectStatus.ARCHIVED,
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

/** 恢复归档项目 */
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【PMS】项目中心、工作台与项目管理"
    url="https://doc.iocoder.cn/pms/pm/project/"
  />

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="projectList" :show-overflow-tooltip="true">
      <el-table-column label="项目名称" min-width="320" prop="name" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        label="归档时间"
        prop="archiveTime"
        width="220"
      />
      <el-table-column fixed="right" label="操作" width="120">
        <template #default="scope">
          <el-button
            v-if="scope.row.adminStatus && checkPermi(['pms:pm:project:update'])"
            link
            type="primary"
            @click="handleRestore(scope.row)"
          >
            恢复项目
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
