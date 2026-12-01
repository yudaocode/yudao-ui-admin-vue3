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
          v-hasPermi="['report:aj:print:design']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" width="90" />
      <el-table-column label="模板编码" align="left" prop="code" min-width="160" />
      <el-table-column label="模板名称" align="left" prop="name" min-width="180" />
      <el-table-column label="备注" align="left" prop="remark" min-width="160" />
      <el-table-column label="版本" align="center" prop="version" width="70" />
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateFormatter"
        width="180"
      />
      <el-table-column label="操作" align="center" fixed="right" width="150">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['report:aj:print:design']"
          >
            编辑
          </el-button>
          <el-dropdown
            v-if="checkPermi(['report:aj:print:query', 'report:aj:print:design'])"
            @command="(command) => handleCommand(command, scope.row)"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="preview">预览打印</el-dropdown-item>
                <el-dropdown-item command="design" v-if="checkPermi(['report:aj:print:design'])">
                  设计
                </el-dropdown-item>
                <el-dropdown-item command="copy" v-if="checkPermi(['report:aj:print:design'])">
                  复制
                </el-dropdown-item>
                <el-dropdown-item command="delete" v-if="checkPermi(['report:aj:print:design'])">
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

  <!-- 表单弹窗：新增、编辑、复制 -->
  <PrintForm ref="formRef" @success="getList" />
  <PrintCopyForm ref="copyFormRef" @success="getList" />
</template>

<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import { dateFormatter } from '@/utils/formatTime'
import * as PrintApi from '@/api/report/ajreport/print'
import PrintForm from './PrintForm.vue'
import PrintCopyForm from './PrintCopyForm.vue'

/**
 * 打印模板（HiPrint 引擎）列表。本页只调用列表接口，不加载任何打印组件资源；
 * 设计器、预览打印页是隐藏路由，进入后才按需加载运行时
 */
defineOptions({ name: 'ReportAjPrint' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<PrintApi.AjPrintVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  code: undefined
})
const queryFormRef = ref()

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await PrintApi.getPrintPage(queryParams)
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

/** 新增、编辑 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 复制 */
const copyFormRef = ref()
const openCopy = (row: PrintApi.AjPrintVO) => {
  copyFormRef.value.open(row)
}

/** 删除（逻辑删除，删除后编码可复用） */
const handleDelete = async (row: PrintApi.AjPrintVO) => {
  try {
    await message.delConfirm(`是否确认删除打印模板「${row.name}」？`)
    await PrintApi.deletePrint(row.id!)
    message.success('删除成功')
    await getList()
  } catch {}
}

/** 在新窗口打开设计器、预览打印页 */
const openPage = (row: PrintApi.AjPrintVO, page: 'designer' | 'preview') => {
  const route = router.resolve({ path: `/report/aj/print/${page}`, query: { id: row.id } })
  window.open(route.href, '_blank')
}

/** 更多操作：预览打印需 query 或 design 权限（同「更多」的显示条件，菜单不会为空），其余仅 design */
const handleCommand = (command: string, row: PrintApi.AjPrintVO) => {
  switch (command) {
    case 'preview':
      openPage(row, 'preview')
      break
    case 'design':
      openPage(row, 'designer')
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
