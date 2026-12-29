<script setup lang="ts">
import type { UserTaskFormType } from '../node'
import type { BpmProcessExpressionRespVO } from '@/api/bpm/process-expression'
import type { FormInstance } from 'element-plus'

import type { SimpleFlowNode, ButtonSetting } from '../consts'
import {
  BpmCandidateStrategyEnum,
  BpmFieldPermissionType,
  BpmNodeTypeEnum,
  BpmReturnApproveModeEnum,
  BpmUserTaskApproveMethodEnum,
  BpmUserTaskApproveTypeEnum,
  BpmUserTaskAssignEmptyHandlerTypeEnum,
  BpmUserTaskRejectHandlerTypeEnum,
  BpmUserTaskTimeoutHandlerTypeEnum,
  ProcessVariableEnum
} from '@/utils/constants'
import { defaultProps } from '@/utils/tree'
import { cloneDeep } from '@/utils'
import ProcessExpressionDialog from '@/views/bpm/components/bpmn-process-designer/package/penal/task/task-components/ProcessExpressionDialog.vue'

import {
  APPROVE_TYPE,
  APPROVE_METHODS,
  TimeUnitType,
  TIMEOUT_HANDLER_TYPES,
  SIMPLE_TIMEOUT_HANDLER_TYPES,
  TIME_UNIT_TYPES,
  REJECT_HANDLER_TYPES,
  RETURN_APPROVE_MODES,
  DEFAULT_BUTTON_SETTING,
  OPERATION_BUTTON_NAME,
  MULTI_LEVEL_DEPT,
  CANDIDATE_STRATEGY,
  ASSIGN_START_USER_HANDLER_TYPES,
  ASSIGN_EMPTY_HANDLER_TYPES,
  NODE_AUTO_APPROVAL_TYPES,
  TRANSACTOR_DEFAULT_BUTTON_SETTING
} from '../consts'
import { useWatchNode, useNodeName, useFormFieldsPermission, useNodeForm, useDrawer } from '../node'
import { convertTimeUnit, getApproveTypeText } from '../utils'
import FieldsPermissionSetting from './components/fields-permission-setting.vue'
import UserTaskListener from './components/user-task-listener.vue'
defineOptions({
  name: 'UserTaskNodeConfig'
})
const props = defineProps<{
  flowNode: SimpleFlowNode
}>()
const emits = defineEmits<{
  'find:returnTaskNodes': [nodeList: SimpleFlowNode[]]
}>()
const deptLevelLabel = computed(() => {
  let label = '部门负责人来源'
  if (configForm.value.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER) {
    label = label + '(指定部门向上)'
  } else if (configForm.value.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER) {
    label = label + '(表单内部门向上)'
  } else {
    label = label + '(发起人部门向上)'
  }
  return label
})
const currentNode = useWatchNode(props) // 监控节点的变化
const processNodeTree = inject<Ref<SimpleFlowNode | undefined>>('processNodeTree', ref()) // 整个流程的节点树，用于选择超时自动跳转的节点
const { settingVisible, closeDrawer, openDrawer } = useDrawer()
const { nodeName, showInput, clickIcon, blurEvent } = useNodeName(BpmNodeTypeEnum.USER_TASK_NODE)
const activeTabName = ref('user')
// 表单字段权限设置
const {
  formType,
  fieldsPermissionConfig,
  formFieldOptions,
  getNodeConfigFormFields,
  getFieldsPermission
} = useFormFieldsPermission(BpmFieldPermissionType.READ)
const userFieldOnFormOptions = computed(() => {
  // 固定添加发起人 ID 字段
  formFieldOptions.unshift({
    field: ProcessVariableEnum.START_USER_ID,
    title: '发起人',
    type: 'UserSelect',
    required: true
  })
  return formFieldOptions.filter((item) => item.type === 'UserSelect')
}) // 表单内用户字段选项, 必须是必填和用户选择器
const deptFieldOnFormOptions = computed(() =>
  formFieldOptions.filter((item) => item.type === 'DeptSelect')
) // 表单内部门字段选项, 必须是必填和部门选择器
const { buttonsSetting, btnDisplayNameEdit, changeBtnDisplayName, btnDisplayNameBlurEvent } =
  useButtonsSetting()
const approveType = ref(BpmUserTaskApproveTypeEnum.USER)
const formRef = ref<FormInstance>()
const formRules = reactive({
  candidateStrategy: [{ required: true, message: '审批人设置不能为空', trigger: 'change' }],
  userIds: [{ required: true, message: '用户不能为空', trigger: 'change' }],
  roleIds: [{ required: true, message: '角色不能为空', trigger: 'change' }],
  deptIds: [{ required: true, message: '部门不能为空', trigger: 'change' }],
  userGroups: [{ required: true, message: '用户组不能为空', trigger: 'change' }],
  formUser: [{ required: true, message: '表单内用户字段不能为空', trigger: 'change' }],
  formDept: [{ required: true, message: '表单内部门字段不能为空', trigger: 'change' }],
  postIds: [{ required: true, message: '岗位不能为空', trigger: 'change' }],
  expression: [{ required: true, message: '流程表达式不能为空', trigger: 'blur' }],
  approveMethod: [{ required: true, message: '多人审批方式不能为空', trigger: 'change' }],
  approveRatio: [{ required: true, message: '通过比例不能为空', trigger: 'blur' }],
  returnNodeId: [{ required: true, message: '驳回节点不能为空', trigger: 'change' }],
  timeoutHandlerEnable: [{ required: true }],
  timeoutHandlerType: [{ required: true }],
  timeoutJumpNodeId: [
    { required: true, message: '跳转节点不能为空', trigger: 'change' },
    {
      validator: () => {
        if (
          configForm.value.timeoutHandlerType === BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP &&
          !timeoutJumpSupported.value
        ) {
          return Promise.reject(new Error('当前节点位于并行分支、包容分支内，不支持自动跳转'))
        }
        return Promise.resolve()
      },
      trigger: 'change'
    }
  ],
  timeDuration: [{ required: true, message: '超时时间不能为空', trigger: 'blur' }],
  maxRemindCount: [{ required: true, message: '提醒次数不能为空', trigger: 'blur' }],
  assignEmptyHandlerType: [{ required: true }],
  assignEmptyHandlerUserIds: [{ required: true, message: '用户不能为空', trigger: 'change' }],
  assignStartUserHandlerType: [{ required: true }]
})

const {
  configForm: tempConfigForm,
  roleOptions,
  postOptions,
  userOptions,
  userGroupOptions,
  deptTreeOptions,
  handleCandidateParam,
  parseCandidateParam,
  getShowText
} = useNodeForm(currentNode.value.type)
const configForm = tempConfigForm as Ref<UserTaskFormType>

/** 改变审批人设置策略 */
function changeCandidateStrategy() {
  configForm.value.userIds = []
  configForm.value.deptIds = []
  configForm.value.roleIds = []
  configForm.value.postIds = []
  configForm.value.userGroups = []
  configForm.value.deptLevel = 1
  configForm.value.formUser = ''
  configForm.value.formDept = ''
  configForm.value.approveMethod = BpmUserTaskApproveMethodEnum.SEQUENTIAL_APPROVE
}

/** 审批方式改变 */
function approveMethodChanged() {
  configForm.value.rejectHandlerType = BpmUserTaskRejectHandlerTypeEnum.FINISH_PROCESS
  if (configForm.value.approveMethod === BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO) {
    configForm.value.approveRatio = 100
  }
  formRef.value?.clearValidate('approveRatio')
}
const returnTaskList = ref<SimpleFlowNode[]>([]) // 审批拒绝 可退回的节点
// 审批人超时未处理设置
const {
  timeoutHandlerChange,
  cTimeoutType,
  timeoutHandlerTypeChanged,
  timeUnit,
  timeUnitChange,
  isoTimeDuration,
  cTimeoutMaxRemindCount,
  timeoutHandlerTypes,
  timeoutJumpNodeList,
  timeoutJumpSupported,
  loadTimeoutJumpNodes,
  cTimeoutJumpNodeId
} = useTimeoutHandler()

const userTaskListenerRef = ref<InstanceType<typeof UserTaskListener>>()

const processExpressionDialogRef = ref<InstanceType<typeof ProcessExpressionDialog>>()
/** 选择已保存的流程表达式 */
function selectProcessExpression(expression: BpmProcessExpressionRespVO) {
  configForm.value.expression = expression.expression
}

const nodeTypeName = computed(() =>
  currentNode.value.type === BpmNodeTypeEnum.TRANSACTOR_NODE ? '办理' : '审批'
)

/** 保存配置 */
async function saveConfig() {
  // activeTabName.value = 'user'
  // 设置审批节点名称
  currentNode.value.name = nodeName.value!
  // 设置审批类型
  currentNode.value.approveType = approveType.value
  // 如果不是人工审批。返回
  if (approveType.value !== BpmUserTaskApproveTypeEnum.USER) {
    // 自动跳转仅对人工审批生效，切换为自动通过/拒绝时清除；原有的提醒/同意/拒绝配置保持不变
    if (currentNode.value.timeoutHandler?.type === BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP) {
      currentNode.value.timeoutHandler = { enable: false }
    }
    currentNode.value.showText = getApproveTypeText(approveType.value)
    settingVisible.value = false
    return true
  }

  const valid =
    (await formRef.value?.validate(() => undefined)) &&
    (await userTaskListenerRef.value?.validate())
  if (!valid) {
    return false
  }
  const showText = getShowText()
  if (!showText) {
    return false
  }

  currentNode.value.candidateStrategy = configForm.value.candidateStrategy
  // 处理 candidateParam 参数
  currentNode.value.candidateParam = handleCandidateParam()
  // 设置审批方式
  currentNode.value.approveMethod = configForm.value.approveMethod
  if (configForm.value.approveMethod === BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO) {
    currentNode.value.approveRatio = configForm.value.approveRatio
  }
  // 设置拒绝处理
  currentNode.value.rejectHandler = {
    type: configForm.value.rejectHandlerType!,
    returnNodeId: configForm.value.returnNodeId
  }
  currentNode.value.returnApproveMode =
    configForm.value.returnApproveMode ?? BpmReturnApproveModeEnum.RESTART
  // 设置超时处理
  currentNode.value.timeoutHandler = {
    enable: configForm.value.timeoutHandlerEnable!,
    type: cTimeoutType.value,
    timeDuration: isoTimeDuration.value,
    maxRemindCount: cTimeoutMaxRemindCount.value,
    jumpNodeId: cTimeoutJumpNodeId.value
  }
  // 设置审批人为空时
  currentNode.value.assignEmptyHandler = {
    type: configForm.value.assignEmptyHandlerType!,
    userIds:
      configForm.value.assignEmptyHandlerType === BpmUserTaskAssignEmptyHandlerTypeEnum.ASSIGN_USER
        ? configForm.value.assignEmptyHandlerUserIds
        : undefined
  }
  // 设置审批人与发起人相同时
  currentNode.value.assignStartUserHandlerType = configForm.value.assignStartUserHandlerType
  // 设置自动去重：跟随流程时删除字段，0 表示不自动通过，需要保留
  if (typeof configForm.value.autoApprovalType === 'number') {
    currentNode.value.autoApprovalType = configForm.value.autoApprovalType
  } else {
    delete currentNode.value.autoApprovalType
  }
  // 设置表单权限
  currentNode.value.fieldsPermission = getFieldsPermission()
  // 设置按钮权限
  currentNode.value.buttonsSetting = buttonsSetting.value
  // 创建任务监听器
  currentNode.value.taskCreateListener = {
    enable: configForm.value.taskCreateListenerEnable ?? false,
    path: configForm.value.taskCreateListenerPath,
    header: configForm.value.taskCreateListener?.header,
    body: configForm.value.taskCreateListener?.body
  }
  // 指派任务监听器
  currentNode.value.taskAssignListener = {
    enable: configForm.value.taskAssignListenerEnable ?? false,
    path: configForm.value.taskAssignListenerPath,
    header: configForm.value.taskAssignListener?.header,
    body: configForm.value.taskAssignListener?.body
  }
  // 完成任务监听器
  currentNode.value.taskCompleteListener = {
    enable: configForm.value.taskCompleteListenerEnable ?? false,
    path: configForm.value.taskCompleteListenerPath,
    header: configForm.value.taskCompleteListener?.header,
    body: configForm.value.taskCompleteListener?.body
  }
  // 签名
  currentNode.value.signEnable = configForm.value.signEnable
  // 审批意见
  currentNode.value.reasonRequire = configForm.value.reasonRequire
  // 跳过表达式
  currentNode.value.skipExpression = configForm.value.skipExpression

  currentNode.value.showText = showText
  settingVisible.value = false
  return true
}

/** 显示审批节点配置， 由父组件传过来 */
function showUserTaskNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name
  // 1 审批类型
  approveType.value = node.approveType ? node.approveType : BpmUserTaskApproveTypeEnum.USER
  // 1.1 设置审批超时处理：先于非人工审批的提前返回，从节点回填，避免取消的草稿在切换为人工审批后复活
  configForm.value.timeoutHandlerEnable = node.timeoutHandler?.enable
  if (node.timeoutHandler?.enable && node.timeoutHandler?.timeDuration) {
    const strTimeDuration = node.timeoutHandler.timeDuration
    let parseTime = strTimeDuration.match(/\d+/)?.[0] ?? ''
    let parseTimeUnit = strTimeDuration.slice(strTimeDuration.length - 1)
    configForm.value.timeDuration = parseInt(parseTime)
    timeUnit.value = convertTimeUnit(parseTimeUnit)
  }
  configForm.value.timeoutHandlerType = node.timeoutHandler?.type
  configForm.value.maxRemindCount = node.timeoutHandler?.maxRemindCount
  configForm.value.timeoutJumpNodeId = node.timeoutHandler?.jumpNodeId
  loadTimeoutJumpNodes()
  // 1.2 设置自动去重：同样先于提前返回，避免切换为人工审批后丢失已有配置
  configForm.value.autoApprovalType = node.autoApprovalType ?? ''
  // 如果审批类型不是人工审批返回
  if (approveType.value !== BpmUserTaskApproveTypeEnum.USER) {
    return
  }

  //2.1 审批人设置
  configForm.value.candidateStrategy = node.candidateStrategy!
  // 解析候选人参数
  parseCandidateParam(node.candidateStrategy!, node?.candidateParam)
  // 2.2 设置审批方式
  configForm.value.approveMethod = node.approveMethod!
  if (node.approveMethod == BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO) {
    configForm.value.approveRatio = node.approveRatio!
  }
  // 2.3 设置审批拒绝处理
  configForm.value.rejectHandlerType = node.rejectHandler?.type
  configForm.value.returnApproveMode = node.returnApproveMode ?? BpmReturnApproveModeEnum.RESTART
  configForm.value.returnNodeId = node.rejectHandler?.returnNodeId
  const matchNodeList = []
  emits('find:returnTaskNodes', matchNodeList)
  returnTaskList.value = matchNodeList
  // 2.5 设置审批人为空时
  configForm.value.assignEmptyHandlerType = node.assignEmptyHandler?.type
  configForm.value.assignEmptyHandlerUserIds = node.assignEmptyHandler?.userIds
  // 2.6 设置用户任务的审批人与发起人相同时
  configForm.value.assignStartUserHandlerType = node.assignStartUserHandlerType
  // 3. 操作按钮设置
  buttonsSetting.value =
    cloneDeep(node.buttonsSetting) ||
    (node.type === BpmNodeTypeEnum.TRANSACTOR_NODE
      ? TRANSACTOR_DEFAULT_BUTTON_SETTING
      : DEFAULT_BUTTON_SETTING)
  // 4. 表单字段权限配置
  getNodeConfigFormFields(node.fieldsPermission)
  // 5. 监听器
  // 5.1 创建任务
  configForm.value.taskCreateListenerEnable = node.taskCreateListener?.enable
  configForm.value.taskCreateListenerPath = node.taskCreateListener?.path
  configForm.value.taskCreateListener = {
    header: node.taskCreateListener?.header ?? [],
    body: node.taskCreateListener?.body ?? []
  }
  // 5.2 指派任务
  configForm.value.taskAssignListenerEnable = node.taskAssignListener?.enable
  configForm.value.taskAssignListenerPath = node.taskAssignListener?.path
  configForm.value.taskAssignListener = {
    header: node.taskAssignListener?.header ?? [],
    body: node.taskAssignListener?.body ?? []
  }
  // 5.3 完成任务
  configForm.value.taskCompleteListenerEnable = node.taskCompleteListener?.enable
  configForm.value.taskCompleteListenerPath = node.taskCompleteListener?.path
  configForm.value.taskCompleteListener = {
    header: node.taskCompleteListener?.header ?? [],
    body: node.taskCompleteListener?.body ?? []
  }
  // 6. 签名
  configForm.value.signEnable = node?.signEnable ?? false
  // 7. 审批意见
  configForm.value.reasonRequire = node?.reasonRequire ?? false
  // 8. 跳过表达式
  configForm.value.skipExpression = node?.skipExpression ?? ''
}

/** 操作按钮设置 */
function useButtonsSetting() {
  const buttonsSetting = ref<ButtonSetting[]>()
  const btnDisplayNameEdit = ref<boolean[]>([])
  function changeBtnDisplayName(index: number) {
    btnDisplayNameEdit.value[index] = true
  }
  const btnDisplayNameBlurEvent = (index: number) => {
    btnDisplayNameEdit.value[index] = false
    const buttonItem = buttonsSetting.value![index]
    buttonItem.displayName = buttonItem.displayName || OPERATION_BUTTON_NAME.get(buttonItem.id)!
  }
  return {
    buttonsSetting,
    btnDisplayNameEdit,
    changeBtnDisplayName,
    btnDisplayNameBlurEvent
  }
}

/** 审批人超时未处理配置 */
function useTimeoutHandler() {
  const timeUnit = ref(TimeUnitType.HOUR)

  /** 超时开关改变 */
  const timeoutHandlerChange = () => {
    if (configForm.value.timeoutHandlerEnable) {
      timeUnit.value = 2
      configForm.value.timeDuration = 6
      configForm.value.timeoutHandlerType = 1
      configForm.value.maxRemindCount = 1
    }
  }
  const cTimeoutType = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined
    }
    return configForm.value.timeoutHandlerType
  }) // 超时执行的动作

  /** 超时处理动作改变 */
  const timeoutHandlerTypeChanged = () => {
    if (configForm.value.timeoutHandlerType === BpmUserTaskTimeoutHandlerTypeEnum.REMINDER) {
      configForm.value.maxRemindCount = 1 // 超时提醒次数，默认为1
    }
  }

  /** 时间单位改变 */
  const timeUnitChange = () => {
    // 分钟，默认是 60 分钟
    if (timeUnit.value === TimeUnitType.MINUTE) {
      configForm.value.timeDuration = 60
    }
    // 小时，默认是 6 个小时
    if (timeUnit.value === TimeUnitType.HOUR) {
      configForm.value.timeDuration = 6
    }
    // 天， 默认 1天
    if (timeUnit.value === TimeUnitType.DAY) {
      configForm.value.timeDuration = 1
    }
  }
  const isoTimeDuration = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined
    }
    let strTimeDuration = 'P'
    if (timeUnit.value === TimeUnitType.MINUTE) {
      strTimeDuration += 'T' + configForm.value.timeDuration + 'M'
    }
    if (timeUnit.value === TimeUnitType.HOUR) {
      strTimeDuration += 'T' + configForm.value.timeDuration + 'H'
    }
    if (timeUnit.value === TimeUnitType.DAY) {
      strTimeDuration += configForm.value.timeDuration + 'D'
    }
    return strTimeDuration
  })

  const cTimeoutMaxRemindCount = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined
    }
    if (configForm.value.timeoutHandlerType !== BpmUserTaskTimeoutHandlerTypeEnum.REMINDER) {
      return undefined
    }
    return configForm.value.maxRemindCount
  })

  // 自动跳转可选的目标节点：其它人工审批的审批节点，并且当前节点、目标节点都不能位于并行分支、包容分支内
  // 原因是：并行分支、包容分支内可能有多个任务同时进行，跳转后其它分支的任务会挂起，或者在聚合时重复执行后续节点
  // 目标节点的审批人不能是自选：跨分支跳转时，没有经过选择审批人的环节
  const timeoutJumpNodeList = ref<SimpleFlowNode[]>([])
  const timeoutJumpSupported = ref(true)
  const loadTimeoutJumpNodes = () => {
    const jumpNodes: SimpleFlowNode[] = []
    let supported = true
    traverseNodeWithConcurrent(processNodeTree.value, false, (node, concurrent) => {
      if (node.id === currentNode.value.id) {
        supported = !concurrent
      } else if (
        !concurrent &&
        node.type === BpmNodeTypeEnum.USER_TASK_NODE &&
        node.approveType === BpmUserTaskApproveTypeEnum.USER &&
        node.candidateStrategy !== BpmCandidateStrategyEnum.APPROVE_USER_SELECT &&
        node.candidateStrategy !== BpmCandidateStrategyEnum.START_USER_SELECT
      ) {
        jumpNodes.push(node)
      }
    })
    timeoutJumpNodeList.value = jumpNodes
    timeoutJumpSupported.value = supported
    // 目标节点已经被删除、或者不再满足条件时，需要重新选择
    if (!jumpNodes.some((node) => node.id === configForm.value.timeoutJumpNodeId)) {
      configForm.value.timeoutJumpNodeId = undefined
    }
  }
  // 超时执行动作的选项：不支持时，不展示【自动跳转】；已经配置的，仍然展示，便于修改
  const timeoutHandlerTypes = computed(() => {
    if (
      timeoutJumpSupported.value ||
      configForm.value.timeoutHandlerType === BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP
    ) {
      return SIMPLE_TIMEOUT_HANDLER_TYPES
    }
    return TIMEOUT_HANDLER_TYPES
  })
  const cTimeoutJumpNodeId = computed(() => {
    if (cTimeoutType.value !== BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP) {
      return undefined
    }
    return configForm.value.timeoutJumpNodeId
  })

  return {
    timeoutHandlerChange,
    cTimeoutType,
    timeoutHandlerTypeChanged,
    timeUnit,
    timeUnitChange,
    isoTimeDuration,
    cTimeoutMaxRemindCount,
    timeoutHandlerTypes,
    timeoutJumpNodeList,
    timeoutJumpSupported,
    loadTimeoutJumpNodes,
    cTimeoutJumpNodeId
  }
}

/** 遍历节点，并标记节点是否位于并行分支、包容分支内 */
function traverseNodeWithConcurrent(
  node: SimpleFlowNode | undefined,
  concurrent: boolean,
  callback: (node: SimpleFlowNode, concurrent: boolean) => void
) {
  if (!node || !node.id) {
    return
  }
  callback(node, concurrent)
  // 分支节点：遍历每个分支。并行分支、包容分支的分支内，可能同时执行
  if (node.conditionNodes && node.conditionNodes.length > 0) {
    const branchConcurrent =
      concurrent ||
      node.type === BpmNodeTypeEnum.PARALLEL_BRANCH_NODE ||
      node.type === BpmNodeTypeEnum.INCLUSIVE_BRANCH_NODE
    node.conditionNodes.forEach((item) =>
      traverseNodeWithConcurrent(item.childNode, branchConcurrent, callback)
    )
  }
  // 子节点：分支节点的子节点，在分支聚合之后执行，与分支节点自身一致
  traverseNodeWithConcurrent(node.childNode, concurrent, callback)
}

defineExpose({ openDrawer, showUserTaskNodeConfig })
</script>

<template>
  <ElDrawer
    :append-to-body="true"
    v-model="settingVisible"
    :show-close="false"
    :size="580"
    :before-close="saveConfig"
    class="justify-start"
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
          {{ nodeName }}
          <Icon class="ml-1" icon="ep:edit-pen" :size="16" @click="clickIcon()" />
        </div>
        <div class="divide-line"></div>
      </div>
    </template>
    <div
      v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE"
      class="flex flex-items-center mb-3"
    >
      <span class="font-size-16px mr-3">审批类型 :</span>
      <ElRadioGroup v-model="approveType">
        <ElRadio
          v-for="(item, index) in APPROVE_TYPE"
          :key="index"
          :value="item.value"
          :label="item.value"
        >
          {{ item.label }}
        </ElRadio>
      </ElRadioGroup>
    </div>
    <ElTabs
      type="border-card"
      v-model="activeTabName"
      v-if="approveType === BpmUserTaskApproveTypeEnum.USER"
    >
      <ElTabPane :label="`${nodeTypeName}人`" name="user">
        <div>
          <ElForm ref="formRef" :model="configForm" label-position="top" :rules="formRules">
            <ElFormItem :label="`${nodeTypeName}人设置`" prop="candidateStrategy">
              <ElRadioGroup
                v-model="configForm.candidateStrategy"
                @change="changeCandidateStrategy"
              >
                <ElRow>
                  <ElCol v-for="(dict, index) in CANDIDATE_STRATEGY" :key="index" :span="8">
                    <ElRadio :value="dict.value" :label="dict.value">
                      {{ dict.label }}
                    </ElRadio>
                  </ElCol>
                </ElRow>
              </ElRadioGroup>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy == BpmCandidateStrategyEnum.ROLE"
              label="指定角色"
              prop="roleIds"
            >
              <ElSelect
                filterable
                v-model="configForm.roleIds"
                clearable
                multiple
                style="width: 100%"
              >
                <ElOption
                  v-for="item in roleOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy == BpmCandidateStrategyEnum.DEPT_MEMBER ||
                configForm.candidateStrategy == BpmCandidateStrategyEnum.DEPT_LEADER ||
                configForm.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
              "
              label="指定部门"
              prop="deptIds"
              span="24"
            >
              <ElTreeSelect
                ref="treeRef"
                v-model="configForm.deptIds"
                :data="deptTreeOptions"
                :props="defaultProps"
                empty-text="加载中，请稍后"
                multiple
                node-key="id"
                :check-strictly="true"
                style="width: 100%"
                show-checkbox
              />
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy == BpmCandidateStrategyEnum.POST"
              label="指定岗位"
              prop="postIds"
              span="24"
            >
              <ElSelect
                filterable
                v-model="configForm.postIds"
                clearable
                multiple
                style="width: 100%"
              >
                <ElOption
                  v-for="item in postOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id!"
                  :disabled="item.disabled"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy == BpmCandidateStrategyEnum.USER"
              label="指定用户"
              prop="userIds"
              span="24"
            >
              <ElSelect
                filterable
                v-model="configForm.userIds"
                clearable
                multiple
                style="width: 100%"
              >
                <ElOption
                  v-for="item in userOptions"
                  :key="item.id"
                  :label="item.nickname"
                  :value="item.id"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy === BpmCandidateStrategyEnum.USER_GROUP"
              label="指定用户组"
              prop="userGroups"
            >
              <ElSelect
                filterable
                v-model="configForm.userGroups"
                clearable
                multiple
                style="width: 100%"
              >
                <ElOption
                  v-for="item in userGroupOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                  :disabled="item.disabled"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER"
              label="表单内用户字段"
              prop="formUser"
            >
              <ElSelect filterable v-model="configForm.formUser" clearable style="width: 100%">
                <ElOption
                  v-for="(item, idx) in userFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy === BpmCandidateStrategyEnum.FORM_DEPT_LEADER"
              label="表单内部门字段"
              prop="formDept"
            >
              <ElSelect filterable v-model="configForm.formDept" clearable style="width: 100%">
                <ElOption
                  v-for="(item, idx) in deptFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
                configForm.candidateStrategy == BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
                configForm.candidateStrategy ==
                  BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER ||
                configForm.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER
              "
              :label="deptLevelLabel!"
              prop="deptLevel"
              span="24"
            >
              <ElSelect filterable v-model="configForm.deptLevel" clearable>
                <ElOption
                  v-for="(item, index) in MULTI_LEVEL_DEPT"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="configForm.candidateStrategy === BpmCandidateStrategyEnum.EXPRESSION"
              label="流程表达式"
              prop="expression"
            >
              <ElInput
                type="textarea"
                v-model="configForm.expression"
                clearable
                style="width: 100%"
              />
              <ElButton
                class="mt-5px"
                type="success"
                size="small"
                @click="processExpressionDialogRef?.open()"
              >
                <Icon icon="ep:select" class="mr-1px" /> 选择表达式
              </ElButton>
              <ProcessExpressionDialog
                ref="processExpressionDialogRef"
                append-to-body
                @select="selectProcessExpression"
              />
            </ElFormItem>
            <ElFormItem :label="`多人${nodeTypeName}方式`" prop="approveMethod">
              <ElRadioGroup v-model="configForm.approveMethod" @change="approveMethodChanged">
                <div class="flex-col">
                  <div
                    v-for="(item, index) in APPROVE_METHODS"
                    :key="index"
                    class="flex items-center"
                  >
                    <ElRadio :value="item.value" :label="item.value">
                      {{ item.label }}
                    </ElRadio>
                    <ElFormItem prop="approveRatio">
                      <ElInputNumber
                        v-model="configForm.approveRatio"
                        :min="10"
                        :max="100"
                        :step="10"
                        size="small"
                        v-if="
                          item.value === BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO &&
                          configForm.approveMethod === BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO
                        "
                      />
                    </ElFormItem>
                  </div>
                </div>
              </ElRadioGroup>
            </ElFormItem>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">审批人拒绝时</ElDivider>
              <ElFormItem prop="rejectHandlerType">
                <ElRadioGroup v-model="configForm.rejectHandlerType">
                  <div class="flex-col">
                    <div v-for="(item, index) in REJECT_HANDLER_TYPES" :key="index">
                      <ElRadio :key="item.value" :value="item.value" :label="item.label" />
                    </div>
                  </div>
                </ElRadioGroup>
              </ElFormItem>
              <ElFormItem
                v-if="
                  configForm.rejectHandlerType == BpmUserTaskRejectHandlerTypeEnum.RETURN_USER_TASK
                "
                label="驳回节点"
                prop="returnNodeId"
              >
                <ElSelect
                  filterable
                  v-model="configForm.returnNodeId"
                  clearable
                  style="width: 100%"
                >
                  <ElOption
                    v-for="item in returnTaskList"
                    :key="item.id"
                    :label="item.name"
                    :value="item.id"
                  />
                </ElSelect>
              </ElFormItem>
            </div>

            <!-- 仅流程表单支持：修改人只能修改目标节点有编辑权限的表单字段 -->
            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE && formType === 10">
              <ElDivider content-position="left">退回后的审批方式</ElDivider>
              <ElFormItem prop="returnApproveMode">
                <div>
                  <ElRadioGroup v-model="configForm.returnApproveMode">
                    <div class="flex-col">
                      <div v-for="(item, index) in RETURN_APPROVE_MODES" :key="index">
                        <ElRadio :key="item.value" :value="item.value" :label="item.label" />
                      </div>
                    </div>
                  </ElRadioGroup>
                  <div class="text-12px text-gray-500">
                    从当前节点审批：退回后由目标节点审批通过的处理人修改表单并重新提交，再回到当前节点审批
                  </div>
                  <div class="text-12px text-gray-500">
                    仅当前节点只有一位审批人时生效；多人审批（会签、或签、依次审批）、加签中的任务，或目标节点没有处理人（例如自动通过）时，仍重新依次审批
                  </div>
                </div>
              </ElFormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">审批人超时未处理时</ElDivider>
              <ElFormItem label="启用开关" prop="timeoutHandlerEnable">
                <ElSwitch
                  v-model="configForm.timeoutHandlerEnable"
                  active-text="开启"
                  inactive-text="关闭"
                  @change="timeoutHandlerChange"
                />
              </ElFormItem>
              <ElFormItem
                label="执行动作"
                prop="timeoutHandlerType"
                v-if="configForm.timeoutHandlerEnable"
              >
                <ElRadioGroup
                  v-model="configForm.timeoutHandlerType"
                  @change="timeoutHandlerTypeChanged"
                >
                  <ElRadioButton
                    v-for="item in timeoutHandlerTypes"
                    :key="item.value"
                    :value="item.value"
                    :label="item.label"
                  />
                </ElRadioGroup>
              </ElFormItem>
              <ElFormItem
                v-if="
                  configForm.timeoutHandlerEnable &&
                  configForm.timeoutHandlerType === BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP
                "
                label="跳转节点"
                prop="timeoutJumpNodeId"
              >
                <div class="w-full">
                  <ElSelect
                    filterable
                    v-model="configForm.timeoutJumpNodeId"
                    clearable
                    placeholder="请选择跳转的审批节点"
                    style="width: 100%"
                  >
                    <ElOption
                      v-for="item in timeoutJumpNodeList"
                      :key="item.id"
                      :label="item.name"
                      :value="item.id"
                    />
                  </ElSelect>
                  <div v-if="!timeoutJumpSupported" class="text-12px text-red-500">
                    当前节点位于并行分支、包容分支内，不支持自动跳转，请修改执行动作
                  </div>
                  <div class="text-12px text-gray-500">
                    可跳转到其它条件分支的人工审批节点；不支持并行、包容分支内的节点，以及审批人自选、发起人自选的节点
                  </div>
                </div>
              </ElFormItem>
              <ElFormItem label="超时时间设置" v-if="configForm.timeoutHandlerEnable">
                <span class="mr-2">当超过</span>
                <ElFormItem prop="timeDuration">
                  <ElInputNumber
                    class="mr-2"
                    :style="{ width: '100px' }"
                    v-model="configForm.timeDuration"
                    :min="1"
                    controls-position="right"
                  />
                </ElFormItem>
                <ElSelect
                  filterable
                  v-model="timeUnit"
                  class="mr-2"
                  :style="{ width: '100px' }"
                  @change="timeUnitChange"
                >
                  <ElOption
                    v-for="item in TIME_UNIT_TYPES"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
                未处理
              </ElFormItem>
              <ElFormItem
                label="最大提醒次数"
                prop="maxRemindCount"
                v-if="configForm.timeoutHandlerEnable && configForm.timeoutHandlerType === 1"
              >
                <ElInputNumber v-model="configForm.maxRemindCount" :min="1" :max="10" />
              </ElFormItem>
            </div>

            <ElDivider content-position="left">{{ nodeTypeName }}人为空时</ElDivider>
            <ElFormItem prop="assignEmptyHandlerType">
              <ElRadioGroup v-model="configForm.assignEmptyHandlerType">
                <div class="flex-col">
                  <div v-for="(item, index) in ASSIGN_EMPTY_HANDLER_TYPES" :key="index">
                    <ElRadio :key="item.value" :value="item.value" :label="item.label" />
                  </div>
                </div>
              </ElRadioGroup>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.assignEmptyHandlerType ==
                BpmUserTaskAssignEmptyHandlerTypeEnum.ASSIGN_USER
              "
              label="指定用户"
              prop="assignEmptyHandlerUserIds"
              span="24"
            >
              <ElSelect
                filterable
                v-model="configForm.assignEmptyHandlerUserIds"
                clearable
                multiple
                style="width: 100%"
              >
                <ElOption
                  v-for="item in userOptions"
                  :key="item.id"
                  :label="item.nickname"
                  :value="item.id"
                />
              </ElSelect>
            </ElFormItem>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">审批人与提交人为同一人时</ElDivider>
              <ElFormItem prop="assignStartUserHandlerType">
                <ElRadioGroup v-model="configForm.assignStartUserHandlerType">
                  <div class="flex-col">
                    <div v-for="(item, index) in ASSIGN_START_USER_HANDLER_TYPES" :key="index">
                      <ElRadio :key="item.value" :value="item.value" :label="item.label" />
                    </div>
                  </div>
                </ElRadioGroup>
              </ElFormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">自动去重</ElDivider>
              <ElFormItem prop="autoApprovalType">
                <div>
                  <ElRadioGroup v-model="configForm.autoApprovalType">
                    <div class="flex-col">
                      <div v-for="item in NODE_AUTO_APPROVAL_TYPES" :key="item.value">
                        <ElRadio :value="item.value" :label="item.label" />
                      </div>
                    </div>
                  </ElRadioGroup>
                  <div class="text-12px text-gray-500">仅对当前节点生效</div>
                </div>
              </ElFormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">是否需要签名</ElDivider>
              <ElFormItem prop="signEnable">
                <ElSwitch v-model="configForm.signEnable" active-text="是" inactive-text="否" />
              </ElFormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <ElDivider content-position="left">审批意见</ElDivider>
              <ElFormItem prop="reasonRequire">
                <ElSwitch
                  v-model="configForm.reasonRequire"
                  active-text="必填"
                  inactive-text="非必填"
                />
              </ElFormItem>
            </div>
            <div>
              <ElDivider content-position="left">跳过表达式</ElDivider>
              <ElFormItem prop="skipExpression">
                <ElInput v-model="configForm.skipExpression" type="textarea" />
              </ElFormItem>
            </div>
          </ElForm>
        </div>
      </ElTabPane>
      <ElTabPane
        label="操作按钮设置"
        v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE"
        name="buttons"
      >
        <div class="button-setting-pane">
          <div class="button-setting-desc">操作按钮</div>
          <div class="button-setting-title">
            <div class="button-title-label">操作按钮</div>
            <div class="pl-4 button-title-label">显示名称</div>
            <div class="button-title-label">启用</div>
          </div>
          <div class="button-setting-item" v-for="(item, index) in buttonsSetting" :key="index">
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
              <ElSwitch v-model="item.enable" />
            </div>
          </div>
        </div>
      </ElTabPane>
      <ElTabPane label="表单字段权限" name="fields" v-if="formType === 10">
        <FieldsPermissionSetting v-model="fieldsPermissionConfig" title="字段权限" />
      </ElTabPane>
      <ElTabPane label="监听器" name="listener">
        <UserTaskListener
          ref="userTaskListenerRef"
          v-model="configForm"
          :form-field-options="formFieldOptions"
        />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElDivider />
      <div>
        <ElButton type="primary" @click="saveConfig">确 定</ElButton>
        <ElButton @click="closeDrawer">取 消</ElButton>
      </div>
    </template>
  </ElDrawer>
</template>

<style lang="scss" scoped>
.button-setting-pane {
  display: flex;
  flex-direction: column;
  font-size: 14px;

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
