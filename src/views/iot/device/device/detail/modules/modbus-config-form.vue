<!-- Modbus 连接配置弹窗 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  IotDeviceModbusConfigRespVO,
  IotDeviceModbusConfigSaveReqVO
} from '@/api/iot/device/modbus/config'

import { saveDeviceModbusConfig } from '@/api/iot/device/modbus/config'
import {
  CommonStatusEnum,
  DICT_TYPE,
  ModbusFrameFormatEnum,
  ModbusModeEnum,
  ProtocolTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'DeviceModbusConfigForm' })

const props = defineProps<{
  deviceId: number
  protocolType: string
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const isClient = computed(() => props.protocolType === ProtocolTypeEnum.MODBUS_TCP_CLIENT)
const isServer = computed(() => props.protocolType === ProtocolTypeEnum.MODBUS_TCP_SERVER)
const formData = ref<IotDeviceModbusConfigSaveReqVO & { id?: number }>({
  deviceId: props.deviceId,
  ip: '',
  port: 502,
  slaveId: 1,
  timeout: 3000,
  retryInterval: 10000,
  mode: ModbusModeEnum.POLLING,
  frameFormat: ModbusFrameFormatEnum.MODBUS_TCP,
  status: CommonStatusEnum.ENABLE
})
const formRules = computed(() => {
  const rules: Record<string, any[]> = {
    slaveId: [{ required: true, message: '请输入从站地址', trigger: 'blur' }]
  }
  if (isClient.value) {
    rules.ip = [{ required: true, message: '请输入 IP 地址', trigger: 'blur' }]
    rules.port = [{ required: true, message: '请输入端口', trigger: 'blur' }]
    rules.timeout = [{ required: true, message: '请输入连接超时时间', trigger: 'blur' }]
    rules.retryInterval = [{ required: true, message: '请输入重试间隔', trigger: 'blur' }]
  }
  if (isServer.value) {
    rules.mode = [{ required: true, message: '请选择工作模式', trigger: 'change' }]
    rules.frameFormat = [{ required: true, message: '请选择帧格式', trigger: 'change' }]
  }
  return rules
}) // 校验规则随 Client / Server 模式切换
const formRef = ref<FormInstance>()

/** 打开表单，传入已有配置时编辑 */
async function open(data?: IotDeviceModbusConfigRespVO) {
  dialogVisible.value = true
  resetForm()
  if (data && data.id) {
    formData.value = { ...data }
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    deviceId: props.deviceId,
    ip: '',
    port: 502,
    slaveId: 1,
    timeout: 3000,
    retryInterval: 10000,
    mode: ModbusModeEnum.POLLING,
    frameFormat: ModbusFrameFormatEnum.MODBUS_TCP,
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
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
    formData.value.deviceId = props.deviceId
    await saveDeviceModbusConfig(formData.value)
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="编辑 Modbus 连接配置" v-model="dialogVisible" width="600px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <!-- Client 模式专有字段：IP、端口、超时、重试 -->
      <template v-if="isClient">
        <ElFormItem label="IP 地址" prop="ip">
          <ElInput v-model="formData.ip" placeholder="请输入 Modbus 服务器 IP 地址" />
        </ElFormItem>
        <ElFormItem label="端口" prop="port">
          <ElInputNumber
            v-model="formData.port"
            placeholder="请输入端口"
            :min="1"
            :max="65535"
            controls-position="right"
            class="!w-full"
          />
        </ElFormItem>
      </template>
      <!-- 公共字段：从站地址 -->
      <ElFormItem label="从站地址" prop="slaveId">
        <ElInputNumber
          v-model="formData.slaveId"
          :min="1"
          :max="247"
          controls-position="right"
          placeholder="请输入从站地址，范围 1-247"
          class="!w-full"
        />
      </ElFormItem>
      <!-- Client 模式专有字段：超时、重试 -->
      <template v-if="isClient">
        <ElFormItem label="连接超时(ms)" prop="timeout">
          <ElInputNumber
            v-model="formData.timeout"
            :min="1000"
            :step="1000"
            controls-position="right"
            placeholder="请输入连接超时时间"
            class="!w-full"
          />
        </ElFormItem>
        <ElFormItem label="重试间隔(ms)" prop="retryInterval">
          <ElInputNumber
            v-model="formData.retryInterval"
            :min="1000"
            :step="1000"
            controls-position="right"
            placeholder="请输入重试间隔"
            class="!w-full"
          />
        </ElFormItem>
      </template>
      <!-- Server 模式专有字段：模式、帧格式 -->
      <template v-if="isServer">
        <ElFormItem label="工作模式" prop="mode">
          <ElRadioGroup v-model="formData.mode">
            <ElRadio
              v-for="dict in getIntDictOptions(DICT_TYPE.IOT_MODBUS_MODE)"
              :key="dict.value"
              :label="dict.value"
            >
              {{ dict.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="帧格式" prop="frameFormat">
          <ElRadioGroup v-model="formData.frameFormat">
            <ElRadio
              v-for="dict in getIntDictOptions(DICT_TYPE.IOT_MODBUS_FRAME_FORMAT)"
              :key="dict.value"
              :label="dict.value"
            >
              {{ dict.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
      </template>
      <!-- 公共字段：状态 -->
      <ElFormItem label="状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="dialogVisible = false">取消</ElButton>
      <ElButton type="primary" @click="submitForm" :loading="formLoading">确定</ElButton>
    </template>
  </Dialog>
</template>
