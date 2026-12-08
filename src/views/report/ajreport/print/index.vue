<!-- 打印模板列表：独立功能，不进报表管理；新建、编辑、复制、删除都在本页，设计、预览在新窗口打开 -->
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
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
        <div>版本 {{ item.version }} · {{ formatDate(item.updateTime) }}</div>
        <template #actions>
          <el-button
            v-if="checkPermi([AJ_PERMISSION.PRINT.query, AJ_PERMISSION.PRINT.design])"
            link
            type="primary"
            @click="openPage(item, 'viewer')"
          >
            <Icon icon="ep:view" class="mr-3px" /> 预览打印
          </el-button>
          <el-button
            link
            type="primary"
            @click="openPage(item, 'designer')"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：新增、编辑、复制 -->
  <PrintForm ref="formRef" @success="getList" />
  <PrintCopyForm ref="copyFormRef" @success="getList" />
  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>

<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import { formatDate } from '@/utils/formatTime'
import { deletePrint, getPrintPage } from '@/api/report/ajreport/print'
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import PrintForm from './modules/form.vue'
import PrintCopyForm from './modules/copy-form.vue'
import { ReportCard } from '../components'
import { ShareForm } from '../share/components'
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '../utils/constants'

/**
 * 打印模板（HiPrint 引擎）列表。本页只调用列表接口，不加载任何打印组件资源；
 * 设计器、预览打印页是隐藏路由，进入后才按需加载运行时
 */
defineOptions({ name: 'ReportAjPrint' })

const message = useMessage()
const router = useRouter()

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总条数
const list = ref<AjReportRespVO[]>([]) // 列表的数据
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  code: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getPrintPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作 */
const formRef = ref() // 表单 Ref
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 复制 */
const copyFormRef = ref() // 复制表单 Ref
const openCopy = (row: AjReportRespVO) => {
  copyFormRef.value.open(row)
}

/** 删除操作 */
const handleDelete = async (row: AjReportRespVO) => {
  try {
    await message.delConfirm(`是否确认删除打印模板「${row.name}」？`)
    await deletePrint(row.id!)
    message.success('删除成功')
    await getList()
  } catch {}
}

/** 分享：打印模板的编码、类型传给分享弹窗（需 report:aj:print:share） */
const shareFormRef = ref() // 分享表单 Ref
const openShare = (row: AjReportRespVO) => {
  shareFormRef.value.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: AJ_REPORT_TYPE.PRINT
  })
}

/** 在新窗口打开设计器、预览打印页 */
const openPage = (row: AjReportRespVO, page: 'designer' | 'viewer') => {
  const route = router.resolve({ path: `/report/aj/print/${page}`, query: { id: row.id } })
  window.open(route.href, '_blank')
}

/** 「更多」里至少有一个有权限的操作时才显示 */
const hasMoreAction = computed(() =>
  checkPermi([
    AJ_PERMISSION.PRINT.update,
    AJ_PERMISSION.PRINT.create,
    AJ_PERMISSION.PRINT.share,
    AJ_PERMISSION.PRINT.delete
  ])
)

/** 更多操作 */
const handleCommand = (command: string, row: AjReportRespVO) => {
  switch (command) {
    case 'update':
      openForm('update', row.id)
      break
    case 'share':
      openShare(row)
      break
    case 'copy':
      openCopy(row)
      break
    case 'delete':
      handleDelete(row)
      break
  }
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>
