<!-- 打印模板列表页：独立功能，不进报表管理；新建、编辑、复制、删除都在本页，设计、预览在新窗口打开 -->
<script lang="ts" setup>
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { checkPermi } from '@/utils/permission'
import { openWindow } from '@/utils/window'
import { formatDateTime } from '@/utils/date'
import { deletePrint, getPrintPage } from '@/api/report/ajreport/print'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@/utils/constants'

import PrintForm from './modules/form.vue'
import PrintCopyForm from './modules/copy-form.vue'
import { ReportCard } from '../components'
import { ShareForm } from '../share/components'

/**
 * 打印模板（HiPrint 引擎）列表。本页只调用列表接口，不加载任何打印组件资源；
 * 设计器、预览打印页是隐藏路由，进入后才按需加载运行时
 */
defineOptions({ name: 'ReportAjPrint' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<AjReportRespVO[]>([])
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  code: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPrintPage(queryParams)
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

const formRef = ref<InstanceType<typeof PrintForm>>()
/** 新增或编辑打印模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const copyFormRef = ref<InstanceType<typeof PrintCopyForm>>()
/** 复制打印模板 */
function handleCopy(row: AjReportRespVO) {
  copyFormRef.value?.open(row)
}

/** 删除打印模板 */
async function handleDelete(row: AjReportRespVO) {
  try {
    await message.delConfirm(`是否确认删除打印模板「${row.name}」？`)
    await deletePrint(row.id!)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

const shareFormRef = ref<InstanceType<typeof ShareForm>>()
/** 分享打印模板：编码、类型传给分享弹窗（需 report:aj:print:share） */
function handleShare(row: AjReportRespVO) {
  shareFormRef.value?.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: AJ_REPORT_TYPE.PRINT
  })
}

/** 在新窗口打开设计器、预览打印页 */
function handleOpenPage(row: AjReportRespVO, page: 'designer' | 'viewer') {
  const route = router.resolve({ path: `/report/aj/print/${page}`, query: { id: row.id } })
  openWindow(route.href)
}

const hasMoreAction = computed(() =>
  checkPermi([
    AJ_PERMISSION.PRINT.update,
    AJ_PERMISSION.PRINT.create,
    AJ_PERMISSION.PRINT.share,
    AJ_PERMISSION.PRINT.delete
  ])
) // 「更多」里至少有一个有权限的操作时才显示

/** 更多操作 */
function handleCommand(command: string, row: AjReportRespVO) {
  switch (command) {
    case 'update':
      handleForm(row.id)
      break
    case 'share':
      handleShare(row)
      break
    case 'copy':
      handleCopy(row)
      break
    case 'delete':
      handleDelete(row)
      break
  }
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
          placeholder="模板名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="模板编码"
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
          v-hasPermi="['report:aj:print:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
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
        icon="ep:printer"
      >
        <div v-if="item.description" class="truncate" :title="item.description">
          {{ item.description }}
        </div>
        <div>版本 {{ item.version }} · {{ formatDateTime(item.updateTime) }}</div>
        <template #actions>
          <el-button
            v-if="checkPermi([AJ_PERMISSION.PRINT.query, AJ_PERMISSION.PRINT.design])"
            link
            type="primary"
            @click="handleOpenPage(item, 'viewer')"
          >
            <Icon icon="ep:view" class="mr-3px" /> 预览打印
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleOpenPage(item, 'designer')"
            v-hasPermi="['report:aj:print:design']"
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
                <el-dropdown-item command="update" v-if="checkPermi([AJ_PERMISSION.PRINT.update])">
                  编辑
                </el-dropdown-item>
                <el-dropdown-item command="copy" v-if="checkPermi([AJ_PERMISSION.PRINT.create])">
                  复制
                </el-dropdown-item>
                <el-dropdown-item command="share" v-if="checkPermi([AJ_PERMISSION.PRINT.share])">
                  分享
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="checkPermi([AJ_PERMISSION.PRINT.delete])">
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </ReportCard>
    </div>
    <el-empty v-if="!loading && list.length === 0" description="暂无打印模板" />
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：新增、编辑、复制 -->
  <PrintForm ref="formRef" @success="handleRefresh" />
  <PrintCopyForm ref="copyFormRef" @success="handleRefresh" />
  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>
