<!-- 结算账户列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpAccountPageReqVO, ErpAccountRespVO } from '@/api/erp/finance/account'

import {
  deleteAccount,
  exportAccount,
  getAccountPage,
  updateAccountDefaultStatus
} from '@/api/erp/finance/account'
import { DICT_TYPE } from '@/utils/constants'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import AccountForm from './modules/form.vue'

defineOptions({ name: 'ErpAccount' })

const message = useMessage()

const loading = ref(true)
const list = ref<ErpAccountRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpAccountPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  remark: undefined,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof AccountForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAccountPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑结算账户 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除结算账户 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAccount(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出结算账户 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportAccount(queryParams)
    download.excel(data, 'ERP 结算账户.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 更新结算账户默认状态 */
async function handleDefaultStatusChange(row: ErpAccountRespVO) {
  const text = row.defaultStatus ? '设置' : '取消'
  try {
    await message.confirm('确认要' + text + '"' + row.name + '"默认吗?')
    // 发起更新
    await updateAccountDefaultStatus(row.id, row.defaultStatus as boolean)
  } catch {
    // 取消后，进行恢复按钮
    row.defaultStatus = !row.defaultStatus
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert
    title="【财务】采购付款、销售收款"
    url="https://doc.iocoder.cn/sale/finance-payment-receipt/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="编码" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="queryParams.remark"
          placeholder="请输入备注"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['erp:account:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:account:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="名称" align="center" prop="name" />
      <ElTableColumn label="编码" align="center" prop="no" />
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="排序" align="center" prop="sort" />
      <ElTableColumn label="是否默认" align="center" prop="defaultStatus">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.defaultStatus"
            :active-value="true"
            :inactive-value="false"
            :disabled="!checkPermi(['erp:account:update'])"
            @change="handleDefaultStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:account:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['erp:account:delete']"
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

  <!-- 表单弹窗 -->
  <AccountForm ref="formRef" @success="handleRefresh" />
</template>
