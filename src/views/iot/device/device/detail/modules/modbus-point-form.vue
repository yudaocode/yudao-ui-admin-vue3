<!-- Modbus 点位表单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  IotDeviceModbusPointRespVO,
  IotDeviceModbusPointSaveReqVO
} from '@/api/iot/device/modbus/point'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import {
  createDeviceModbusPoint,
  getDeviceModbusPoint,
  updateDeviceModbusPoint
} from '@/api/iot/device/modbus/point'
import {
  CommonStatusEnum,
  DICT_TYPE,
  IoTThingModelTypeEnum,
  ModbusFunctionCodeEnum,
  ModbusFunctionCodeOptions,
  ModbusRawDataTypeEnum,
  ModbusRawDataTypeOptions
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { getByteOrderOptions } from '@/views/iot/utils'

defineOptions({ name: 'DeviceModbusPointForm' })

const props = defineProps<{
  deviceId: number
  thingModelList: IotThingModelRespVO[]
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'} Modbus 点位`)
const formLoading = ref(false)
const formData = ref<Partial<IotDeviceModbusPointRespVO>>({
  deviceId: props.deviceId,
  thingModelId: undefined,
  identifier: '',
  name: '',
  functionCode: undefined,
  registerAddress: undefined,
  registerCount: undefined,
  bitIndex: undefined,
  byteOrder: undefined,
  rawDataType: undefined,
  scale: 1,
  pollInterval: 5000,
  status: CommonStatusEnum.ENABLE
})
const formRules: FormRules = {
  thingModelId: [{ required: true, message: '请选择物模型属性', trigger: 'change' }],
  functionCode: [{ required: true, message: '请选择功能码', trigger: 'change' }],
  registerAddress: [{ required: true, message: '请输入寄存器地址', trigger: 'blur' }],
  registerCount: [{ required: true, message: '请输入寄存器数量', trigger: 'blur' }],
  rawDataType: [{ required: true, message: '请选择数据类型', trigger: 'change' }],
  pollInterval: [{ required: true, message: '请输入轮询间隔', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()

const registerAddressHex = computed(() => {
  if (formData.value.registerAddress === undefined || formData.value.registerAddress === null) {
    return ''
  }
  return '0x' + formData.value.registerAddress.toString(16).toUpperCase().padStart(4, '0')
})

/** 是否显示位索引：仅 FC03/FC04、BOOLEAN、1 个寄存器的点位，可以取寄存器中的某一位（需求来源：https://t.zsxq.com/Qg5LP） */
const showBitIndex = computed(() => {
  const functionCode = formData.value.functionCode
  return (
    (functionCode === ModbusFunctionCodeEnum.READ_HOLDING_REGISTERS ||
      functionCode === ModbusFunctionCodeEnum.READ_INPUT_REGISTERS) &&
    formData.value.rawDataType === ModbusRawDataTypeEnum.BOOLEAN &&
    formData.value.registerCount === 1
  )
})

const propertyList = computed(() => {
  return props.thingModelList.filter((item) => item.type === IoTThingModelTypeEnum.PROPERTY)
}) // 属性类型的物模型

const currentByteOrderOptions = computed(() => {
  if (!formData.value.rawDataType) {
    return []
  }
  return getByteOrderOptions(formData.value.rawDataType)
}) // 当前字节序选项（根据数据类型动态变化）

/** 打开表单 */
async function open(type: 'create' | 'update', id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (type === 'update' && id) {
    formLoading.value = true
    try {
      formData.value = await getDeviceModbusPoint(id)
    } finally {
      formLoading.value = false
    }
  }
}

/** 选择物模型属性时，同步标识符和名称 */
function handleThingModelChange(thingModelId: number) {
  const thingModel = props.thingModelList.find((item) => item.id === thingModelId)
  if (thingModel) {
    formData.value.identifier = thingModel.identifier!
    formData.value.name = thingModel.name!
  }
}

/** 切换数据类型时，同步寄存器数量和字节序 */
function handleRawDataTypeChange(rawDataType: string) {
  // 根据数据类型自动设置寄存器数量
  const option = ModbusRawDataTypeOptions.find((item) => item.value === rawDataType)
  if (option && option.registerCount > 0) {
    formData.value.registerCount = option.registerCount
  }

  // 重置字节序为第一个选项
  const byteOrderOptions = getByteOrderOptions(rawDataType)
  if (byteOrderOptions.length > 0) {
    formData.value.byteOrder = byteOrderOptions[0].value
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求：位索引隐藏时（例如改了功能码、数据类型）不提交，后端会清空
    const data = {
      ...formData.value,
      bitIndex: showBitIndex.value ? formData.value.bitIndex : undefined
    } as IotDeviceModbusPointSaveReqVO
    if (formType.value === 'create') {
      await createDeviceModbusPoint(data)
      message.success('创建成功')
    } else {
      await updateDeviceModbusPoint(data)
      message.success('更新成功')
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
  formData.value = {
    deviceId: props.deviceId,
    thingModelId: undefined,
    identifier: '',
    name: '',
    functionCode: undefined,
    registerAddress: undefined,
    registerCount: undefined,
    bitIndex: undefined,
    byteOrder: undefined,
    rawDataType: undefined,
    scale: 1,
    pollInterval: 5000,
    status: CommonStatusEnum.ENABLE
  }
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
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="物模型属性" prop="thingModelId">
        <el-select
          v-model="formData.thingModelId"
          placeholder="请选择物模型属性"
          filterable
          class="!w-full"
          @change="handleThingModelChange"
        >
          <el-option
            v-for="item in propertyList"
            :key="item.id!"
            :label="`${item.name} (${item.identifier})`"
            :value="item.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="功能码" prop="functionCode">
        <el-select v-model="formData.functionCode" placeholder="请选择功能码" class="!w-full">
          <el-option
            v-for="item in ModbusFunctionCodeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="寄存器地址" prop="registerAddress">
        <el-input
          v-model.number="formData.registerAddress"
          type="number"
          :min="0"
          :max="65535"
          placeholder="请输入寄存器地址"
          class="!w-full"
        >
          <template #suffix>
            <span class="text-gray-400">{{ registerAddressHex }}</span>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="寄存器数量" prop="registerCount">
        <el-input-number
          v-model="formData.registerCount"
          :min="1"
          :max="125"
          controls-position="right"
          placeholder="请输入寄存器数量"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item v-if="showBitIndex" label="位索引" prop="bitIndex">
        <el-input-number
          v-model="formData.bitIndex"
          :min="0"
          :max="15"
          :precision="0"
          controls-position="right"
          placeholder="留空表示整个寄存器非 0 即 true"
          class="!w-full"
        />
        <div class="text-xs text-gray-400">0 为最低位；位点位忽略缩放因子和字节序</div>
      </el-form-item>
      <el-form-item label="原始数据类型" prop="rawDataType">
        <el-select
          v-model="formData.rawDataType"
          placeholder="请选择数据类型"
          class="!w-full"
          @change="handleRawDataTypeChange"
        >
          <el-option
            v-for="item in ModbusRawDataTypeOptions"
            :key="item.value"
            :label="`${item.label} - ${item.description}`"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="字节序" prop="byteOrder">
        <el-select v-model="formData.byteOrder" placeholder="请选择字节序" class="!w-full">
          <el-option
            v-for="item in currentByteOrderOptions"
            :key="item.value"
            :label="`${item.label} - ${item.description}`"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="缩放因子" prop="scale">
        <el-input-number
          v-model="formData.scale"
          :precision="6"
          :step="0.1"
          controls-position="right"
          placeholder="请输入缩放因子"
          class="!w-full"
        />
      </el-form-item>
      <el-form-item label="轮询间隔(ms)" prop="pollInterval">
        <el-input-number
          v-model="formData.pollInterval"
          :min="100"
          :step="1000"
          controls-position="right"
          placeholder="请输入轮询间隔"
          class="!w-full"
        />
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
    </el-form>
    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitForm" :loading="formLoading">确定</el-button>
    </template>
  </Dialog>
</template>
