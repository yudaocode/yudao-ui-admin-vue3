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
      <el-form-item label="报表类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择报表类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getStrDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="报表名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入报表名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="报表编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入报表编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="制作人" prop="author">
        <el-input
          v-model="queryParams.author"
          placeholder="请输入制作人"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['report:aj-report:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj-report:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="ID" align="center" prop="id" width="80" />
      <el-table-column label="报表名称" align="center" prop="name" min-width="140" />
      <el-table-column label="报表编码" align="center" prop="code" min-width="140" />
      <el-table-column label="报表类型" align="center" prop="type" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.REPORT_AJ_REPORT_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="制作人" align="center" prop="author" min-width="100" />
      <el-table-column label="描述" align="center" prop="description" min-width="160" />
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['report:aj-report:update']"
          >
            编辑
          </el-button>
          <el-dropdown
            v-if="hasMoreAction(scope.row)"
            @command="(command) => handleCommand(command, scope.row)"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  command="preview"
                  v-if="checkPermi([getReportPermission(scope.row.type, 'query')])"
                >
                  预览
                </el-dropdown-item>
                <el-dropdown-item
                  command="design"
                  v-if="checkPermi([getReportPermission(scope.row.type, 'design')])"
                >
                  设计
                </el-dropdown-item>
                <el-dropdown-item
                  command="share"
                  v-if="checkPermi([getReportPermission(scope.row.type, 'share')])"
                >
                  分享
                </el-dropdown-item>
                <el-dropdown-item command="copy" v-if="checkPermi(['report:aj-report:copy'])">
                  复制
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="checkPermi(['report:aj-report:delete'])">
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <ReportForm ref="formRef" @success="getList" />
  <!-- 复制弹窗 -->
  <ReportCopyForm ref="copyFormRef" @success="getList" />
  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>
<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import * as ReportApi from '@/api/report/ajreport/report'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import { getReportPagePath, getReportPermission } from '../utils/constants'
import ShareForm from '../share/ShareForm.vue'
import ReportForm from './ReportForm.vue'
import ReportCopyForm from './ReportCopyForm.vue'

defineOptions({ name: 'ReportAjReport' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<ReportApi.AjReportVO[]>([]) // 列表的数据
const queryParams = reactive<ReportApi.AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  name: undefined,
  code: undefined,
  author: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询报表列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ReportApi.getReportPage(queryParams)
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
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 「更多」里至少有一个有权限的操作时才显示 */
const hasMoreAction = (row: ReportApi.AjReportVO) => {
  return checkPermi([
    getReportPermission(row.type, 'query'),
    getReportPermission(row.type, 'design'),
    getReportPermission(row.type, 'share'),
    'report:aj-report:copy',
    'report:aj-report:delete'
  ])
}

/** 在新窗口打开预览、设计页（路由由宿主的静态路由提供） */
const openReportPage = (row: ReportApi.AjReportVO, page: 'viewer' | 'designer') => {
  const route = router.resolve({
    path: getReportPagePath(row.type, page),
    query: { reportCode: row.code }
  })
  window.open(route.href, '_blank')
}

/** 复制、分享操作 */
const copyFormRef = ref()
const shareFormRef = ref()

/** 更多操作 */
const handleCommand = (command: string, row: ReportApi.AjReportVO) => {
  switch (command) {
    case 'preview':
      openReportPage(row, 'viewer')
      break
    case 'design':
      openReportPage(row, 'designer')
      break
    case 'share':
      shareFormRef.value.open({
        reportCode: row.code,
        reportName: row.name,
        reportType: row.type
      })
      break
    case 'copy':
      copyFormRef.value.open(row)
      break
    case 'delete':
      handleDelete(row.id!)
      break
  }
}

/** 删除按钮操作 */
// TODO @AI：删除的时候，提示不要抽变量；其它类似也看看噢；DONE：提示文案直接写在 delConfirm 调用处（单个、批量删除各一处）；
// 其它同类只有 share/link/index.vue 的 INVALID_MESSAGE，已内联
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认：后端会连带删除报表内容和该报表的全部分享记录
    await message.delConfirm('删除报表会同时删除报表内容和该报表的全部分享记录，是否确认删除？')
    // 发起删除
    await ReportApi.deleteReport(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: ReportApi.AjReportVO[]) => {
  checkedIds.value = rows.map((row) => row.id!)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认：后端会连带删除报表内容和该报表的全部分享记录
    await message.delConfirm('删除报表会同时删除报表内容和该报表的全部分享记录，是否确认删除？')
    // 发起批量删除
    await ReportApi.deleteReportList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
