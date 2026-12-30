import type {
  BpmFieldPermissionType,
  BpmUserTaskAssignEmptyHandlerTypeEnum
} from '@/utils/constants'
import type { RoleRespVO } from '@/api/system/role'
import type { DeptSimpleRespVO } from '@/api/system/dept'
import type { PostSimpleRespVO } from '@/api/system/post'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { BpmUserGroupRespVO } from '@/api/bpm/user-group'

import type { SimpleFlowNode, HttpRequestParam, ConditionGroup } from './consts'
import {
  BpmTaskStatusEnum,
  BpmCandidateStrategyEnum,
  BpmNodeTypeEnum,
  BpmReturnApproveModeEnum,
  BpmSimpleModeConditionTypeEnum,
  BpmUserTaskApproveMethodEnum,
  BpmUserTaskAssignStartUserHandlerTypeEnum,
  BpmUserTaskRejectHandlerTypeEnum,
  ProcessVariableEnum
} from '@/utils/constants'
import { parseFormFields } from '@/components/form-create'
import { getSubFieldPermissionField } from '@/views/bpm/utils'

import { NODE_DEFAULT_NAME, COMPARISON_OPERATORS } from './consts'

/** 监听节点属性变化并同步到本地节点 */
export function useWatchNode(props: { flowNode: SimpleFlowNode }): Ref<SimpleFlowNode> {
  const node = ref<SimpleFlowNode>(props.flowNode)
  watch(
    () => props.flowNode,
    (newValue) => {
      node.value = newValue
    }
  )
  return node
}

/** 解析 formCreate 所有表单字段, 并返回 */
const parseFormCreateFields = (formFields?: string[]) => {
  const result: Array<Record<string, any>> = []
  if (formFields) {
    formFields.forEach((fieldStr: string) => {
      parseFormFields(JSON.parse(fieldStr), result)
    })
  }
  return result
}

/** 表单数据权限配置，用于发起人节点、审批节点、抄送节点 */
export function useFormFieldsPermission(defaultPermission: BpmFieldPermissionType) {
  // 字段权限配置. 需要有 field, title,  permissioin 属性；子表单还有 children 子字段权限
  const fieldsPermissionConfig = ref<Array<Record<string, any>>>([])

  const formType = inject<Ref<number | undefined>>('formType', ref())

  const formFields = inject<Ref<string[]>>('formFields', ref([]))

  /**
   * 合并已经设置的表单字段权限，当前流程表单字段 (可能新增，或删除了字段)
   * 未设置的字段使用默认权限；未设置的子字段，权限为空，表示继承子表单
   */
  const getNodeConfigFormFields = (nodeFormFields?: Array<Record<string, string>>) => {
    const fieldsPermission = toRaw(nodeFormFields) ?? []
    const getPermission = (field: string) => {
      return fieldsPermission.find((item) => item.field === field)?.permission
    }
    fieldsPermissionConfig.value = parseFormCreateFields(unref(formFields)).map((item) => ({
      field: item.field,
      title: item.title,
      permission: getPermission(item.field) ?? defaultPermission,
      children: item.children?.map((child: Record<string, any>) => ({
        field: child.field,
        title: child.title,
        permission: getPermission(getSubFieldPermissionField(item.field, child.field))
      }))
    }))
  }

  /** 获得需要保存的表单字段权限：子表单的子字段，仅保存单独设置的权限，其余继承子表单 */
  const getFieldsPermission = () => {
    return fieldsPermissionConfig.value.flatMap((item) => [
      { field: item.field, title: item.title, permission: item.permission },
      ...(item.children ?? [])
        .filter((child: Record<string, any>) => child.permission)
        .map((child: Record<string, any>) => ({
          field: getSubFieldPermissionField(item.field, child.field),
          title: `${item.title}.${child.title}`,
          permission: child.permission
        }))
    ])
  }

  const formFieldOptions = useFormFields() // 获取表单的所有字段，作为下拉框选项

  return {
    formType,
    fieldsPermissionConfig,
    formFieldOptions,
    getNodeConfigFormFields,
    getFieldsPermission
  }
}

/**
 * @description 获取流程表单的字段
 */
export function useFormFields() {
  const formFields = inject<Ref<string[]>>('formFields', ref([]))
  return parseFormCreateFields(unref(formFields))
}

// DONE @芋艿：后续需要把各种类似 useFormFieldsPermission 的逻辑，抽成一个通用方法。
/**
 * @description 获取流程表单的字段和发起人字段
 */
export function useFormFieldsAndStartUser() {
  const formFields = useFormFields()
  // 添加发起人
  formFields.unshift({
    field: ProcessVariableEnum.START_USER_ID,
    title: '发起人',
    required: true
  })
  return formFields
}

export type UserTaskFormType = {
  candidateStrategy: BpmCandidateStrategyEnum
  approveMethod: BpmUserTaskApproveMethodEnum
  roleIds?: number[] // 角色
  deptIds?: number[] // 部门
  deptLevel?: number // 部门层级
  userIds?: number[] // 用户
  userGroups?: number[] // 用户组
  postIds?: number[] // 岗位
  expression?: string // 流程表达式
  formUser?: string // 表单内用户字段
  formDept?: string // 表单内部门字段
  approveRatio?: number
  rejectHandlerType?: BpmUserTaskRejectHandlerTypeEnum
  returnApproveMode?: BpmReturnApproveModeEnum
  returnNodeId?: string
  timeoutHandlerEnable?: boolean
  timeoutHandlerType?: number
  timeoutJumpNodeId?: string
  assignEmptyHandlerType?: BpmUserTaskAssignEmptyHandlerTypeEnum
  assignEmptyHandlerUserIds?: number[]
  assignStartUserHandlerType?: BpmUserTaskAssignStartUserHandlerTypeEnum
  autoApprovalType?: number | '' // 自动去重类型，空串表示跟随流程设置
  timeDuration?: number
  maxRemindCount?: number
  buttonsSetting: any[]
  taskCreateListenerEnable?: boolean
  taskCreateListenerPath?: string
  taskCreateListener?: {
    header: HttpRequestParam[]
    body: HttpRequestParam[]
  }
  taskAssignListenerEnable?: boolean
  taskAssignListenerPath?: string
  taskAssignListener?: {
    header: HttpRequestParam[]
    body: HttpRequestParam[]
  }
  taskCompleteListenerEnable?: boolean
  taskCompleteListenerPath?: string
  taskCompleteListener?: {
    header: HttpRequestParam[]
    body: HttpRequestParam[]
  }
  signEnable: boolean
  reasonRequire: boolean
  skipExpression?: string
}

export type CopyTaskFormType = {
  candidateStrategy: BpmCandidateStrategyEnum
  roleIds?: number[] // 角色
  deptIds?: number[] // 部门
  deptLevel?: number // 部门层级
  userIds?: number[] // 用户
  userGroups?: number[] // 用户组
  postIds?: number[] // 岗位
  formUser?: string // 表单内用户字段
  formDept?: string // 表单内部门字段
  expression?: string // 流程表达式
}

/**
 * @description 节点表单数据。 用于审批节点、抄送节点
 */
export function useNodeForm(nodeType: BpmNodeTypeEnum) {
  const roleOptions = inject<Ref<RoleRespVO[]>>('roleList', ref([]))
  const postOptions = inject<Ref<(PostSimpleRespVO & { disabled?: boolean })[]>>(
    'postList',
    ref([])
  )
  const userOptions = inject<Ref<UserSimpleRespVO[]>>('userList', ref([]))
  const deptOptions = inject<Ref<DeptSimpleRespVO[]>>('deptList', ref([]))
  const userGroupOptions = inject<Ref<(BpmUserGroupRespVO & { disabled?: boolean })[]>>(
    'userGroupList',
    ref([])
  )
  const deptTreeOptions = inject('deptTree', ref())
  const formFields = inject<Ref<string[]>>('formFields', ref([]))
  const configForm = ref<UserTaskFormType | CopyTaskFormType>()
  if (nodeType === BpmNodeTypeEnum.USER_TASK_NODE || nodeType === BpmNodeTypeEnum.TRANSACTOR_NODE) {
    configForm.value = {
      candidateStrategy: BpmCandidateStrategyEnum.USER,
      approveMethod: BpmUserTaskApproveMethodEnum.SEQUENTIAL_APPROVE,
      approveRatio: 100,
      rejectHandlerType: BpmUserTaskRejectHandlerTypeEnum.FINISH_PROCESS,
      returnApproveMode: BpmReturnApproveModeEnum.RESTART,
      assignStartUserHandlerType: BpmUserTaskAssignStartUserHandlerTypeEnum.START_USER_AUDIT,
      returnNodeId: '',
      timeoutHandlerEnable: false,
      timeoutHandlerType: 1,
      timeDuration: 6, // 默认 6小时
      maxRemindCount: 1, // 默认 提醒 1次
      buttonsSetting: []
    }
  } else {
    configForm.value = {
      candidateStrategy: BpmCandidateStrategyEnum.USER
    }
  }

  const getShowText = (): string => {
    let showText = ''
    // 指定成员
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.USER) {
      if (configForm.value?.userIds!.length > 0) {
        const candidateNames: string[] = []
        userOptions?.value.forEach((item) => {
          if (configForm.value?.userIds!.includes(item.id)) {
            candidateNames.push(item.nickname)
          }
        })
        showText = `指定成员：${candidateNames.join(',')}`
      }
    }
    // 指定角色
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.ROLE) {
      if (configForm.value.roleIds!.length > 0) {
        const candidateNames: string[] = []
        roleOptions?.value.forEach((item) => {
          if (configForm.value?.roleIds!.includes(item.id)) {
            candidateNames.push(item.name)
          }
        })
        showText = `指定角色：${candidateNames.join(',')}`
      }
    }
    // 指定部门
    if (
      configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.DEPT_MEMBER ||
      configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.DEPT_LEADER ||
      configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
    ) {
      if (configForm.value?.deptIds!.length > 0) {
        const candidateNames: string[] = []
        deptOptions?.value.forEach((item) => {
          if (configForm.value?.deptIds!.includes(item.id!)) {
            candidateNames.push(item.name)
          }
        })
        if (configForm.value.candidateStrategy === BpmCandidateStrategyEnum.DEPT_MEMBER) {
          showText = `部门成员：${candidateNames.join(',')}`
        } else if (configForm.value.candidateStrategy === BpmCandidateStrategyEnum.DEPT_LEADER) {
          showText = `部门的负责人：${candidateNames.join(',')}`
        } else {
          showText = `多级部门的负责人：${candidateNames.join(',')}`
        }
      }
    }

    // 指定岗位
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.POST) {
      if (configForm.value.postIds!.length > 0) {
        const candidateNames: string[] = []
        postOptions?.value.forEach((item) => {
          if (configForm.value?.postIds!.includes(item.id!)) {
            candidateNames.push(item.name)
          }
        })
        showText = `指定岗位: ${candidateNames.join(',')}`
      }
    }
    // 指定用户组
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.USER_GROUP) {
      if (configForm.value?.userGroups!.length > 0) {
        const candidateNames: string[] = []
        userGroupOptions?.value.forEach((item) => {
          if (configForm.value?.userGroups!.includes(item.id)) {
            candidateNames.push(item.name)
          }
        })
        showText = `指定用户组: ${candidateNames.join(',')}`
      }
    }

    // 表单内用户字段
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER) {
      const formFieldOptions = parseFormCreateFields(unref(formFields))
      const item = formFieldOptions.find((item) => item.field === configForm.value?.formUser)
      showText = `表单用户：${item?.title}`
    }

    // 表单内部门负责人
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.FORM_DEPT_LEADER) {
      showText = `表单内部门负责人`
    }

    // 审批人自选
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.APPROVE_USER_SELECT) {
      showText = `审批人自选`
    }

    // 发起人自选
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.START_USER_SELECT) {
      showText = `发起人自选`
    }
    // 发起人自己
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.START_USER) {
      showText = `发起人自己`
    }
    // 发起人的部门负责人
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.START_USER_DEPT_LEADER) {
      showText = `发起人的部门负责人`
    }
    // 发起人的部门负责人
    if (
      configForm.value?.candidateStrategy ===
      BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER
    ) {
      showText = `发起人连续部门负责人`
    }
    // 流程表达式
    if (configForm.value?.candidateStrategy === BpmCandidateStrategyEnum.EXPRESSION) {
      showText = `流程表达式：${configForm.value.expression}`
    }
    return showText
  }

  /**
   *  处理候选人参数的赋值
   */
  const handleCandidateParam = () => {
    let candidateParam: undefined | string = undefined
    if (!configForm.value) {
      return candidateParam
    }
    switch (configForm.value.candidateStrategy) {
      case BpmCandidateStrategyEnum.USER:
        candidateParam = configForm.value.userIds!.join(',')
        break
      case BpmCandidateStrategyEnum.ROLE:
        candidateParam = configForm.value.roleIds!.join(',')
        break
      case BpmCandidateStrategyEnum.POST:
        candidateParam = configForm.value.postIds!.join(',')
        break
      case BpmCandidateStrategyEnum.USER_GROUP:
        candidateParam = configForm.value.userGroups!.join(',')
        break
      case BpmCandidateStrategyEnum.FORM_USER:
        candidateParam = configForm.value.formUser!
        break
      case BpmCandidateStrategyEnum.EXPRESSION:
        candidateParam = configForm.value.expression!
        break
      case BpmCandidateStrategyEnum.DEPT_MEMBER:
      case BpmCandidateStrategyEnum.DEPT_LEADER:
        candidateParam = configForm.value.deptIds!.join(',')
        break
      // 发起人部门负责人
      case BpmCandidateStrategyEnum.START_USER_DEPT_LEADER:
      case BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER:
        candidateParam = configForm.value.deptLevel + ''
        break
      // 指定连续多级部门的负责人
      case BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER: {
        // 候选人参数格式: | 分隔 。左边为部门（多个部门用 , 分隔）。 右边为部门层级
        const deptIds = configForm.value.deptIds!.join(',')
        candidateParam = deptIds.concat('|' + configForm.value.deptLevel + '')
        break
      }
      // 表单内部门的负责人
      case BpmCandidateStrategyEnum.FORM_DEPT_LEADER: {
        // 候选人参数格式: | 分隔 。左边为表单内部门字段。 右边为部门层级
        const deptFieldOnForm = configForm.value.formDept!
        candidateParam = deptFieldOnForm.concat('|' + configForm.value.deptLevel + '')
        break
      }
      default:
        break
    }
    return candidateParam
  }
  /**
   *  解析候选人参数
   */
  const parseCandidateParam = (
    candidateStrategy: BpmCandidateStrategyEnum,
    candidateParam: string | undefined
  ) => {
    if (!configForm.value || !candidateParam) {
      return
    }
    switch (candidateStrategy) {
      case BpmCandidateStrategyEnum.USER: {
        configForm.value.userIds = candidateParam.split(',').map((item) => +item)
        break
      }
      case BpmCandidateStrategyEnum.ROLE:
        configForm.value.roleIds = candidateParam.split(',').map((item) => +item)
        break
      case BpmCandidateStrategyEnum.POST:
        configForm.value.postIds = candidateParam.split(',').map((item) => +item)
        break
      case BpmCandidateStrategyEnum.USER_GROUP:
        configForm.value.userGroups = candidateParam.split(',').map((item) => +item)
        break
      case BpmCandidateStrategyEnum.FORM_USER:
        configForm.value.formUser = candidateParam
        break
      case BpmCandidateStrategyEnum.EXPRESSION:
        configForm.value.expression = candidateParam
        break
      case BpmCandidateStrategyEnum.DEPT_MEMBER:
      case BpmCandidateStrategyEnum.DEPT_LEADER:
        configForm.value.deptIds = candidateParam.split(',').map((item) => +item)
        break
      // 发起人部门负责人
      case BpmCandidateStrategyEnum.START_USER_DEPT_LEADER:
      case BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER:
        configForm.value.deptLevel = +candidateParam
        break
      // 指定连续多级部门的负责人
      case BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER: {
        // 候选人参数格式: | 分隔 。左边为部门（多个部门用 , 分隔）。 右边为部门层级
        const paramArray = candidateParam.split('|')
        configForm.value.deptIds = paramArray[0].split(',').map((item) => +item)
        configForm.value.deptLevel = +paramArray[1]
        break
      }
      // 表单内的部门负责人
      case BpmCandidateStrategyEnum.FORM_DEPT_LEADER: {
        // 候选人参数格式: | 分隔 。左边为表单内的部门字段。 右边为部门层级
        const paramArray = candidateParam.split('|')
        configForm.value.formDept = paramArray[0]
        configForm.value.deptLevel = +paramArray[1]
        break
      }
      default:
        break
    }
  }
  return {
    configForm,
    roleOptions,
    postOptions,
    userOptions,
    userGroupOptions,
    deptTreeOptions,
    handleCandidateParam,
    parseCandidateParam,
    getShowText
  }
}

/**
 * @description 抽屉配置
 */
export function useDrawer() {
  const settingVisible = ref(false)
  /** 关闭配置抽屉 */
  const closeDrawer = () => {
    settingVisible.value = false
  }
  /** 打开配置抽屉 */
  const openDrawer = () => {
    settingVisible.value = true
  }
  return {
    settingVisible,
    closeDrawer,
    openDrawer
  }
}

/**
 * @description 节点名称配置
 */
export function useNodeName(nodeType: BpmNodeTypeEnum) {
  const nodeName = ref<string>()
  const showInput = ref(false)
  /** 点击节点名称编辑图标 */
  const clickIcon = () => {
    showInput.value = true
  }
  /** 节点名称输入框失去焦点 */
  const blurEvent = () => {
    showInput.value = false
    nodeName.value = nodeName.value || (NODE_DEFAULT_NAME.get(nodeType) as string)
  }
  return {
    nodeName,
    showInput,
    clickIcon,
    blurEvent
  }
}

/** 节点名称配置，直接修改传入节点的名称 */
export function useNodeName2(node: Ref<SimpleFlowNode>, nodeType: BpmNodeTypeEnum) {
  const showInput = ref(false)
  /** 节点名称输入框失去焦点 */
  const blurEvent = () => {
    showInput.value = false
    node.value.name = node.value.name || (NODE_DEFAULT_NAME.get(nodeType) as string)
  }
  /** 点击节点标题进行输入 */
  const clickTitle = () => {
    showInput.value = true
  }
  return {
    showInput,
    clickTitle,
    blurEvent
  }
}

/**
 * @description 根据节点任务状态，获取节点任务状态样式
 */
export function useTaskStatusClass(taskStatus: number | undefined): string {
  if (!taskStatus) {
    return ''
  }
  if (taskStatus === BpmTaskStatusEnum.APPROVE) {
    return 'status-pass'
  }
  if (taskStatus === BpmTaskStatusEnum.RUNNING) {
    return 'status-running'
  }
  if (taskStatus === BpmTaskStatusEnum.REJECT) {
    return 'status-reject'
  }
  if (taskStatus === BpmTaskStatusEnum.CANCEL) {
    return 'status-cancel'
  }
  return ''
}

/** 条件组件文字展示 */
export function getConditionShowText(
  conditionType: BpmSimpleModeConditionTypeEnum | undefined,
  conditionExpression: string | undefined,
  conditionGroups: ConditionGroup | undefined,
  fieldOptions: Array<Record<string, any>>
) {
  let showText = ''
  if (conditionType === BpmSimpleModeConditionTypeEnum.EXPRESSION) {
    if (conditionExpression) {
      showText = `表达式：${conditionExpression}`
    }
  }
  if (conditionType === BpmSimpleModeConditionTypeEnum.RULE) {
    // 条件组是否为与关系
    const groupAnd = conditionGroups?.and
    let warningMessage: undefined | string = undefined
    const conditionGroup = conditionGroups?.conditions.map((item) => {
      return (
        '(' +
        item.rules
          .map((rule) => {
            if (rule.leftSide && rule.rightSide) {
              return (
                getFormFieldTitle(fieldOptions, rule.leftSide) +
                ' ' +
                getOpName(rule.opCode) +
                ' ' +
                rule.rightSide
              )
            } else {
              // 有一条规则不完善。提示错误
              warningMessage = '请完善条件规则'
              return ''
            }
          })
          .join(item.and ? ' 且 ' : ' 或 ') +
        ' ) '
      )
    })
    if (warningMessage) {
      showText = ''
    } else {
      showText = conditionGroup!.join(groupAnd ? ' 且 ' : ' 或 ')
    }
  }
  return showText
}

/** 获取表单字段名称。找不到时（例如业务表单手工输入的字段），直接返回字段标识*/
const getFormFieldTitle = (fieldOptions: Array<Record<string, any>>, field: string) => {
  const item = fieldOptions.find((item) => item.field === field)
  return item?.title ?? field
}

/** 获取操作符名称。找不到时直接返回操作符 */
const getOpName = (opCode: string): string => {
  const opName = COMPARISON_OPERATORS.find((item: any) => item.value === opCode)
  return opName?.label ?? opCode
}
