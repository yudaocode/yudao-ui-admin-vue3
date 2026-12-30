<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { SimpleFlowNode } from '../consts'
import { BpmDelayTimerTypeEnum, BpmNodeTypeEnum } from '@/utils/constants'

import { TIME_UNIT_TYPES, TimeUnitType, DELAY_TYPE } from '../consts'
import { useWatchNode, useDrawer, useNodeName } from '../node'
import { convertTimeUnit } from '../utils'
defineOptions({
  name: 'DelayTimerNodeConfig'
})
const props = defineProps<{
  flowNode: SimpleFlowNode
}>()
// 抽屉配置
const { settingVisible, closeDrawer, openDrawer } = useDrawer()
// 当前节点
const currentNode = useWatchNode(props)
// 节点名称
const { nodeName, showInput, clickIcon, blurEvent } = useNodeName(BpmNodeTypeEnum.DELAY_TIMER_NODE)
const formRef = ref<FormInstance>()
// 表单校验规则
const formRules = reactive({
  delayType: [{ required: true, message: '延迟时间不能为空', trigger: 'change' }],
  timeDuration: [{ required: true, message: '延迟时间不能为空', trigger: 'change' }],
  dateTime: [{ required: true, message: '延迟时间不能为空', trigger: 'change' }]
})
// 配置表单数据
const configForm = ref({
  delayType: BpmDelayTimerTypeEnum.FIXED_TIME_DURATION,
  timeDuration: 1,
  timeUnit: TimeUnitType.HOUR,
  dateTime: ''
})
/** 保存配置 */
async function saveConfig() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return false
  }
  const showText = getShowText()
  if (!showText) {
    return false
  }
  currentNode.value.name = nodeName.value!
  currentNode.value.showText = showText
  if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_TIME_DURATION) {
    currentNode.value.delaySetting = {
      delayType: configForm.value.delayType,
      delayTime: getIsoTimeDuration()
    }
  }
  if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_DATE_TIME) {
    currentNode.value.delaySetting = {
      delayType: configForm.value.delayType,
      delayTime: configForm.value.dateTime
    }
  }
  settingVisible.value = false
  return true
}

/** 生成延迟器的显示文本 */
function getShowText(): string {
  let showText = ''
  if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_TIME_DURATION) {
    showText = `延迟${configForm.value.timeDuration}${TIME_UNIT_TYPES.find((item) => item.value === configForm.value.timeUnit)?.label ?? ''}`
  }
  if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_DATE_TIME) {
    showText = `延迟至${configForm.value.dateTime.replace('T', ' ')}`
  }
  return showText
}

/** 生成 ISO 8601 延迟时长 */
function getIsoTimeDuration() {
  let strTimeDuration = 'P'
  if (configForm.value.timeUnit === TimeUnitType.MINUTE) {
    strTimeDuration += 'T' + configForm.value.timeDuration + 'M'
  }
  if (configForm.value.timeUnit === TimeUnitType.HOUR) {
    strTimeDuration += 'T' + configForm.value.timeDuration + 'H'
  }
  if (configForm.value.timeUnit === TimeUnitType.DAY) {
    strTimeDuration += configForm.value.timeDuration + 'D'
  }
  return strTimeDuration
}

/** 显示延迟器节点配置， 由父组件传过来 */
function showDelayTimerNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name
  if (node.delaySetting) {
    configForm.value.delayType = node.delaySetting.delayType
    // 固定时长
    if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_TIME_DURATION) {
      const strTimeDuration = node.delaySetting.delayTime
      let parseTime = strTimeDuration.match(/\d+/)?.[0] ?? ''
      let parseTimeUnit = strTimeDuration.slice(strTimeDuration.length - 1)
      configForm.value.timeDuration = parseInt(parseTime)
      configForm.value.timeUnit = convertTimeUnit(parseTimeUnit)
    }
    // 固定日期时间
    if (configForm.value.delayType === BpmDelayTimerTypeEnum.FIXED_DATE_TIME) {
      configForm.value.dateTime = node.delaySetting.delayTime
    }
  }
}

defineExpose({ openDrawer, showDelayTimerNodeConfig })
</script>

<template>
  <ElDrawer
    :append-to-body="true"
    v-model="settingVisible"
    :show-close="false"
    :size="550"
    :before-close="saveConfig"
  >
    <template #header>
      <div class="config-header">
        <input
          v-if="showInput"
          type="text"
          class="config-editable-input"
          @blur="blurEvent()"
          v-mountedFocus
          v-model="nodeName"
          :placeholder="nodeName"
        />
        <div v-else class="node-name">
          {{ nodeName }} <Icon class="ml-1" icon="ep:edit-pen" :size="16" @click="clickIcon()" />
        </div>
        <div class="divide-line"></div>
      </div>
    </template>
    <div>
      <ElForm ref="formRef" :model="configForm" label-position="top" :rules="formRules">
        <ElFormItem label="延迟时间" prop="delayType">
          <ElRadioGroup v-model="configForm.delayType">
            <ElRadioButton
              v-for="item in DELAY_TYPE"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="configForm.delayType === BpmDelayTimerTypeEnum.FIXED_TIME_DURATION">
          <ElFormItem prop="timeDuration">
            <ElInputNumber
              class="mr-2"
              :style="{ width: '100px' }"
              v-model="configForm.timeDuration"
              :min="1"
              controls-position="right"
            />
          </ElFormItem>
          <ElSelect v-model="configForm.timeUnit" class="mr-2" :style="{ width: '100px' }">
            <ElOption
              v-for="item in TIME_UNIT_TYPES"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
          <ElText>后进入下一节点</ElText>
        </ElFormItem>
        <ElFormItem
          v-if="configForm.delayType === BpmDelayTimerTypeEnum.FIXED_DATE_TIME"
          prop="dateTime"
        >
          <ElDatePicker
            class="mr-2"
            v-model="configForm.dateTime"
            type="datetime"
            placeholder="请选择日期和时间"
            value-format="YYYY-MM-DDTHH:mm:ss"
          />
          <ElText>后进入下一节点</ElText>
        </ElFormItem>
      </ElForm>
    </div>
    <template #footer>
      <ElDivider />
      <div>
        <ElButton type="primary" @click="saveConfig">确 定</ElButton>
        <ElButton @click="closeDrawer">取 消</ElButton>
      </div>
    </template>
  </ElDrawer>
</template>
