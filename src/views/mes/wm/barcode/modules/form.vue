<!-- 条码新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmBarcodeRespVO, MesWmBarcodeSaveReqVO } from '@/api/mes/wm/barcode'

import {
  createBarcode,
  generateBarcodeContent,
  getBarcode,
  updateBarcode
} from '@/api/mes/wm/barcode'
import { getWarehouseArea } from '@/api/mes/wm/warehouse/area'
import { getWarehouseLocation } from '@/api/mes/wm/warehouse/location'
import {
  DICT_TYPE,
  CommonStatusEnum,
  BarcodeBizTypeEnum,
  MesProWorkOrderStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DvMachinerySelect } from '@/views/mes/dv/machinery/components'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { MdWorkshopSelect } from '@/views/mes/md/workstation/workshop/components'
import { ProCardSelect } from '@/views/mes/pro/card/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import { TmToolSelect } from '@/views/mes/tm/tool/components'
import { WmBatchSelect } from '@/views/mes/wm/batch/components'
import { WmMaterialStockSelect } from '@/views/mes/wm/material-stock/components'
import { WmPackageSelect } from '@/views/mes/wm/packages/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'
import { UserSelectV2 } from '@/views/system/user/components'

defineOptions({ name: 'BarcodeForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}条码`)
const formLoading = ref(false)
const defaultData: Partial<MesWmBarcodeRespVO> = {
  id: undefined,
  bizType: undefined,
  bizId: undefined,
  bizCode: undefined,
  bizName: undefined,
  content: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: ''
}
const formData = ref<Partial<MesWmBarcodeRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  bizType: [{ required: true, message: '业务类型不能为空', trigger: 'change' }],
  bizId: [{ required: true, message: '业务编号不能为空', trigger: 'blur' }],
  bizCode: [{ required: true, message: '业务编码不能为空', trigger: 'blur' }],
  bizName: [{ required: true, message: '业务名称不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '条码内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const locationWarehouseId = ref<number>() // 库区选择器的临时数据：选择仓库后，传给库区选择器
const areaWarehouseId = ref<number>() // 库位选择器的临时数据：选择仓库后，传给库位选择器
const areaLocationId = ref<number>() // 库位选择器的临时数据：选择库区后，传给库位选择器
const isLoadingData = ref(false) // 标记是否正在加载数据，避免 watch 清空字段

/** 业务 Select 选中回调：自动填充 bizId、bizCode、bizName */
async function handleBizSelect(item: any) {
  if (!item) {
    formData.value.bizId = undefined
    formData.value.bizCode = undefined
    formData.value.bizName = undefined
    formData.value.content = undefined
    return
  }
  formData.value.bizId = item.id
  // 根据业务类型映射字段
  switch (formData.value.bizType) {
    case BarcodeBizTypeEnum.STOCK:
      formData.value.bizCode = item.itemCode
      formData.value.bizName = item.itemName
      break
    case BarcodeBizTypeEnum.PACKAGE:
      formData.value.bizCode = item.code
      formData.value.bizName = item.clientName || item.code
      break
    case BarcodeBizTypeEnum.BATCH:
      formData.value.bizCode = item.code
      formData.value.bizName = item.itemName || item.code
      break
    case BarcodeBizTypeEnum.PROCARD:
      formData.value.bizCode = item.code
      formData.value.bizName = item.workOrderName || item.code
      break
    default:
      formData.value.bizCode = item.code || item.username
      formData.value.bizName = item.name || item.nickname
  }

  // 自动生成条码内容
  if (formData.value.bizType && formData.value.bizCode) {
    try {
      formData.value.content = await generateBarcodeContent(
        formData.value.bizType,
        formData.value.bizCode
      )
    } catch (error) {
      console.error('生成条码内容失败:', error)
      formData.value.content = undefined
    }
  }
}

/** 库区仓库选择回调：清空库区 */
function handleLocationWarehouseChange() {
  formData.value.bizId = undefined
  formData.value.bizCode = undefined
  formData.value.bizName = undefined
  formData.value.content = undefined
}

/** 库位仓库选择回调：清空库区和库位 */
function handleAreaWarehouseChange() {
  areaLocationId.value = undefined
  formData.value.bizId = undefined
  formData.value.bizCode = undefined
  formData.value.bizName = undefined
  formData.value.content = undefined
}

/** 库位库区选择回调：清空库位 */
function handleAreaLocationChange() {
  formData.value.bizId = undefined
  formData.value.bizCode = undefined
  formData.value.bizName = undefined
  formData.value.content = undefined
}

/** 加载级联选择器的数据（编辑时回填上级数据） */
async function loadCascadeData() {
  if (!formData.value.bizType || !formData.value.bizId) {
    return
  }
  try {
    // 库区类型：需要查询库区信息，获取所属仓库ID
    if (formData.value.bizType === BarcodeBizTypeEnum.LOCATION) {
      const location = await getWarehouseLocation(formData.value.bizId)
      if (location?.warehouseId) {
        locationWarehouseId.value = location.warehouseId
      }
    }
    // 库位类型：需要查询库位信息，获取所属仓库ID和库区ID
    else if (formData.value.bizType === BarcodeBizTypeEnum.AREA) {
      const area = await getWarehouseArea(formData.value.bizId)
      if (area?.warehouseId) {
        areaWarehouseId.value = area.warehouseId
      }
      if (area?.locationId) {
        areaLocationId.value = area.locationId
      }
    }
  } catch (error) {
    console.error('加载级联数据失败:', error)
  }
}

watch(
  () => formData.value.bizType,
  () => {
    // 加载数据时不清空字段
    if (isLoadingData.value) {
      return
    }

    formData.value.bizId = undefined
    formData.value.bizCode = undefined
    formData.value.bizName = undefined
    formData.value.content = undefined
    // 清空仓库层级的临时数据
    locationWarehouseId.value = undefined
    areaWarehouseId.value = undefined
    areaLocationId.value = undefined
  }
)

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    isLoadingData.value = true
    try {
      formData.value = await getBarcode(id)
      // 编辑时，需要回填级联选择器的中间层级数据
      await loadCascadeData()
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
      isLoadingData.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesWmBarcodeSaveReqVO
    if (formData.value.id) {
      await updateBarcode(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createBarcode(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="600px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="业务类型" prop="bizType">
        <el-select v-model="formData.bizType" placeholder="请选择业务类型" class="!w-1/1">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        v-if="formData.bizType === BarcodeBizTypeEnum.WAREHOUSE"
        label="仓库"
        prop="bizId"
      >
        <WmWarehouseSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.LOCATION"
        label="库区"
        prop="bizId"
      >
        <div class="space-y-2">
          <WmWarehouseSelect
            v-model="locationWarehouseId"
            @change="handleLocationWarehouseChange"
            class="!w-1/1"
            placeholder="请选择仓库"
          />
          <WmWarehouseLocationSelect
            v-model="formData.bizId"
            :warehouse-id="locationWarehouseId"
            @change="handleBizSelect"
            class="!w-1/1"
            placeholder="请选择库区"
          />
        </div>
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.AREA"
        label="库位"
        prop="bizId"
      >
        <div class="space-y-2">
          <WmWarehouseSelect
            v-model="areaWarehouseId"
            @change="handleAreaWarehouseChange"
            class="!w-1/1"
            placeholder="请选择仓库"
          />
          <WmWarehouseLocationSelect
            v-model="areaLocationId"
            :warehouse-id="areaWarehouseId"
            @change="handleAreaLocationChange"
            class="!w-1/1"
            placeholder="请选择库区"
          />
          <WmWarehouseAreaSelect
            v-model="formData.bizId"
            :location-id="areaLocationId"
            @change="handleBizSelect"
            class="!w-1/1"
            placeholder="请选择库位"
          />
        </div>
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.WORKORDER"
        label="工单"
        prop="bizId"
      >
        <ProWorkOrderSelect
          v-model="formData.bizId"
          :status="MesProWorkOrderStatusEnum.CONFIRMED"
          @change="handleBizSelect"
          class="!w-1//1"
        />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.MACHINERY"
        label="设备"
        prop="bizId"
      >
        <DvMachinerySelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1//1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.ITEM"
        label="产品物料"
        prop="bizId"
        class="!w-1/1"
      >
        <MdItemSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.VENDOR"
        label="供应商"
        prop="bizId"
      >
        <MdVendorSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1//1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.WORKSTATION"
        label="工作站"
        prop="bizId"
      >
        <MdWorkstationSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.WORKSHOP"
        label="车间"
        prop="bizId"
      >
        <MdWorkshopSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.USER"
        label="人员"
        prop="bizId"
      >
        <UserSelectV2 v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.CLIENT"
        label="客户"
        prop="bizId"
      >
        <MdClientSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.TOOL"
        label="工具"
        prop="bizId"
      >
        <TmToolSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.PACKAGE"
        label="装箱单"
        prop="bizId"
      >
        <WmPackageSelect
          v-model="formData.bizId"
          :childable-only="true"
          @change="handleBizSelect"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.STOCK"
        label="库存"
        prop="bizId"
      >
        <WmMaterialStockSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.BATCH"
        label="批次"
        prop="bizId"
      >
        <WmBatchSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <el-form-item
        v-else-if="formData.bizType === BarcodeBizTypeEnum.PROCARD"
        label="流转卡"
        prop="bizId"
      >
        <ProCardSelect v-model="formData.bizId" @change="handleBizSelect" class="!w-1/1" />
      </el-form-item>
      <!-- TODO 流转单（TRANSORDER）后端模块尚未实现，待后续补充 -->
      <el-form-item v-else-if="formData.bizType" label="暂未接入" prop="bizId">
        <el-input-number
          v-model="formData.bizId"
          :min="1"
          class="!w-240px"
          placeholder="请输入业务编号"
        />
      </el-form-item>
      <el-form-item label="业务编码" prop="bizCode">
        <el-input v-model="formData.bizCode" placeholder="请输入业务编码" disabled />
      </el-form-item>
      <el-form-item label="业务名称" prop="bizName">
        <el-input v-model="formData.bizName" placeholder="请输入业务名称" disabled />
      </el-form-item>
      <el-form-item label="条码内容" prop="content">
        <el-input v-model="formData.content" placeholder="请输入条码内容或自动生成" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
