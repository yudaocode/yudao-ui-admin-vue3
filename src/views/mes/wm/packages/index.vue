<!-- 装箱单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmPackagePageReqVO, MesWmPackageRespVO } from '@/api/mes/wm/packages'

import { deletePackage, getPackagePage } from '@/api/mes/wm/packages'
import { DICT_TYPE, MesWmPackageStatusEnum } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import { handleTree } from '@/utils/tree'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { UserDialogSelect } from '@/views/system/user/components'

import PackageForm from './modules/form.vue'

defineOptions({ name: 'MesWmPackages' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmPackageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmPackagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
  inspectorUserId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof PackageForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPackagePage(queryParams)
    list.value = handleTree(data.list)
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

/** 新增、编辑或查看装箱单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除装箱单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePackage(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】调拨单、装箱管理" url="https://doc.iocoder.cn/mes/wm/transfer/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="装箱单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入装箱单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="销售订单编号" prop="salesOrderCode">
        <ElInput
          v-model="queryParams.salesOrderCode"
          placeholder="请输入销售订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="检查员" prop="inspectorUserId">
        <UserDialogSelect v-model="queryParams.inspectorUserId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-package:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      row-key="id"
      :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
      default-expand-all
    >
      <ElTableColumn label="装箱单编号" align="center" prop="code" min-width="250" fixed="left">
        <template #default="scope">
          <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="装箱日期"
        align="center"
        prop="packageDate"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn label="销售订单编号" align="center" prop="salesOrderCode" min-width="140" />
      <ElTableColumn label="发票编号" align="center" prop="invoiceCode" min-width="120" />
      <ElTableColumn label="客户编码" align="center" prop="clientCode" min-width="100" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" min-width="120" />
      <ElTableColumn label="箱长度" align="center" prop="length" width="80" />
      <ElTableColumn label="箱宽度" align="center" prop="width" width="80" />
      <ElTableColumn label="箱高度" align="center" prop="height" width="80" />
      <ElTableColumn label="尺寸单位" align="center" prop="sizeUnitName" width="90" />
      <ElTableColumn label="净重" align="center" prop="netWeight" width="80" />
      <ElTableColumn label="毛重" align="center" prop="grossWeight" width="80" />
      <ElTableColumn label="重量单位" align="center" prop="weightUnitName" width="90" />
      <ElTableColumn label="检查员" align="center" prop="inspectorName" min-width="100" />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_PACKAGE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-package:update']"
            v-if="scope.row.status === MesWmPackageStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-package:delete']"
            v-if="scope.row.status === MesWmPackageStatusEnum.PREPARE"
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
  <PackageForm ref="formRef" @success="handleRefresh" />
</template>
