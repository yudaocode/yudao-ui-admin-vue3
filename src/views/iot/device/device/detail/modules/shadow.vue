<!-- 设备影子 -->
<script setup lang="ts">
import type { IotDeviceShadowRespVO } from '@/api/iot/device/shadow'
import type { IotThingModelRespVO } from '@/api/iot/thing-model'

import { isEqual, isPlainObject } from '@/utils'

import {
  getDeviceShadow,
  resetDeviceShadow,
  updateDeviceShadowDesired,
  updateDeviceShadowStatus
} from '@/api/iot/device/shadow'
import {
  CommonStatusEnum,
  IoTDataSpecsDataTypeEnum,
  IoTThingModelAccessModeEnum,
  IoTThingModelTypeEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

const props = defineProps<{
  deviceId: number
  thingModelList: IotThingModelRespVO[]
}>()

const message = useMessage()

const canUpdate = checkPermi(['iot:device:shadow-update']) // 是否有影子修改权限
const loading = ref(false)
const updating = ref(false) // 下发期望中
const resetting = ref(false)
const statusUpdating = ref(false) // 开关更新中
const shadow = ref<IotDeviceShadowRespVO>({
  version: 0,
  shadowTime: 0,
  status: CommonStatusEnum.ENABLE,
  properties: [],
  desired: {},
  reported: {},
  metadata: {}
})
const shadowEnabled = ref(CommonStatusEnum.ENABLE) // 开关的展示值
const desiredForm = ref<Record<string, any>>({}) // 期望值表单，只保存用户填写的属性

const writableProperties = computed(() => {
  return props.thingModelList.filter((item) => {
    if (item.type !== IoTThingModelTypeEnum.PROPERTY) {
      return false
    }
    const accessMode = item.property?.accessMode
    return (
      accessMode === IoTThingModelAccessModeEnum.READ_WRITE.value ||
      accessMode === IoTThingModelAccessModeEnum.WRITE_ONLY.value
    )
  })
}) // 可写属性列表（引导填写 desired）

const rawJson = computed(() =>
  JSON.stringify(
    {
      state: { desired: shadow.value.desired, reported: shadow.value.reported },
      metadata: shadow.value.metadata,
      version: shadow.value.version,
      timestamp: shadow.value.shadowTime
    },
    null,
    2
  )
)

/** 加载设备影子 */
async function loadShadow() {
  loading.value = true
  try {
    shadow.value = await getDeviceShadow(props.deviceId)
    shadowEnabled.value = shadow.value.status ?? CommonStatusEnum.ENABLE
  } finally {
    loading.value = false
  }
}

/** 切换影子开关：失败时回滚到最近一次成功的状态 */
async function handleStatusChange(status: number) {
  statusUpdating.value = true
  try {
    await updateDeviceShadowStatus({ deviceId: props.deviceId, status })
    shadow.value.status = status
    message.success('影子开关已更新')
  } catch {
    shadowEnabled.value = shadow.value.status!
  } finally {
    statusUpdating.value = false
  }
}

/** 期望值的输入方式，按物模型数据类型区分 */
function getDesiredInputType(row: IotThingModelRespVO) {
  switch (row.property?.dataType) {
    case IoTDataSpecsDataTypeEnum.BOOL:
    case IoTDataSpecsDataTypeEnum.ENUM:
      return 'select'
    case IoTDataSpecsDataTypeEnum.INT:
    case IoTDataSpecsDataTypeEnum.FLOAT:
    case IoTDataSpecsDataTypeEnum.DOUBLE:
      return 'number'
    case IoTDataSpecsDataTypeEnum.DATE:
      return 'date'
    case IoTDataSpecsDataTypeEnum.STRUCT:
    case IoTDataSpecsDataTypeEnum.ARRAY:
      return 'json'
    default:
      return 'text'
  }
}

/** 构建期望状态：结构体、数组解析为 JSON 对象、数组；解析失败时提示并返回 undefined */
function buildDesired() {
  const desired: Record<string, any> = {}
  for (const item of writableProperties.value) {
    const identifier = item.identifier as string
    const value = desiredForm.value[identifier]
    if (value === undefined || value === null || value === '') {
      continue
    }
    const inputType = getDesiredInputType(item)
    if (inputType === 'date') {
      // 日期选择器 value-format="x" 返回字符串，需转为毫秒时间戳
      const timestamp = Number(value)
      if (!Number.isSafeInteger(timestamp)) {
        message.error(`【${item.name}】需选择合法的时间`)
        return undefined
      }
      desired[identifier] = timestamp
      continue
    }
    if (inputType !== 'json') {
      desired[identifier] = value
      continue
    }
    const isArray = item.property!.dataType === IoTDataSpecsDataTypeEnum.ARRAY
    let json: any
    try {
      json = JSON.parse(value)
    } catch {
      json = undefined
    }
    if (isArray ? !Array.isArray(json) : !isPlainObject(json)) {
      message.error(`【${item.name}】需填写合法的 JSON ${isArray ? '数组' : '对象'}`)
      return undefined
    }
    desired[identifier] = json
  }
  return desired
}

/** 下发期望状态：成功后清空表单并刷新；失败时保留输入 */
async function handleUpdateDesired() {
  const desired = buildDesired()
  if (!desired) {
    return
  }
  if (Object.keys(desired).length === 0) {
    message.warning('请至少填写一个期望值')
    return
  }
  updating.value = true
  try {
    await updateDeviceShadowDesired({ deviceId: props.deviceId, desired })
    message.success('期望状态已下发')
    desiredForm.value = {}
    await loadShadow()
  } finally {
    updating.value = false
  }
}

/** 重置影子：二次确认后清空 */
async function handleReset() {
  try {
    await message.confirm(
      '确认重置该设备的影子文档？此操作将清空 desired、reported 和 metadata，版本号归 0。'
    )
  } catch {
    return
  }
  resetting.value = true
  try {
    await resetDeviceShadow(props.deviceId)
    message.success('影子已重置')
    await loadShadow()
  } finally {
    resetting.value = false
  }
}

/** 期望值与上报值不一致（结构体、数组按内容深比较） */
function isDelta(row: any) {
  if (row.desiredValue === undefined || row.desiredValue === null) {
    return false
  }
  return !isEqual(row.desiredValue, row.reportedValue)
}

/** 格式化属性值 */
function formatValue(val: any) {
  if (val === undefined || val === null) {
    return '-'
  }
  if (typeof val === 'object') {
    return JSON.stringify(val)
  }
  return String(val)
}

/** 格式化 epoch 秒，为空时展示 - */
function formatTime(epochSecond?: number) {
  return formatDateTime(epochSecond ? epochSecond * 1000 : undefined, '-')
}

/** 初始化 */
onMounted(loadShadow)
</script>

<template>
  <ContentWrap>
    <!-- 顶部信息栏 -->
    <div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-4">
        <span class="text-sm text-gray-600"
          >版本号：<b>{{ shadow.version ?? 0 }}</b></span
        >
        <span class="text-sm text-gray-600">最后更新：{{ formatTime(shadow.shadowTime) }}</span>
        <span class="text-sm text-gray-600 flex items-center gap-2">
          影子开关：
          <ElSwitch
            v-model="shadowEnabled"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!canUpdate"
            :loading="statusUpdating"
            @change="handleStatusChange"
          />
        </span>
      </div>
      <div class="flex gap-2">
        <ElButton @click="loadShadow" :loading="loading">
          <Icon icon="ep:refresh" class="mr-1" />刷新
        </ElButton>
        <ElButton
          type="danger"
          plain
          @click="handleReset"
          :loading="resetting"
          v-hasPermi="['iot:device:shadow-update']"
        >
          重置影子
        </ElButton>
      </div>
    </div>

    <!-- 属性对比表 -->
    <ElTable
      :data="shadow.properties"
      :show-overflow-tooltip="true"
      :stripe="true"
      :row-class-name="({ row }) => (isDelta(row) ? 'shadow-delta-row' : '')"
      v-loading="loading"
    >
      <ElTableColumn align="center" label="标识符" prop="identifier" width="140" />
      <ElTableColumn align="center" label="名称" prop="name" width="120" />
      <ElTableColumn align="center" label="数据类型" prop="dataType" width="100" />
      <ElTableColumn align="center" label="期望值 (desired)" min-width="150">
        <template #default="{ row }">
          <span :class="{ 'text-orange-500 font-bold': isDelta(row) }">
            {{ formatValue(row.desiredValue) }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="上报值 (reported)" min-width="150">
        <template #default="{ row }">
          <span :class="{ 'text-orange-500 font-bold': isDelta(row) }">
            {{ formatValue(row.reportedValue) }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="期望更新时间" width="160">
        <template #default="{ row }">{{ formatTime(row.desiredTime) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="上报更新时间" width="160">
        <template #default="{ row }">{{ formatTime(row.reportedTime) }}</template>
      </ElTableColumn>
    </ElTable>

    <!-- 下发期望 -->
    <template v-if="canUpdate">
      <ElDivider content-position="left">下发期望状态</ElDivider>
      <ElTable :data="writableProperties" :show-overflow-tooltip="true" :stripe="true">
        <ElTableColumn align="center" label="标识符" prop="identifier" width="140" />
        <ElTableColumn align="center" label="名称" prop="name" width="120" />
        <ElTableColumn align="center" label="数据类型" prop="property.dataType" width="100" />
        <ElTableColumn align="center" label="期望值" min-width="200">
          <template #default="{ row }">
            <!-- 布尔、枚举：按物模型定义选择取值 -->
            <ElSelect
              v-if="getDesiredInputType(row) === 'select'"
              v-model="desiredForm[row.identifier]"
              placeholder="选择期望值"
              size="small"
              clearable
              class="!w-full"
            >
              <ElOption
                v-for="item in row.property?.dataSpecsList || []"
                :key="item.value"
                :label="`${item.name}（${item.value}）`"
                :value="item.value"
              />
            </ElSelect>
            <!-- 数值：int 取整，float / double 保留输入精度 -->
            <ElInputNumber
              v-else-if="getDesiredInputType(row) === 'number'"
              v-model="desiredForm[row.identifier]"
              :precision="row.property.dataType === IoTDataSpecsDataTypeEnum.INT ? 0 : undefined"
              :controls="false"
              placeholder="输入期望值"
              size="small"
              class="!w-full"
            />
            <!-- 时间：毫秒时间戳 -->
            <ElDatePicker
              v-else-if="getDesiredInputType(row) === 'date'"
              v-model="desiredForm[row.identifier]"
              type="datetime"
              value-format="x"
              placeholder="选择期望时间"
              size="small"
              class="!w-full"
            />
            <!-- 结构体、数组：输入 JSON -->
            <ElInput
              v-else-if="getDesiredInputType(row) === 'json'"
              v-model="desiredForm[row.identifier]"
              :placeholder="
                row.property.dataType === IoTDataSpecsDataTypeEnum.ARRAY
                  ? '输入 JSON 数组'
                  : '输入 JSON 对象'
              "
              size="small"
            />
            <!-- 文本等：输入字符串 -->
            <ElInput
              v-else
              v-model="desiredForm[row.identifier]"
              placeholder="输入期望值"
              size="small"
            />
          </template>
        </ElTableColumn>
      </ElTable>
      <div class="flex justify-end mt-4">
        <ElButton type="primary" @click="handleUpdateDesired" :loading="updating">
          下发期望状态
        </ElButton>
      </div>
    </template>

    <!-- 原始 JSON -->
    <ElCollapse class="mt-4">
      <ElCollapseItem title="原始影子文档 (JSON)" name="raw">
        <pre class="text-xs bg-gray-50 p-4 rounded overflow-auto max-h-96">{{ rawJson }}</pre>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>

<style scoped>
:deep(.shadow-delta-row) {
  background-color: var(--el-color-warning-light-9) !important;
}
</style>
