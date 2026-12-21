<!-- 回款计划列表页 -->
<script lang="ts" setup>
import type { FormInstance, TabsPaneContext } from 'element-plus'

import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { CrmReceivablePlanPageReqVO, CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { getSimpleCustomerList } from '@/api/crm/customer'
import {
  deleteReceivablePlan,
  exportReceivablePlan,
  getReceivablePlanPage
} from '@/api/crm/receivable/plan'
import { formatYuan, yuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import download from '@/utils/download'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'
import { ReceivableForm } from '@/views/crm/receivable/components'

import { ReceivablePlanForm } from './components'

defineOptions({ name: 'CrmReceivablePlan' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmReceivablePlanRespVO[]>([])
const queryParams = reactive<CrmReceivablePlanPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sceneType: 1, // 默认和 activeName 相等
  customerId: undefined,
  contractNo: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const activeName = ref('1') // 场景 tab
const customerList = ref<CrmCustomerRespVO[]>([])
const formRef = ref<InstanceType<typeof ReceivablePlanForm>>()
const receivableFormRef = ref<InstanceType<typeof ReceivableForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReceivablePlanPage(queryParams)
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

/** 切换场景 tab */
function handleTabClick(tab: TabsPaneContext) {
  if (tab.paneName === undefined) {
    return
  }
  queryParams.sceneType = Number(tab.paneName)
  handleQuery()
}

/** 新增或编辑回款计划 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 按回款计划创建回款 */
function handleReceivableForm(row: CrmReceivablePlanRespVO) {
  receivableFormRef.value?.open(undefined, row)
}

/** 查看回款计划详情 */
function handleDetail(id: number) {
  push({ name: 'CrmReceivablePlanDetail', params: { id } })
}

/** 查看客户详情 */
function handleCustomerDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 删除回款计划 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteReceivablePlan(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出回款计划 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportReceivablePlan(queryParams)
    download.excel(data, '回款计划.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载客户选项
  customerList.value = await getSimpleCustomerList()
})
</script>

<template>
  <DocAlert title="【回款】回款管理、回款计划" url="https://doc.iocoder.cn/crm/receivable/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="客户名称" prop="customerId">
        <ElSelect
          v-model="queryParams.customerId"
          class="!w-240px"
          placeholder="请选择客户"
          @keyup.enter="handleQuery"
        >
          <ElOption
            v-for="item in customerList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="合同编号" prop="contractNo">
        <ElInput
          v-model="queryParams.contractNo"
          class="!w-240px"
          clearable
          placeholder="请输入合同编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['crm:receivable-plan:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['crm:receivable-plan:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeName" @tab-click="handleTabClick">
      <ElTabPane label="我负责的" name="1" />
      <ElTabPane label="下属负责的" name="3" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" fixed="left" label="客户名称" prop="customerName" width="150">
        <template #default="scope">
          <ElLink
            :underline="false"
            type="primary"
            @click="handleCustomerDetail(scope.row.customerId)"
          >
            {{ scope.row.customerName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="合同编号" prop="contractNo" width="200px" />
      <ElTableColumn align="center" label="期数" prop="period">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.period }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="计划回款金额（元）"
        prop="price"
        width="160"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="计划回款日期"
        prop="returnTime"
        width="180px"
      />
      <ElTableColumn align="center" label="提前几天提醒" prop="remindDays" width="150" />
      <ElTableColumn
        align="center"
        label="提醒日期"
        prop="remindTime"
        width="180px"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn align="center" label="回款方式" prop="returnType" width="130px">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE" :value="scope.row.returnType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="备注" prop="remark" />
      <ElTableColumn label="负责人" prop="ownerUserName" width="120" />
      <ElTableColumn align="center" label="实际回款金额（元）" prop="receivable.price" width="160">
        <template #default="scope">
          <ElText v-if="scope.row.receivable">
            {{ formatYuan(scope.row.receivable.price) }}
          </ElText>
          <ElText v-else>{{ formatYuan(0) }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="实际回款日期"
        prop="receivable.returnTime"
        width="180px"
        :formatter="dateColumnFormatter"
      />
      <ElTableColumn align="center" label="未回款金额（元）" width="160">
        <template #default="scope">
          <ElText v-if="scope.row.receivable">
            {{ formatYuan(scope.row.price - scope.row.receivable.price) }}
          </ElText>
          <ElText v-else>{{ formatYuan(scope.row.price) }}</ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="更新时间"
        prop="updateTime"
        width="180px"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <ElTableColumn align="center" label="创建人" prop="creatorName" width="100px" />
      <ElTableColumn align="center" fixed="right" label="操作" width="180px">
        <template #default="scope">
          <ElButton
            v-hasPermi="['crm:receivable:create']"
            link
            type="success"
            @click="handleReceivableForm(scope.row)"
            :disabled="!!scope.row.receivableId"
          >
            创建回款
          </ElButton>
          <ElButton
            v-hasPermi="['crm:receivable-plan:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['crm:receivable-plan:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ReceivablePlanForm ref="formRef" @success="handleRefresh" />
  <ReceivableForm ref="receivableFormRef" @success="handleRefresh" />
</template>
