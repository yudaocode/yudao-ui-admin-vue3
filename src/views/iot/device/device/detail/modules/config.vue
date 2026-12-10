<!-- 设备配置 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { sendDeviceMessage, updateDevice } from '@/api/iot/device/device'
import { jsonParse } from '@/utils'
import { isEmpty } from '@/utils/is'
import { IotDeviceMessageMethodEnum } from '@/views/iot/utils/constants'

defineOptions({ name: 'DeviceDetailConfig' })

const props = defineProps<{
  device: IotDeviceRespVO
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const loading = ref(false)
const pushLoading = ref(false)
const config = ref<any>({}) // 设备配置，解析自 device.config
const hasJsonError = ref(false)
const isEditing = ref(false)

/** 设备变化时，重新解析设备配置 */
watchEffect(() => {
  config.value = jsonParse(props.device.config!)
})

/** 进入编辑模式 */
function enableEdit() {
  isEditing.value = true
  hasJsonError.value = false // 重置错误状态
}

/** 取消编辑 */
function cancelEdit() {
  config.value = jsonParse(props.device.config!)
  isEditing.value = false
  hasJsonError.value = false // 重置错误状态
}

/** 保存设备配置 */
async function saveConfig() {
  if (hasJsonError.value) {
    message.error('JSON格式错误，请修正后再提交！')
    return
  }
  await updateDeviceConfig()
  isEditing.value = false
}

/** 推送设备配置 */
async function handleConfigPush() {
  try {
    await message.confirm('确定要推送配置到设备吗？此操作将远程更新设备配置。', '配置推送确认')

    pushLoading.value = true

    // 发起推送
    await sendDeviceMessage({
      deviceId: props.device.id,
      method: IotDeviceMessageMethodEnum.CONFIG_PUSH.method,
      params: config.value
    })

    message.success('配置推送成功！')
  } catch (error) {
    if (error !== 'cancel') {
      message.error('配置推送失败！')
      console.error('配置推送错误:', error)
    }
  } finally {
    pushLoading.value = false
  }
}

/** 更新设备配置 */
async function updateDeviceConfig() {
  try {
    // 提交请求
    loading.value = true
    await updateDevice({
      id: props.device.id,
      config: JSON.stringify(config.value)
    } as IotDeviceRespVO)
    message.success('更新成功！')
    emit('success')
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

/** 记录 JSON 编辑器的格式错误 */
function onError(errors: any) {
  if (isEmpty(errors)) {
    hasJsonError.value = false
    return
  }
  hasJsonError.value = true
}
</script>

<template>
  <div>
    <el-alert
      title="支持远程更新设备的配置文件(JSON 格式)，可以在下方编辑配置模板，对设备的系统参数、网络参数等进行远程配置。配置完成后，需点击「下发」按钮，设备即可进行远程配置。"
      type="info"
      show-icon
      class="my-4"
      description="如需编辑文件，请点击下方编辑按钮"
    />
    <JsonEditor
      v-model="config"
      :mode="isEditing ? 'code' : 'view'"
      height="600px"
      @error="onError"
    />
    <div class="mt-5 text-center">
      <el-button v-if="isEditing" @click="cancelEdit">取消</el-button>
      <el-button v-if="isEditing" type="primary" @click="saveConfig" :disabled="hasJsonError">
        保存
      </el-button>
      <el-button v-else @click="enableEdit">编辑</el-button>
      <el-button v-if="!isEditing" type="success" @click="handleConfigPush" :loading="pushLoading">
        配置推送
      </el-button>
    </div>
  </div>
</template>
