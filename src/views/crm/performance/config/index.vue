<!-- 业绩目标列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmPerformanceConfigRespVO } from '@/api/crm/performance/config'
import type { UserSimpleRespVO } from '@/api/system/user'

import { PerformanceConfigObjectTypeEnum, BizTypeEnum } from '@/utils/constants'
import { deletePerformanceConfig, getPerformanceConfigPage } from '@/api/crm/performance/config'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { yuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

import PerformanceConfigForm from './modules/form.vue'

defineOptions({ name: 'CrmPerformanceConfig' })

const message = useMessage()
const { t } = useI18n()

const bizTypeOptions = [
  { label: '销售目标', value: BizTypeEnum.CRM_CONTRACT },
  { label: '回款目标', value: BizTypeEnum.CRM_RECEIVABLE }
]
const objectTypeOptions = [
  { label: '部门', value: PerformanceConfigObjectTypeEnum.DEPT },
  { label: '员工', value: PerformanceConfigObjectTypeEnum.USER }
]
const monthFields = [
  { label: '一月', prop: 'januaryTargetPrice' },
  { label: '二月', prop: 'februaryTargetPrice' },
  { label: '三月', prop: 'marchTargetPrice' },
  { label: '四月', prop: 'aprilTargetPrice' },
  { label: '五月', prop: 'mayTargetPrice' },
  { label: '六月', prop: 'juneTargetPrice' },
  { label: '七月', prop: 'julyTargetPrice' },
  { label: '八月', prop: 'augustTargetPrice' },
  { label: '九月', prop: 'septemberTargetPrice' },
  { label: '十月', prop: 'octoberTargetPrice' },
  { label: '十一月', prop: 'novemberTargetPrice' },
  { label: '十二月', prop: 'decemberTargetPrice' }
] as const

const loading = ref(false)
const total = ref(0)
const list = ref<CrmPerformanceConfigRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const queryParams = reactive<any>({
  pageNo: 1,
  pageSize: 10,
  year: String(new Date().getFullYear()),
  bizType: undefined,
  objectType: undefined,
  objectId: undefined
}) // 年份选择器的值是 YYYY 文本，请求前转成数字
const formRef = ref<InstanceType<typeof PerformanceConfigForm>>()

/** 构建分页请求参数 */
function getApiParams() {
  return {
    ...queryParams,
    year: queryParams.year ? Number(queryParams.year) : undefined
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPerformanceConfigPage(getApiParams())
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

/** 对象类型变化时重置目标对象 */
function handleObjectTypeChange() {
  queryParams.objectId = undefined
  handleQuery()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑业绩目标 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除业绩目标 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePerformanceConfig(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 获取目标类型名称 */
function getBizTypeLabel(value: number) {
  return bizTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 获取对象类型名称 */
function getObjectTypeLabel(value: number) {
  return objectTypeOptions.find((item) => item.value === value)?.label || ''
}

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
  userList.value = await getSimpleUserList()
  await handleRefresh()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="年份" prop="year">
        <ElDatePicker
          v-model="queryParams.year"
          class="!w-240px"
          type="year"
          value-format="YYYY"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="目标类型" prop="bizType">
        <ElSelect
          v-model="queryParams.bizType"
          clearable
          class="!w-240px"
          placeholder="请选择目标类型"
          @change="handleQuery"
        >
          <ElOption
            v-for="item in bizTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="对象类型" prop="objectType">
        <ElSelect
          v-model="queryParams.objectType"
          clearable
          class="!w-240px"
          placeholder="请选择对象类型"
          @change="handleObjectTypeChange"
        >
          <ElOption
            v-for="item in objectTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem
        v-if="queryParams.objectType === PerformanceConfigObjectTypeEnum.DEPT"
        label="部门"
        prop="objectId"
      >
        <ElTreeSelect
          v-model="queryParams.objectId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          clearable
          class="!w-240px"
          node-key="id"
          placeholder="请选择部门"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem
        v-if="queryParams.objectType === PerformanceConfigObjectTypeEnum.USER"
        label="员工"
        prop="objectId"
      >
        <ElSelect
          v-model="queryParams.objectId"
          clearable
          filterable
          class="!w-240px"
          placeholder="请选择员工"
          @change="handleQuery"
        >
          <ElOption
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['crm:performance-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="年份" align="center" prop="year" width="90" fixed />
      <ElTableColumn label="对象类型" align="center" prop="objectType" width="100" fixed>
        <template #default="{ row }">{{ getObjectTypeLabel(row.objectType) }}</template>
      </ElTableColumn>
      <ElTableColumn label="目标对象" align="center" prop="objectName" min-width="140" fixed />
      <ElTableColumn label="目标类型" align="center" prop="bizType" width="100">
        <template #default="{ row }">{{ getBizTypeLabel(row.bizType) }}</template>
      </ElTableColumn>
      <ElTableColumn
        v-for="item in monthFields"
        :key="item.prop"
        :label="item.label"
        align="right"
        :prop="item.prop"
        :formatter="yuanFormatter"
        width="120"
      />
      <ElTableColumn
        label="年度目标"
        align="right"
        prop="yearTargetPrice"
        :formatter="yuanFormatter"
        width="140"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="center" fixed="right" width="120">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            @click="handleForm(row.id)"
            v-hasPermi="['crm:performance-config:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(row.id)"
            v-hasPermi="['crm:performance-config:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <PerformanceConfigForm ref="formRef" @success="handleRefresh" />
</template>
