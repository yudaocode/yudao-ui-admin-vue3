<!-- 领用发放列表页 -->
<script setup lang="ts">
import type { OaSupplyIssuePageReqVO, OaSupplyIssueRespVO } from '@/api/oa/supply/issue'
import type { FormInstance } from 'element-plus'
import { getSupplyApplyItemPage } from '@/api/oa/supply/issue'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import OaSupplyIssueForm from './modules/oa-supply-issue-form.vue'
import OaSupplyReturnForm from './modules/oa-supply-return-form.vue'

defineOptions({ name: 'OaSupplyIssue' })

const loading = ref(true) // 列表加载中
const list = ref<OaSupplyIssueRespVO[]>([]) // 列表数据
const total = ref(0) // 列表总数
const queryParams = reactive<OaSupplyIssuePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  itemName: undefined,
  creatorName: undefined,
  manageType: undefined,
  useType: undefined,
  createTime: []
}) // 查询条件
const queryFormRef = ref<FormInstance>() // 搜索表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSupplyApplyItemPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const issueFormRef = ref<InstanceType<typeof OaSupplyIssueForm>>() // 发放表单
/** 发放操作 */
function openIssueForm(row: OaSupplyIssueRespVO) {
  issueFormRef.value?.open(row)
}

const returnFormRef = ref<InstanceType<typeof OaSupplyReturnForm>>() // 归还表单
/** 归还操作 */
function openReturnForm(row: OaSupplyIssueRespVO) {
  returnFormRef.value?.open(row)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】办公用品、用印管理"
    url="https://doc.iocoder.cn/oa/administration/supply-seal/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="80px"
      class="-mb-15px"
    >
      <ElFormItem label="物品名称" prop="itemName">
        <ElInput
          v-model="queryParams.itemName"
          placeholder="请输入物品名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="申请人" prop="creatorName">
        <ElInput
          v-model="queryParams.creatorName"
          placeholder="请输入申请人"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="管理类型" prop="manageType">
        <ElSelect
          v-model="queryParams.manageType"
          placeholder="请选择管理类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_MANAGE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="使用类型" prop="useType">
        <ElSelect
          v-model="queryParams.useType"
          placeholder="请选择使用类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_USE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="申请时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          range-separator="至"
          value-format="YYYY-MM-DD HH:mm:ss"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="申请单号" prop="no" min-width="160" />
      <ElTableColumn label="申请人" prop="creatorName" min-width="100" />
      <ElTableColumn label="申请部门" prop="deptName" min-width="120" />
      <ElTableColumn label="使用类型" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SUPPLY_USE_TYPE" :value="row.useType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="物品名称" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" prop="model" min-width="100" />
      <ElTableColumn label="计量单位" prop="unit" width="80" align="center" />
      <ElTableColumn label="管理类型" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SUPPLY_MANAGE_TYPE" :value="row.manageType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请数量" prop="applyQuantity" width="80" align="center" />
      <ElTableColumn label="实发数量" prop="issuedQuantity" width="80" align="center" />
      <ElTableColumn label="已归还" prop="returnedQuantity" width="80" align="center" />
      <ElTableColumn label="状态" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SUPPLY_ITEM_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="发放人" prop="issueUserName" min-width="100" />
      <ElTableColumn
        label="发放时间"
        prop="issueTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" fixed="right" width="80">
        <template #default="{ row }">
          <ElButton
            v-if="row.status === 0"
            v-hasPermi="['oa:supply-issue:issue']"
            link
            type="primary"
            @click="openIssueForm(row)"
          >
            发放
          </ElButton>
          <ElButton
            v-if="row.status === 2"
            v-hasPermi="['oa:supply-issue:return']"
            link
            type="primary"
            @click="openReturnForm(row)"
          >
            归还
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 发放弹窗 -->
  <OaSupplyIssueForm ref="issueFormRef" @success="handleRefresh" />
  <!-- 归还弹窗 -->
  <OaSupplyReturnForm ref="returnFormRef" @success="handleRefresh" />
</template>
