<!-- 工具台账列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesTmToolPageReqVO, MesTmToolRespVO } from '@/api/mes/tm/tool'

import { deleteTool, exportTool, getToolPage } from '@/api/mes/tm/tool'
import { DICT_TYPE, MesMaintenTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'

import ToolForm from './modules/form.vue'
import { TmToolTypeList } from './type/components'

defineOptions({ name: 'MesTmTool' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesTmToolRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesTmToolPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  toolTypeId: undefined,
  brand: undefined,
  specification: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ToolForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getToolPage(queryParams)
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
  queryParams.toolTypeId = undefined
  handleQuery()
}

/** 点击工具类型树节点，按类型搜索 */
function handleTypeNodeClick(row: any) {
  queryParams.toolTypeId = row?.id
  handleQuery()
}

/** 新增、编辑或查看工具台账 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除工具台账 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTool(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出工具台账 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportTool(queryParams)
    download.excel(data, '工具台账.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【工具】工具类型、工装夹具台账" url="https://doc.iocoder.cn/mes/tm/tool/" />

  <ElRow :gutter="20">
    <!-- 左侧分类树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <TmToolTypeList @node-click="handleTypeNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <ContentWrap>
        <!-- 搜索 -->
        <ElForm
          class="-mb-15px"
          :model="queryParams"
          ref="queryFormRef"
          :inline="true"
          label-width="100px"
        >
          <ElFormItem label="工具编码" prop="code">
            <ElInput
              v-model="queryParams.code"
              placeholder="请输入工具编码"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="工具名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入工具名称"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="品牌" prop="brand">
            <ElInput
              v-model="queryParams.brand"
              placeholder="请输入品牌"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="型号规格" prop="specification">
            <ElInput
              v-model="queryParams.specification"
              placeholder="请输入型号规格"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_TM_TOOL_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
            <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
            <ElButton
              type="primary"
              plain
              @click="handleForm('create')"
              v-hasPermi="['mes:tm-tool:create']"
            >
              <Icon icon="ep:plus" class="mr-5px" /> 新增
            </ElButton>
            <ElButton
              type="success"
              plain
              @click="handleExport"
              :loading="exportLoading"
              v-hasPermi="['mes:tm-tool:export']"
            >
              <Icon icon="ep:download" class="mr-5px" /> 导出
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
          <ElTableColumn label="工具编码" align="center" prop="code" width="120">
            <template #default="scope">
              <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
                {{ scope.row.code }}
              </ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn label="工具名称" align="center" prop="name" min-width="150" />
          <ElTableColumn label="品牌" align="center" prop="brand" width="100" />
          <ElTableColumn label="型号规格" align="center" prop="specification" width="120" />
          <ElTableColumn label="工具类型" align="center" prop="toolTypeName" width="120" />
          <ElTableColumn label="库存数量" align="center" prop="quantity" width="100" />
          <ElTableColumn label="可用数量" align="center" prop="availableQuantity" width="100" />
          <ElTableColumn label="保养维护类型" align="center" prop="maintenType" width="130">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.MES_TM_MAINTEN_TYPE" :value="scope.row.maintenType" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="下次保养" align="center" width="200">
            <template #default="scope">
              <span v-if="scope.row.maintenType === MesMaintenTypeEnum.REGULAR">
                {{ formatDateTime(scope.row.nextMaintenDate) }}
              </span>
              <span v-else-if="scope.row.maintenType === MesMaintenTypeEnum.USAGE">
                {{ scope.row.nextMaintenPeriod != null ? scope.row.nextMaintenPeriod + ' 次' : '' }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="状态" align="center" prop="status" width="100">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.MES_TM_TOOL_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="180px"
          />
          <ElTableColumn label="操作" align="center" width="130">
            <template #default="scope">
              <ElButton
                link
                type="primary"
                @click="handleForm('update', scope.row.id)"
                v-hasPermi="['mes:tm-tool:update']"
              >
                编辑
              </ElButton>
              <ElButton
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:tm-tool:delete']"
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
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <ToolForm ref="formRef" @success="handleRefresh" />
</template>
