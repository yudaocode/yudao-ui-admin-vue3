<!-- 设备配置 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { sendDeviceMessage, updateDevice } from '@/api/iot/device/device'
import { CodeEditor, MODE } from '@/components/code-editor'
import { JsonViewer } from '@/components/json-viewer'
import { safeJsonParse } from '@/utils'
import { IotDeviceMessageMethodEnum } from '@/utils/constants'

defineOptions({ name: 'DeviceDetailConfig' })

const props = defineProps<{
  device: IotDeviceRespVO
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const loading = ref(false)
const pushLoading = ref(false)
const config = ref<any>({}) // 设备配置，解析自 device.config
const configString = ref('') // 编辑中的配置 JSON 文本
const jsonError = ref('') // 编辑中的配置 JSON 校验错误
const isEditing = ref(false)
const viewerConfig = computed(() =>
  config.value === undefined || config.value === '' ? {} : config.value
) // 只读展示的配置：未设置时同原来的编辑器展示空对象

/** 设备变化时，重新解析设备配置 */
watchEffect(() => {
  config.value = safeJsonParse(props.device.config!)
})

/** 进入编辑模式 */
function enableEdit() {
  configString.value = JSON.stringify(viewerConfig.value, null, 2)
  jsonError.value = '' // 重置错误状态
  isEditing.value = true
}

/** 取消编辑：放弃编辑中的文本 */
function cancelEdit() {
  config.value = safeJsonParse(props.device.config!)
  isEditing.value = false
  jsonError.value = '' // 重置错误状态
}

/** 保存设备配置：JSON 合法才回写解析后的配置并提交 */
async function saveConfig() {
  let value: any
  try {
    value = JSON.parse(configString.value)
  } catch (error) {
    message.error(`JSON格式错误，请修正后再提交！${(error as Error).message}`)
    return
  }
  config.value = value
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
  } catch {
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
    <!-- 编辑：JSON 文本，校验错误时禁用保存 -->
    <template v-if="isEditing">
      <div class="h-600px">
        <CodeEditor
          v-model:value="configString"
          :mode="MODE.JSON"
          bordered
          @validate="jsonError = $event.valid ? '' : $event.message!"
        />
      </div>
      <div v-if="jsonError" class="mt-4px text-12px text-[var(--el-color-danger)]">
        JSON 格式错误：{{ jsonError }}
      </div>
    </template>
    <!-- 查看：只读的 JSON 树 -->
    <div
      v-else
      class="h-600px overflow-auto border border-solid border-[var(--el-border-color)] rounded-4px p-8px"
    >
      <JsonViewer :value="viewerConfig" copyable expanded />
    </div>
    <div class="mt-5 text-center">
      <el-button v-if="isEditing" @click="cancelEdit">取消</el-button>
      <el-button
        v-if="isEditing"
        type="primary"
        @click="saveConfig"
        :disabled="!!jsonError"
        v-hasPermi="['iot:device:update']"
      >
        保存
      </el-button>
      <el-button v-else @click="enableEdit" v-hasPermi="['iot:device:update']">编辑</el-button>
      <el-button
        v-if="!isEditing"
        type="success"
        @click="handleConfigPush"
        :loading="pushLoading"
        v-hasPermi="['iot:device:message-send']"
      >
        配置推送
      </el-button>
    </div>
  </div>
</template>
