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
            v-for="dict in typeOptions"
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
          v-hasPermi="['report:aj:document:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:document:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <!-- 全选当前页：有删除权限时才有勾选 -->
    <!-- TODO @AI：这种交互是必须的么？貌似项目里都没类似的，帮忙看看噢。其它的也检查下。（先讨论）
     不是必须：卡片列表里只有这里有勾选、全选当前页、批量删除；大屏、打印模板同样是卡片，只在「更多」里单个删除；
     数据源、数据集、分享是表格，用 el-table 的多选（项目通用）。倾向去掉卡片勾选和全选、批量删除，与大屏、打印模板一致
     System 风格核对：system/user、system/post 等都是 el-table 的 selection-change + 工具栏「批量删除」，没有卡片勾选；
     项目里只有本页给 ReportCard 开了 checkable。去掉属于删减产品能力（/report/aj/document/delete-list 也会没有前端入口），
     本轮不改，保留为讨论项：确认去掉后连同 ReportCard 的 checkable 一起删 -->
    <div v-if="canDelete && list.length > 0" class="mb-12px">
      <el-checkbox
        :model-value="allChecked"
        :indeterminate="checkedIds.length > 0 && !allChecked"
        @change="(value) => handleCheckAll(!!value)"
      >
        全选当前页
      </el-checkbox>
      <span
        v-if="checkedIds.length > 0"
        class="ml-8px text-12px text-[var(--el-text-color-secondary)]"
      >
        已选 {{ checkedIds.length }} 项
      </span>
    </div>
    <div
      v-loading="loading"
      class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] min-h-120px gap-20px"
    >
      <ReportCard
        v-for="item in list"
        :key="item.id"
        :title="item.name"
        :code="item.code"
        :icon="TYPE_ICONS[item.type] || 'ep:document'"
        :checkable="canDelete"
        :checked="checkedIds.includes(item.id!)"
        @update:checked="(value) => handleCheck(item.id!, value)"
      >
        <template #tags>
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status!" />
        </template>
        <div v-if="item.author" class="truncate" :title="item.author">
          制作人：{{ item.author }}
        </div>
        <div v-if="item.description" class="truncate" :title="item.description">
          {{ item.description }}
        </div>
        <template #actions>
          <el-button
            v-if="checkPermi([getReportPermission(item.type, 'query')])"
            link
            type="primary"
            @click="openReportPage(item, 'viewer')"
          >
            <Icon icon="ep:view" class="mr-3px" /> 预览
          </el-button>
          <el-button
            v-if="checkPermi([getReportPermission(item.type, 'design')])"
            link
            type="primary"
            @click="openReportPage(item, 'designer')"
          >
            <Icon icon="ep:edit" class="mr-3px" /> 设计
          </el-button>
          <el-dropdown
            v-if="hasMoreAction(item)"
            trigger="click"
            @command="(command) => handleCommand(command, item)"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  command="update"
                  v-if="checkPermi([AJ_PERMISSION.DOCUMENT.update])"
                >
                  编辑
                </el-dropdown-item>
                <el-dropdown-item command="copy" v-if="checkPermi([AJ_PERMISSION.DOCUMENT.create])">
                  复制
                </el-dropdown-item>
                <el-dropdown-item
                  command="share"
                  v-if="checkPermi([getReportPermission(item.type, 'share')])"
                >
                  分享
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="canDelete">删除</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </ReportCard>
    </div>
    <el-empty v-if="!loading && list.length === 0" description="暂无报表" />
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <DocumentForm ref="formRef" @success="getList" />
  <!-- 复制弹窗 -->
  <DocumentCopyForm ref="copyFormRef" @success="getList" />
  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>
<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import { deleteDocument, deleteDocumentList, getDocumentPage } from '@/api/report/ajreport/document'
import type { AjReportPageReqVO, AjReportRespVO } from '@/api/report/ajreport/report'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import {
  AJ_DOCUMENT_TYPES,
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  getReportPagePath,
  getReportPermission
} from '../utils/constants'
import { ReportCard } from '../components'
import { ShareForm } from '../share/components'
import DocumentForm from './modules/form.vue'
import DocumentCopyForm from './modules/copy-form.vue'

/** 数据报表（Excel、Word、PDF）列表：基本信息、可见范围的增删改，设计、预览在新窗口打开 */
defineOptions({ name: 'ReportAjDocument' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总条数
const list = ref<AjReportRespVO[]>([]) // 列表的数据
const queryParams = reactive<AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  name: undefined,
  code: undefined,
  author: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 各类型在卡片上的图标 */
const TYPE_ICONS: Record<string, string> = {
  [AJ_REPORT_TYPE.EXCEL]: 'fa-solid:file-excel',
  [AJ_REPORT_TYPE.WORD]: 'fa-solid:file-word',
  [AJ_REPORT_TYPE.PDF]: 'fa-solid:file-pdf'
}
/** 类型筛选：只列 Excel、Word、PDF（字典里还有大屏） */
const typeOptions = computed(() =>
  getStrDictOptions(DICT_TYPE.REPORT_AJ_REPORT_TYPE).filter((dict) =>
    AJ_DOCUMENT_TYPES.includes(dict.value)
  )
)

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getDocumentPage(queryParams)
    list.value = data.list
    total.value = data.total
    // 只保留还在当前页的勾选：翻页、筛选、删除之后，看不见的报表不会留在批量删除里
    checkedIds.value = checkedIds.value.filter((id) => data.list.some((row) => row.id === id))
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

/** 「更多」里至少有一个有权限的操作时才显示 */
const hasMoreAction = (row: AjReportRespVO) => {
  return checkPermi([
    AJ_PERMISSION.DOCUMENT.update,
    AJ_PERMISSION.DOCUMENT.create,
    getReportPermission(row.type, 'share'),
    AJ_PERMISSION.DOCUMENT.delete
  ])
}

/** 在新窗口打开预览、设计页（路由由宿主的静态路由提供） */
const openReportPage = (row: { code: string; type: string }, page: 'viewer' | 'designer') => {
  const route = router.resolve({
    path: getReportPagePath(row.type, page),
    query: { reportCode: row.code }
  })
  window.open(route.href, '_blank')
}

/** 复制、分享操作 */
const copyFormRef = ref() // 复制表单 Ref
const shareFormRef = ref() // 分享表单 Ref

/** 更多操作 */
const handleCommand = (command: string, row: AjReportRespVO) => {
  switch (command) {
    case 'update':
      openForm('update', row.id)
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
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认：后端会连带删除报表内容，并同时撤销该报表的全部分享
    await message.delConfirm(
      '删除报表会同时删除报表内容，并同时撤销该报表的全部分享，是否确认删除？'
    )
    // 发起删除
    await deleteDocument(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 批量删除按钮操作 */
const canDelete = computed(() => checkPermi([AJ_PERMISSION.DOCUMENT.delete]))
const checkedIds = ref<number[]>([]) // 勾选的报表编号，只含当前页的
const allChecked = computed(
  () => list.value.length > 0 && list.value.every((row) => checkedIds.value.includes(row.id!))
)
const handleCheck = (id: number, checked: boolean) => {
  checkedIds.value = checked
    ? checkedIds.value.concat(id)
    : checkedIds.value.filter((item) => item !== id)
}
const handleCheckAll = (checked: boolean) => {
  checkedIds.value = checked ? list.value.map((row) => row.id!) : []
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认：后端会连带删除报表内容，并同时撤销该报表的全部分享
    await message.delConfirm(
      '删除报表会同时删除报表内容，并同时撤销该报表的全部分享，是否确认删除？'
    )
    // 发起批量删除
    await deleteDocumentList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  getList()
})
</script>
