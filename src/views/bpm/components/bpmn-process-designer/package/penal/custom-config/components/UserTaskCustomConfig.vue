<!-- UserTask 自定义配置：
     1. 审批人与提交人为同一人时
     2. 审批人拒绝时
     3. 审批人为空时
     4. 操作按钮
     5. 字段权限
     6. 审批类型
     7. 是否需要签名
     8. 自动去重
-->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '@/api/system/user'

import type { ButtonSetting } from '@/views/bpm/components/simple-process-design/consts'
import {
  ASSIGN_START_USER_HANDLER_TYPES,
  NODE_AUTO_APPROVAL_TYPES,
  REJECT_HANDLER_TYPES,
  ASSIGN_EMPTY_HANDLER_TYPES,
  OPERATION_BUTTON_NAME,
  DEFAULT_BUTTON_SETTING,
  APPROVE_TYPE
} from '@/views/bpm/components/simple-process-design/consts'
import { getSimpleUserList } from '@/api/system/user'
import { useFormFieldsPermission } from '@/views/bpm/components/simple-process-design/node'
import FieldsPermissionSetting from '@/views/bpm/components/simple-process-design/nodes-config/components/fields-permission-setting.vue'
import {
  BpmModelFormType,
  BpmFieldPermissionType,
  BpmUserTaskApproveTypeEnum,
  BpmUserTaskAssignEmptyHandlerTypeEnum,
  BpmUserTaskRejectHandlerTypeEnum
} from '@/utils/constants'

import { getOtherExtensions } from '../../../utils'

type BpmnElement = {
  id: string
  type: string
  businessObject: Record<string, any>
  source?: BpmnElement
  target?: BpmnElement
}
type ReturnTask = Record<string, any> & {
  id: string
  name?: string
}

defineOptions({ name: 'ElementCustomConfig4UserTask' })
const props = defineProps({
  id: String,
  type: String
})
const prefix = inject<string>('prefix')

const assignStartUserHandlerTypeEl = ref() // 审批人与提交人为同一人时
const assignStartUserHandlerType = ref()

const autoApprovalType = ref<number | ''>('') // 自动去重类型，空串表示跟随流程设置

const rejectHandlerTypeEl = ref() // 审批人拒绝时
const rejectHandlerType = ref()
const returnNodeIdEl = ref()
const returnNodeId = ref()
const returnTaskList = ref<ReturnTask[]>([])

const assignEmptyHandlerTypeEl = ref() // 审批人为空时
const assignEmptyHandlerType = ref()
const assignEmptyUserIdsEl = ref()
const assignEmptyUserIds = ref<Array<string | number>>([])

const buttonsSettingEl = ref<any[]>([])
const { btnDisplayNameEdit, changeBtnDisplayName } = useButtonsSetting()

/** 结束编辑按钮名称，为空时恢复默认名称 */
function btnDisplayNameBlurEvent(index: number) {
  btnDisplayNameEdit.value[index] = false
  const buttonItem = buttonsSettingEl.value[index]
  buttonItem.displayName = buttonItem.displayName || OPERATION_BUTTON_NAME.get(buttonItem.id)!
  updateElementExtensions()
}

const fieldsPermissionEl = ref<any[]>([])
const { formType, fieldsPermissionConfig, getNodeConfigFormFields, getFieldsPermission } =
  useFormFieldsPermission(BpmFieldPermissionType.READ)

const approveType = ref({ value: BpmUserTaskApproveTypeEnum.USER })

const signEnable = ref({ value: false })

const reasonRequire = ref({ value: false })

const elExtensionElements = ref()
const bpmnElement = ref()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances
}

/** 加载用户任务的自定义配置 */
function resetCustomConfigList() {
  bpmnElement.value = bpmnInstances().bpmnElement

  // 获取可回退的列表
  returnTaskList.value = findAllPredecessorsExcludingStart(
    bpmnElement.value.id,
    bpmnInstances().modeler
  )
  // 获取元素扩展属性 或者 创建扩展属性
  elExtensionElements.value =
    bpmnElement.value.businessObject?.extensionElements ??
    bpmnInstances().moddle.create('bpmn:ExtensionElements', { values: [] })

  // 审批类型
  approveType.value =
    elExtensionElements.value.values?.filter((ex) => ex.$type === `${prefix}:ApproveType`)?.[0] ||
    bpmnInstances().moddle.create(`${prefix}:ApproveType`, {
      value: BpmUserTaskApproveTypeEnum.USER
    })

  // 审批人与提交人为同一人时
  assignStartUserHandlerTypeEl.value =
    elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:AssignStartUserHandlerType`
    )?.[0] || bpmnInstances().moddle.create(`${prefix}:AssignStartUserHandlerType`, { value: 1 })
  assignStartUserHandlerType.value = assignStartUserHandlerTypeEl.value.value

  // 自动去重
  autoApprovalType.value =
    elExtensionElements.value.values?.find((ex) => ex.$type === `${prefix}:AutoApprovalType`)
      ?.value ?? ''

  // 审批人拒绝时
  rejectHandlerTypeEl.value =
    elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:RejectHandlerType`
    )?.[0] || bpmnInstances().moddle.create(`${prefix}:RejectHandlerType`, { value: 1 })
  rejectHandlerType.value = rejectHandlerTypeEl.value.value
  returnNodeIdEl.value =
    elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:RejectReturnTaskId`
    )?.[0] || bpmnInstances().moddle.create(`${prefix}:RejectReturnTaskId`, { value: '' })
  returnNodeId.value = returnNodeIdEl.value.value

  // 审批人为空时
  assignEmptyHandlerTypeEl.value =
    elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:AssignEmptyHandlerType`
    )?.[0] || bpmnInstances().moddle.create(`${prefix}:AssignEmptyHandlerType`, { value: 1 })
  assignEmptyHandlerType.value = assignEmptyHandlerTypeEl.value.value
  assignEmptyUserIdsEl.value =
    elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:AssignEmptyUserIds`
    )?.[0] || bpmnInstances().moddle.create(`${prefix}:AssignEmptyUserIds`, { value: '' })
  assignEmptyUserIds.value = assignEmptyUserIdsEl.value.value?.split(',').map((item) => {
    // 如果数字超出了最大安全整数范围，则将其作为字符串处理
    let num = Number(item)
    return num >= Number.MAX_SAFE_INTEGER || num <= -Number.MAX_SAFE_INTEGER ? item : num
  })

  // 操作按钮
  buttonsSettingEl.value = elExtensionElements.value.values?.filter(
    (ex) => ex.$type === `${prefix}:ButtonsSetting`
  )
  if (buttonsSettingEl.value.length === 0) {
    DEFAULT_BUTTON_SETTING.forEach((item) => {
      buttonsSettingEl.value.push(
        bpmnInstances().moddle.create(`${prefix}:ButtonsSetting`, {
          'flowable:id': item.id,
          'flowable:displayName': item.displayName,
          'flowable:enable': item.enable
        })
      )
    })
  }

  // 字段权限
  if (formType.value === BpmModelFormType.NORMAL) {
    const fieldsPermissionList = elExtensionElements.value.values?.filter(
      (ex) => ex.$type === `${prefix}:FieldsPermission`
    )
    getNodeConfigFormFields(fieldsPermissionList)
    setFieldsPermissionEl()
  }

  // 是否需要签名
  signEnable.value =
    elExtensionElements.value.values?.filter((ex) => ex.$type === `${prefix}:SignEnable`)?.[0] ||
    bpmnInstances().moddle.create(`${prefix}:SignEnable`, { value: false })

  // 审批意见
  reasonRequire.value =
    elExtensionElements.value.values?.filter((ex) => ex.$type === `${prefix}:ReasonRequire`)?.[0] ||
    bpmnInstances().moddle.create(`${prefix}:ReasonRequire`, { value: false })

  // 更新元素扩展属性，避免后续报错
  updateElementExtensions()
}

/** 更新审批人与发起人相同时的处理方式 */
function updateAssignStartUserHandlerType() {
  assignStartUserHandlerTypeEl.value.value = assignStartUserHandlerType.value

  updateElementExtensions()
}

/** 更新审批拒绝时的处理方式 */
function updateRejectHandlerType() {
  rejectHandlerTypeEl.value.value = rejectHandlerType.value

  returnNodeId.value = returnTaskList.value[0].id
  returnNodeIdEl.value.value = returnNodeId.value

  updateElementExtensions()
}

/** 更新驳回的目标节点 */
function updateReturnNodeId() {
  returnNodeIdEl.value.value = returnNodeId.value

  updateElementExtensions()
}

/** 更新审批人为空时的处理方式 */
function updateAssignEmptyHandlerType() {
  assignEmptyHandlerTypeEl.value.value = assignEmptyHandlerType.value

  updateElementExtensions()
}

/** 更新审批人为空时的指定人员 */
function updateAssignEmptyUserIds() {
  assignEmptyUserIdsEl.value.value = assignEmptyUserIds.value.toString()

  updateElementExtensions()
}

/** 字段权限：子表单的子字段，仅保存单独设置的权限 */
function setFieldsPermissionEl() {
  fieldsPermissionEl.value = getFieldsPermission().map((item) =>
    bpmnInstances().moddle.create(`${prefix}:FieldsPermission`, item)
  )
}

/** 更新表单字段权限 */
function updateFieldsPermission() {
  setFieldsPermissionEl()
  updateElementExtensions()
}

/** 更新元素扩展属性 */
function updateElementExtensions() {
  // 保留不由当前面板维护的扩展元素
  const otherExtensions = getOtherExtensions(bpmnElement.value, [
    `${prefix}:AssignStartUserHandlerType`,
    `${prefix}:AutoApprovalType`,
    `${prefix}:RejectHandlerType`,
    `${prefix}:RejectReturnTaskId`,
    `${prefix}:AssignEmptyHandlerType`,
    `${prefix}:AssignEmptyUserIds`,
    `${prefix}:ButtonsSetting`,
    `${prefix}:FieldsPermission`,
    `${prefix}:ApproveType`,
    `${prefix}:SignEnable`,
    `${prefix}:ReasonRequire`
  ])
  // 跟随流程设置时不写入元素，0 表示不自动通过，需要写入
  const autoApprovalTypeEls =
    autoApprovalType.value === ''
      ? []
      : [
          bpmnInstances().moddle.create(`${prefix}:AutoApprovalType`, {
            value: autoApprovalType.value
          })
        ]
  const extensions = bpmnInstances().moddle.create('bpmn:ExtensionElements', {
    values: [
      ...otherExtensions,
      assignStartUserHandlerTypeEl.value,
      ...autoApprovalTypeEls,
      rejectHandlerTypeEl.value,
      returnNodeIdEl.value,
      assignEmptyHandlerTypeEl.value,
      assignEmptyUserIdsEl.value,
      approveType.value,
      ...buttonsSettingEl.value,
      ...fieldsPermissionEl.value,
      signEnable.value,
      reasonRequire.value
    ]
  })
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    extensionElements: extensions
  })
}

watch(
  () => props.id,
  (val) => {
    val &&
      val.length &&
      nextTick(() => {
        resetCustomConfigList()
      })
  },
  { immediate: true }
)

/** 查找除开始事件外的所有前置节点 */
function findAllPredecessorsExcludingStart(elementId: string, modeler: any) {
  const elementRegistry = modeler.get('elementRegistry')
  const allConnections = elementRegistry.filter(
    (element: BpmnElement) => element.type === 'bpmn:SequenceFlow'
  )
  const predecessors = new Set<Record<string, any>>() // 使用 Set 来避免重复节点
  const visited = new Set<BpmnElement>() // 用于记录已访问的节点

  /** 判断是否为开始事件节点 */
  function isStartEvent(element: BpmnElement) {
    return element.type === 'bpmn:StartEvent'
  }

  function findPredecessorsRecursively(element: BpmnElement) {
    // 如果该节点已经访问过，直接返回，避免循环
    if (visited.has(element)) {
      return
    }

    // 标记当前节点为已访问
    visited.add(element)

    // 获取与当前节点相连的所有连接
    const incomingConnections = allConnections.filter(
      (connection: BpmnElement) => connection.target === element
    )

    incomingConnections.forEach((connection: BpmnElement) => {
      const source = connection.source // 获取前置节点
      if (!source) {
        return
      }

      // 只添加不是开始事件的前置节点
      if (!isStartEvent(source)) {
        predecessors.add(source.businessObject)
        // 递归查找前置节点
        findPredecessorsRecursively(source)
      }
    })
  }

  const targetElement = elementRegistry.get(elementId)
  if (targetElement) {
    findPredecessorsRecursively(targetElement)
  }

  return Array.from(predecessors) as ReturnTask[] // 返回前置节点数组
}

/** 操作按钮设置 */
function useButtonsSetting() {
  const buttonsSetting = ref<ButtonSetting[]>()
  const btnDisplayNameEdit = ref<boolean[]>([])
  const changeBtnDisplayName = (index: number) => {
    btnDisplayNameEdit.value[index] = true
  }
  return {
    buttonsSetting,
    btnDisplayNameEdit,
    changeBtnDisplayName
  }
}

// DONE @lesan：这个页面，有一些 idea 红色报错，咱要不要 fix 下！

const userOptions = ref<UserSimpleRespVO[]>([])

/** 初始化 */
onMounted(async () => {
  // 获得用户列表
  userOptions.value = await getSimpleUserList()
})
</script>

<template>
  <div>
    <ElDivider content-position="left">审批类型</ElDivider>
    <ElFormItem prop="approveType">
      <ElRadioGroup v-model="approveType.value">
        <ElRadio
          v-for="(item, index) in APPROVE_TYPE"
          :key="index"
          :value="item.value"
          :label="item.value"
        >
          {{ item.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>

    <ElDivider content-position="left">审批人拒绝时</ElDivider>
    <ElFormItem prop="rejectHandlerType">
      <ElRadioGroup
        v-model="rejectHandlerType"
        :disabled="returnTaskList.length === 0"
        @change="updateRejectHandlerType"
      >
        <div class="flex-col">
          <div v-for="(item, index) in REJECT_HANDLER_TYPES" :key="index">
            <ElRadio :key="item.value" :value="item.value" :label="item.label" />
          </div>
        </div>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem
      v-if="rejectHandlerType == BpmUserTaskRejectHandlerTypeEnum.RETURN_USER_TASK"
      label="驳回节点"
      prop="returnNodeId"
    >
      <ElSelect v-model="returnNodeId" clearable style="width: 100%" @change="updateReturnNodeId">
        <ElOption
          v-for="item in returnTaskList"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </ElSelect>
    </ElFormItem>

    <ElDivider content-position="left">审批人为空时</ElDivider>
    <ElFormItem prop="assignEmptyHandlerType">
      <ElRadioGroup v-model="assignEmptyHandlerType" @change="updateAssignEmptyHandlerType">
        <div class="flex-col">
          <div v-for="(item, index) in ASSIGN_EMPTY_HANDLER_TYPES" :key="index">
            <ElRadio :key="item.value" :value="item.value" :label="item.label" />
          </div>
        </div>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem
      v-if="assignEmptyHandlerType == BpmUserTaskAssignEmptyHandlerTypeEnum.ASSIGN_USER"
      label="指定用户"
      prop="assignEmptyHandlerUserIds"
      span="24"
    >
      <ElSelect
        v-model="assignEmptyUserIds"
        clearable
        multiple
        style="width: 100%"
        @change="updateAssignEmptyUserIds"
      >
        <ElOption
          v-for="item in userOptions"
          :key="item.id"
          :label="item.nickname"
          :value="item.id"
        />
      </ElSelect>
    </ElFormItem>

    <ElDivider content-position="left">审批人与提交人为同一人时</ElDivider>
    <ElRadioGroup v-model="assignStartUserHandlerType" @change="updateAssignStartUserHandlerType">
      <div class="flex-col">
        <div v-for="(item, index) in ASSIGN_START_USER_HANDLER_TYPES" :key="index">
          <ElRadio :key="item.value" :value="item.value" :label="item.label" />
        </div>
      </div>
    </ElRadioGroup>

    <ElDivider content-position="left">自动去重</ElDivider>
    <ElRadioGroup v-model="autoApprovalType" @change="updateElementExtensions">
      <div class="flex-col">
        <div v-for="item in NODE_AUTO_APPROVAL_TYPES" :key="item.value">
          <ElRadio :value="item.value" :label="item.label" />
        </div>
      </div>
    </ElRadioGroup>
    <div class="text-12px text-gray-500">仅对当前节点生效</div>

    <ElDivider content-position="left">操作按钮</ElDivider>
    <div class="button-setting-pane">
      <div class="button-setting-title">
        <div class="button-title-label">操作按钮</div>
        <div class="pl-4 button-title-label">显示名称</div>
        <div class="button-title-label">启用</div>
      </div>
      <div class="button-setting-item" v-for="(item, index) in buttonsSettingEl" :key="index">
        <div class="button-setting-item-label"> {{ OPERATION_BUTTON_NAME.get(item.id) }} </div>
        <div class="button-setting-item-label">
          <input
            type="text"
            class="editable-title-input"
            @blur="btnDisplayNameBlurEvent(index)"
            v-mountedFocus
            v-model="item.displayName"
            :placeholder="item.displayName"
            v-if="btnDisplayNameEdit[index]"
          />
          <ElButton v-else text @click="changeBtnDisplayName(index)">
            {{ item.displayName }} &nbsp;<Icon icon="ep:edit" />
          </ElButton>
        </div>
        <div class="button-setting-item-label">
          <ElSwitch v-model="item.enable" @change="updateElementExtensions" />
        </div>
      </div>
    </div>

    <ElDivider content-position="left">字段权限</ElDivider>
    <FieldsPermissionSetting
      v-if="formType === BpmModelFormType.NORMAL"
      v-model="fieldsPermissionConfig"
      @change="updateFieldsPermission"
    />

    <ElDivider content-position="left">是否需要签名</ElDivider>
    <ElFormItem prop="signEnable">
      <ElSwitch
        v-model="signEnable.value"
        active-text="是"
        inactive-text="否"
        @change="updateElementExtensions"
      />
    </ElFormItem>

    <ElDivider content-position="left">审批意见</ElDivider>
    <ElFormItem prop="reasonRequire">
      <ElSwitch
        v-model="reasonRequire.value"
        active-text="必填"
        inactive-text="非必填"
        @change="updateElementExtensions"
      />
    </ElFormItem>
  </div>
</template>

<style lang="scss" scoped>
.button-setting-pane {
  display: flex;
  margin-top: 8px;
  font-size: 14px;
  flex-direction: column;

  .button-setting-desc {
    padding-right: 8px;
    margin-bottom: 16px;
    font-size: 16px;
    font-weight: 700;
  }

  .button-setting-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 45px;
    padding-left: 12px;
    background-color: #f8fafc0a;
    border: 1px solid #1f38581a;

    & > :first-child {
      width: 100px !important;
      text-align: left !important;
    }

    & > :last-child {
      text-align: center !important;
    }

    .button-title-label {
      width: 150px;
      font-size: 13px;
      font-weight: 700;
      color: #000;
      text-align: left;
    }
  }

  .button-setting-item {
    align-items: center;
    display: flex;
    justify-content: space-between;
    height: 38px;
    padding-left: 12px;
    border: 1px solid #1f38581a;
    border-top: 0;

    & > :first-child {
      width: 100px !important;
    }

    & > :last-child {
      text-align: center !important;
    }

    .button-setting-item-label {
      width: 150px;
      overflow: hidden;
      text-align: left;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .editable-title-input {
      height: 24px;
      max-width: 130px;
      margin-left: 4px;
      line-height: 24px;
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      transition: all 0.3s;

      &:focus {
        border-color: #40a9ff;
        outline: 0;
        box-shadow: 0 0 0 2px rgb(24 144 255 / 20%);
      }
    }
  }
}
</style>
