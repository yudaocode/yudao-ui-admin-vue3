<!-- 库位列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmWarehouseAreaPageReqVO,
  MesWmWarehouseAreaRespVO
} from '@/api/mes/wm/warehouse/area'

import { deleteWarehouseArea, getWarehouseAreaPage } from '@/api/mes/wm/warehouse/area'
import { getWarehouseLocation } from '@/api/mes/wm/warehouse/location'
import { DICT_TYPE, BarcodeBizTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { isPositiveId, parseId } from '@/utils'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import { AreaForm } from './components'

defineOptions({ name: 'MesWmArea' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()

const loading = ref(true)
const list = ref<MesWmWarehouseAreaRespVO[]>([])
const total = ref(0)
const currentLocation = ref<{
  id: number
  name: string
  warehouseId: number
  warehouseName?: string
}>({
  id: 0,
  name: '',
  warehouseId: 0,
  warehouseName: ''
})
const queryParams = reactive<MesWmWarehouseAreaPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  locationId: undefined,
  positionX: undefined,
  positionY: undefined,
  positionZ: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof AreaForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 加载库区上下文（从 URL query 参数获取 locationId，并加载库区和仓库名称） */
async function loadLocationContext() {
  const locationId = parseId(route.query.locationId)
  if (!isPositiveId(locationId)) {
    return
  }
  currentLocation.value.id = locationId
  queryParams.locationId = locationId
  try {
    const location = await getWarehouseLocation(locationId)
    if (!location) {
      return
    }
    currentLocation.value.name = location.name
    currentLocation.value.warehouseId = location.warehouseId
    currentLocation.value.warehouseName = location.warehouseName
  } catch {
    // 忽略上级名称加载异常，不影响列表查询
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWarehouseAreaPage(queryParams)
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
  queryParams.locationId = currentLocation.value.id || undefined
  handleQuery()
}

/** 新增、编辑或查看库位 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(
    type,
    id,
    currentLocation.value.id || undefined,
    currentLocation.value.warehouseId || undefined
  )
}

/** 删除库位 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteWarehouseArea(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看库位条码 */
async function handleBarcode(row: MesWmWarehouseAreaRespVO) {
  await barcodeDetailRef.value?.openByBusiness(row.id, BarcodeBizTypeEnum.AREA, row.code, row.name)
}

/** 初始化 */
onMounted(async () => {
  await loadLocationContext()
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
    <el-alert
      v-if="currentLocation.id"
      :title="`当前仓库/库区：${[currentLocation.warehouseName || (currentLocation.warehouseId ? `#${currentLocation.warehouseId}` : ''), currentLocation.name || `#${currentLocation.id}`].filter(Boolean).join(' / ')}`"
      type="info"
      show-icon
      :closable="false"
      class="!mb-12px"
    />
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="库位编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入库位编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="库位名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入库位名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="位置 X" prop="positionX">
        <el-input-number
          v-model="queryParams.positionX"
          :min="0"
          controls-position="right"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="位置 Y" prop="positionY">
        <el-input-number
          v-model="queryParams.positionY"
          :min="0"
          controls-position="right"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="位置 Z" prop="positionZ">
        <el-input-number
          v-model="queryParams.positionZ"
          :min="0"
          controls-position="right"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-warehouse:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="库位编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <el-link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="库位名称" align="center" prop="name" min-width="140" />
      <el-table-column label="面积（㎡）" align="center" prop="area" min-width="90" />
      <el-table-column label="最大载重" align="center" prop="maxLoad" min-width="100" />
      <el-table-column label="位置 X" align="center" prop="positionX" min-width="80" />
      <el-table-column label="位置 Y" align="center" prop="positionY" min-width="80" />
      <el-table-column label="位置 Z" align="center" prop="positionZ" min-width="80" />
      <el-table-column label="状态" align="center" prop="status" min-width="70">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="冻结" align="center" prop="frozen" min-width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.frozen" />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="180" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="190">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-warehouse:delete']"
          >
            删除
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:wm-warehouse:query']"
          >
            条码
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <AreaForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
