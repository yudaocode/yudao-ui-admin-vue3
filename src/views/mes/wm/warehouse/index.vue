<!-- 仓库列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmWarehousePageReqVO, MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'
import type { UserSimpleRespVO } from '@/api/system/user'

import { deleteWarehouse, getWarehousePage } from '@/api/mes/wm/warehouse'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import WarehouseForm from './modules/form.vue'

defineOptions({ name: 'MesWmWarehouse' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const list = ref<MesWmWarehouseRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmWarehousePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  frozen: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof WarehouseForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 加载用户列表 */
async function loadUserList() {
  userList.value = await getSimpleUserList()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWarehousePage(queryParams)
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

/** 新增、编辑或查看仓库 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 打开库区页面 */
function openLocation(warehouseId: number) {
  router.push({
    name: 'MesWmLocation',
    query: { warehouseId: String(warehouseId) }
  })
}

/** 删除仓库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteWarehouse(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 查看仓库条码 */
async function handleBarcode(row: MesWmWarehouseRespVO) {
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.WAREHOUSE,
    row.code,
    row.name
  )
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([loadUserList(), handleRefresh()])
})
</script>

<template>
  <DocAlert
    title="【仓库】仓库与库区库位、条码赋码、SN码"
    url="https://doc.iocoder.cn/mes/wm/warehouse-setup/"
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
      <ElFormItem label="仓库编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入仓库编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="仓库名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入仓库名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="是否冻结" prop="frozen">
        <ElSelect v-model="queryParams.frozen" placeholder="请选择" clearable class="!w-240px">
          <ElOption :value="true" label="是" />
          <ElOption :value="false" label="否" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-warehouse:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="仓库编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="仓库名称" align="center" prop="name" min-width="140" />
      <ElTableColumn label="仓库地址" align="center" prop="address" min-width="150" />
      <ElTableColumn label="面积（㎡）" align="center" prop="area" min-width="100" />
      <ElTableColumn label="负责人" align="center" prop="chargeUserId" min-width="100">
        <template #default="scope">
          {{
            scope.row.chargeUserId
              ? userList.find((user) => user.id === scope.row.chargeUserId)?.nickname
              : ''
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="冻结" align="center" prop="frozen" min-width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.frozen" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" min-width="180" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="310">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openLocation(scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:query']"
          >
            库区
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:delete']"
          >
            删除
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:wm-warehouse:query']"
          >
            条码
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
  <WarehouseForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
