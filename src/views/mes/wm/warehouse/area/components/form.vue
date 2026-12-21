<!-- 库位新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'
import type {
  MesWmWarehouseAreaRespVO,
  MesWmWarehouseAreaSaveReqVO
} from '@/api/mes/wm/warehouse/area'
import type { MesWmWarehouseLocationRespVO } from '@/api/mes/wm/warehouse/location'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { getSimpleWarehouseList } from '@/api/mes/wm/warehouse'
import {
  createWarehouseArea,
  getWarehouseArea,
  updateWarehouseArea
} from '@/api/mes/wm/warehouse/area'
import {
  getSimpleWarehouseLocationList,
  getWarehouseLocation
} from '@/api/mes/wm/warehouse/location'
import {
  DICT_TYPE,
  CommonStatusEnum,
  BarcodeBizTypeEnum,
  MesAutoCodeRuleCode
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

defineOptions({ name: 'AreaForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增库位',
    update: '编辑库位',
    detail: '库位详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const formType = ref('') // create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail') // 详情模式只读
const selectedWarehouseId = ref<number | undefined>(undefined)
const warehouseList = ref<MesWmWarehouseRespVO[]>([])
const locationList = ref<MesWmWarehouseLocationRespVO[]>([])
const defaultData: Partial<MesWmWarehouseAreaRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  locationId: undefined,
  area: undefined,
  maxLoad: undefined,
  positionX: undefined,
  positionY: undefined,
  positionZ: undefined,
  status: CommonStatusEnum.ENABLE,
  frozen: false,
  allowItemMixing: true,
  allowBatchMixing: true,
  remark: undefined
}
const formData = ref<Partial<MesWmWarehouseAreaRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '库位编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '库位名称不能为空', trigger: 'blur' }],
  locationId: [{ required: true, message: '所属库区不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  frozen: [{ required: true, message: '是否冻结不能为空', trigger: 'change' }],
  allowItemMixing: [{ required: true, message: '物料混放开关不能为空', trigger: 'change' }],
  allowBatchMixing: [{ required: true, message: '批次混放开关不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 打开表单 */
async function open(
  type: string,
  id?: number,
  defaultLocationId?: number,
  defaultWarehouseId?: number
) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  warehouseList.value = await getSimpleWarehouseList()
  // 修改或详情：加载库位数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getWarehouseArea(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      selectedWarehouseId.value = data.warehouseId
      await loadLocationList(selectedWarehouseId.value)
      formData.value = data
    } finally {
      formLoading.value = false
    }
    return
  }
  // 新增：设置默认仓库和库区（从列表页跳转过来时传入）
  if (defaultWarehouseId) {
    selectedWarehouseId.value = defaultWarehouseId
    await loadLocationList(defaultWarehouseId)
  }
  if (defaultLocationId) {
    if (!selectedWarehouseId.value) {
      const location = await getWarehouseLocation(defaultLocationId)
      if (!location) {
        return
      }
      selectedWarehouseId.value = location.warehouseId
      await loadLocationList(selectedWarehouseId.value)
    }
    formData.value.locationId = defaultLocationId
  }
}

/** 加载库区列表 */
async function loadLocationList(warehouseId?: number) {
  if (!warehouseId) {
    locationList.value = []
    return
  }
  locationList.value = await getSimpleWarehouseLocationList(warehouseId)
}

/** 仓库改变时，重置库区 */
async function handleWarehouseChange(warehouseId?: number) {
  formData.value.locationId = undefined
  await loadLocationList(warehouseId)
}

/** 生成库位编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_AREA_CODE)
}

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.AREA,
    formData.value.code,
    formData.value.name
  )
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
    const data = formData.value as MesWmWarehouseAreaSaveReqVO
    if (formType.value === 'create') {
      await createWarehouseArea(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateWarehouseArea(data)
      message.success(t('common.updateSuccess'))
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
  selectedWarehouseId.value = undefined
  locationList.value = []
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="980px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="isDetail ? {} : formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="所属仓库">
            <el-select
              v-model="selectedWarehouseId"
              placeholder="请选择仓库"
              class="!w-1/1"
              @change="handleWarehouseChange"
            >
              <el-option
                v-for="warehouse in warehouseList"
                :key="warehouse.id"
                :label="warehouse.name"
                :value="warehouse.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="所属库区" prop="locationId">
            <el-select
              v-model="formData.locationId"
              placeholder="请选择库区"
              class="!w-1/1"
              :disabled="!selectedWarehouseId"
            >
              <el-option
                v-for="location in locationList"
                :key="location.id"
                :label="location.name"
                :value="location.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="库位编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入库位编码">
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="库位名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入库位名称" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="面积（㎡）" prop="area">
            <el-input-number
              v-model="formData.area"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="最大载重" prop="maxLoad">
            <el-input-number
              v-model="formData.maxLoad"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="位置 X" prop="positionX">
            <el-input-number
              v-model="formData.positionX"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="位置 Y" prop="positionY">
            <el-input-number
              v-model="formData.positionY"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="位置 Z" prop="positionZ">
            <el-input-number
              v-model="formData.positionZ"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="状态" prop="status">
            <el-select v-model="formData.status" placeholder="请选择" class="!w-1/1">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="是否冻结" prop="frozen">
            <el-switch v-model="formData.frozen" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="允许物料混放" prop="allowItemMixing">
            <el-switch v-model="formData.allowItemMixing" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="允许批次混放" prop="allowBatchMixing">
            <el-switch v-model="formData.allowBatchMixing" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button v-if="isDetail && formData.id" type="primary" plain @click="handleBarcode">
        查看条码
      </el-button>
      <el-button v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">{{ isDetail ? '关 闭' : '取 消' }}</el-button>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
