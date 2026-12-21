<!-- 库区列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmWarehouseLocationPageReqVO,
  MesWmWarehouseLocationRespVO
} from '@/api/mes/wm/warehouse/location'

import { getWarehouse } from '@/api/mes/wm/warehouse'
import { deleteWarehouseLocation, getWarehouseLocationPage } from '@/api/mes/wm/warehouse/location'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { isPositiveId, parseId } from '@/utils'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import LocationForm from './modules/form.vue'

defineOptions({ name: 'MesWmLocation' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()
const route = useRoute()

const loading = ref(true)
const list = ref<MesWmWarehouseLocationRespVO[]>([])
const total = ref(0)
const currentWarehouse = ref<{ id: number; name: string }>({
  id: 0,
  name: ''
})
const queryParams = reactive<MesWmWarehouseLocationPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  warehouseId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof LocationForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 加载仓库上下文（从 URL query 参数获取 warehouseId，并加载仓库名称） */
async function loadWarehouseContext() {
  const warehouseId = parseId(route.query.warehouseId)
  if (!isPositiveId(warehouseId)) {
    return
  }
  currentWarehouse.value.id = warehouseId
  queryParams.warehouseId = warehouseId
  try {
    const warehouse = await getWarehouse(warehouseId)
    currentWarehouse.value.name = warehouse.name || ''
  } catch {
    // 忽略上级名称加载异常，不影响列表查询
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWarehouseLocationPage(queryParams)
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
  queryParams.warehouseId = currentWarehouse.value.id || undefined
  handleQuery()
}

/** 打开库位页面 */
function openArea(locationId: number) {
  router.push({
    name: 'MesWmArea',
    query: { locationId: String(locationId) }
  })
}

/** 新增、编辑或查看库区 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id, currentWarehouse.value.id || undefined)
}

/** 删除库区 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteWarehouseLocation(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 查看库区条码 */
async function handleBarcode(row: MesWmWarehouseLocationRespVO) {
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.LOCATION,
    row.code,
    row.name
  )
}

/** 初始化 */
onMounted(async () => {
  await loadWarehouseContext()
  await handleRefresh()
})
</script>

<template>
  <DocAlert
    title="【仓库】仓库与库区库位、条码赋码、SN码"
    url="https://doc.iocoder.cn/mes/wm/warehouse-setup/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElAlert
      v-if="currentWarehouse?.id"
      :title="`当前仓库：${currentWarehouse.name || `#${currentWarehouse.id}`}`"
      type="info"
      show-icon
      :closable="false"
      class="!mb-12px"
    />
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="库区编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入库区编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="库区名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入库区名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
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
      <ElTableColumn label="库区编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <ElLink type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="库区名称" align="center" prop="name" min-width="140" />
      <ElTableColumn label="面积（㎡）" align="center" prop="area" min-width="100" />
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
      <ElTableColumn label="操作" align="center" width="260">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openArea(scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:query']"
          >
            库位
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
  <LocationForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
