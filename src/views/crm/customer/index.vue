<!-- 客户列表页 -->
<script lang="ts" setup>
import type { FormInstance, TabsPaneContext } from 'element-plus'

import type { CrmCustomerPageReqVO, CrmCustomerRespVO } from '@/api/crm/customer'

import { deleteCustomer, exportCustomer, getCustomerPage } from '@/api/crm/customer'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import { CustomerForm } from './components'
import CustomerImportForm from './modules/import-form.vue'

defineOptions({ name: 'CrmCustomer' })

const message = useMessage()
const { t } = useI18n()
const { currentRoute, push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<CrmCustomerRespVO[]>([])
const queryParams = reactive<CrmCustomerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sceneType: 1, // 默认和 activeName 相等
  name: '',
  mobile: '',
  industryId: undefined,
  level: undefined,
  source: undefined,
  pool: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const activeName = ref('1') // 场景页签
const formRef = ref<InstanceType<typeof CustomerForm>>()
const importFormRef = ref<InstanceType<typeof CustomerImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCustomerPage(queryParams)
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

/** 新增或编辑客户 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看客户详情 */
function handleDetail(id: number) {
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 删除客户 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCustomer(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导入客户 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出客户 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCustomer(queryParams)
    download.excel(data, '客户.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 切换场景页签 */
function handleTabClick(tab: TabsPaneContext) {
  queryParams.sceneType = Number(tab.paneName)
  handleQuery()
}

watch(
  () => currentRoute.value,
  () => {
    handleRefresh()
  }
)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【客户】客户管理、公海客户" url="https://doc.iocoder.cn/crm/customer/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="客户名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入客户名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="手机" prop="mobile">
        <ElInput
          v-model="queryParams.mobile"
          class="!w-240px"
          clearable
          placeholder="请输入手机"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="所属行业" prop="industryId">
        <ElSelect
          v-model="queryParams.industryId"
          class="!w-240px"
          clearable
          placeholder="请选择所属行业"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_INDUSTRY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="客户级别" prop="level">
        <ElSelect
          v-model="queryParams.level"
          class="!w-240px"
          clearable
          placeholder="请选择客户级别"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_LEVEL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="客户来源" prop="source">
        <ElSelect
          v-model="queryParams.source"
          class="!w-240px"
          clearable
          placeholder="请选择客户来源"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_CUSTOMER_SOURCE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
        <ElButton v-hasPermi="['crm:customer:create']" type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton v-hasPermi="['crm:customer:import']" plain type="warning" @click="handleImport">
          <Icon icon="ep:upload" />
          导入
        </ElButton>
        <ElButton
          v-hasPermi="['crm:customer:export']"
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
      <ElTabPane label="我参与的" name="2" />
      <ElTabPane label="下属负责的" name="3" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" fixed="left" label="客户名称" prop="name" width="160">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户来源" prop="source" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="scope.row.source" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="手机" prop="mobile" width="120" />
      <ElTableColumn align="center" label="电话" prop="telephone" width="130" />
      <ElTableColumn align="center" label="邮箱" prop="email" width="180" />
      <ElTableColumn align="center" label="客户级别" prop="level" width="135">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="客户行业" prop="industryId" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_INDUSTRY" :value="scope.row.industryId" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="下次联系时间"
        prop="contactNextTime"
        width="180px"
      />
      <ElTableColumn align="center" label="备注" prop="remark" width="200" />
      <ElTableColumn align="center" label="锁定状态" prop="lockStatus">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.lockStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="成交状态" prop="dealStatus">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.dealStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="最后跟进时间"
        prop="contactLastTime"
        width="180px"
      />
      <ElTableColumn align="center" label="最后跟进记录" prop="contactLastContent" width="200" />
      <ElTableColumn align="center" label="地址" prop="detailAddress" width="180" />
      <ElTableColumn align="center" label="距离进入公海天数" prop="poolDay" width="140">
        <template #default="scope"> {{ scope.row.poolDay }} 天</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="负责人" prop="ownerUserName" width="100px" />
      <ElTableColumn align="center" label="所属部门" prop="ownerUserDeptName" width="100px" />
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
      <ElTableColumn align="center" fixed="right" label="操作" min-width="150">
        <template #default="scope">
          <ElButton
            v-hasPermi="['crm:customer:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['crm:customer:delete']"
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
  <CustomerForm ref="formRef" @success="handleRefresh" />
  <CustomerImportForm ref="importFormRef" @success="handleRefresh" />
</template>
