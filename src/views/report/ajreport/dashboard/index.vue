<!-- 大屏列表页 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { deleteDashboard, getDashboardPage } from '@/api/report/ajreport/dashboard'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import { ReportCard } from '../components'
import { ShareForm } from '../share/components'
import DashboardForm from './modules/form.vue'
import DashboardCopyForm from './modules/copy-form.vue'

defineOptions({ name: 'ReportAjDashboard' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AjReportRespVO[]>([])
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 8,
  name: undefined,
  code: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDashboardPage({
      ...queryParams,
      type: AJ_REPORT_TYPE.DASHBOARD
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof DashboardForm>>()
/** 新增或编辑大屏 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const copyFormRef = ref<InstanceType<typeof DashboardCopyForm>>()

/** 在新窗口打开预览、设计页 */
function handleOpenPage(row: { code: string }, page: 'viewer' | 'designer') {
  const route = router.resolve({
    path: `/report/aj/dashboard/${page}`,
    query: { reportCode: row.code }
  })
  openWindow(route.href)
}

const hasMoreAction = computed(() =>
  checkPermi([
    AJ_PERMISSION.DASHBOARD.update,
    AJ_PERMISSION.DASHBOARD.create,
    AJ_PERMISSION.DASHBOARD.share,
    AJ_PERMISSION.DASHBOARD.delete
  ])
) // 「更多」里至少有一个有权限的操作时才显示

/** 更多操作 */
function handleCommand(command: string, row: AjReportRespVO) {
  switch (command) {
    case 'update':
      handleForm(row.id)
      break
    case 'copy':
      copyFormRef.value?.open(row)
      break
    case 'share':
      handleShare(row)
      break
    case 'delete':
      handleDelete(row)
      break
  }
}

const shareFormRef = ref<InstanceType<typeof ShareForm>>()
/** 分享大屏 */
function handleShare(row: AjReportRespVO) {
  shareFormRef.value?.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: AJ_REPORT_TYPE.DASHBOARD
  })
}

/** 删除大屏 */
async function handleDelete(row: AjReportRespVO) {
  try {
    // 后端连带删除大屏内容，并同时撤销该大屏的全部分享
    await message.delConfirm(
      `是否确认删除大屏「${row.name}」？删除会同时撤销该大屏的全部分享，分享链接将无法访问。`
    )
    // 发起删除
    await deleteDashboard(row.id!)
    message.success(t('common.delSuccess'))
    // 刷新列表：删除当前页最后一张卡片时，回到上一页
    if (list.value.length === 1 && queryParams.pageNo && queryParams.pageNo > 1) {
      queryParams.pageNo--
    }
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="报表编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="报表编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 查询</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['report:aj:dashboard:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div
      v-loading="loading"
      class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] min-h-120px gap-20px"
    >
      <ReportCard
        v-for="item in list"
        :key="item.id"
        :title="item.name"
        :code="item.code"
        icon="ep:picture"
        :cover-url="item.picUrl"
      >
        {{ formatDateTime(item.updateTime) }}
        <template #actions>
          <el-button
            link
            type="primary"
            @click="handleOpenPage(item, 'viewer')"
            v-hasPermi="['report:aj:dashboard:query']"
          >
            <Icon icon="ep:view" class="mr-3px" /> 预览
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleOpenPage(item, 'designer')"
            v-hasPermi="['report:aj:dashboard:design']"
          >
            <Icon icon="ep:edit" class="mr-3px" /> 设计
          </el-button>
          <el-dropdown
            v-if="hasMoreAction"
            trigger="click"
            @command="(command) => handleCommand(command, item)"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  command="update"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.update])"
                >
                  编辑
                </el-dropdown-item>
                <el-dropdown-item
                  command="copy"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.create])"
                >
                  复制
                </el-dropdown-item>
                <el-dropdown-item
                  command="share"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.share])"
                >
                  分享
                </el-dropdown-item>
                <el-dropdown-item
                  command="delete"
                  v-if="checkPermi([AJ_PERMISSION.DASHBOARD.delete])"
                >
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </ReportCard>
    </div>
    <el-empty v-if="!loading && list.length === 0" description="暂无报表" />
    <!-- 分页 -->
    <el-pagination
      v-show="total > 0"
      v-model:current-page="queryParams.pageNo"
      v-model:page-size="queryParams.pageSize"
      :background="true"
      :page-sizes="[8, 20, 50, 100]"
      :total="total"
      class="float-right mb-15px mt-15px"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleQuery"
      @current-change="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <DashboardForm ref="formRef" @success="handleRefresh" />
  <!-- 复制弹窗 -->
  <DashboardCopyForm ref="copyFormRef" @success="handleRefresh" />
  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>
