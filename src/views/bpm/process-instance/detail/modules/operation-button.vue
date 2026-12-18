<script lang="ts" setup>
import type { FormInstance, FormItemInstance, FormRules } from 'element-plus'

import type { BpmApprovalDetailActivityNode } from '@/api/bpm/process-instance'
import type { BpmTaskRespVO } from '@/api/bpm/task'
import type { UserSimpleRespVO } from '@/api/system/user'

import { until, useDebounceFn } from '@vueuse/core'

import { createComment } from '@/api/bpm/comment'
import { cancelProcessInstanceByStartUser, getNextApprovalNodes } from '@/api/bpm/process-instance'
import {
  approveTask,
  copyTask,
  createSignTask,
  delegateTask,
  deleteSignTask,
  getTaskListByReturn,
  rejectTask,
  returnTask,
  transferTask
} from '@/api/bpm/task'
import { OPERATION_BUTTON_NAME } from '@/views/bpm/components/simple-process-design/consts'
import { FileUpload } from '@/components/upload'
import { useFormCreate } from '@/plugins/form-create'
import { getCurrentUserId } from '@/utils/auth'
import {
  BpmModelFormType,
  BpmProcessInstanceStatus,
  BpmTaskStatusEnum,
  BpmCandidateStrategyEnum,
  BpmNodeTypeEnum,
  BpmTaskOperationButtonTypeEnum
} from '@/utils/constants'
import { setPreviewConfAndFields } from '@/components/form-create'
import { isEmpty } from '@/utils'
import { ProcessInstanceTimeline } from '@/views/bpm/process-instance/components'

import SignDialog from './signature.vue'

defineOptions({ name: 'ProcessInstanceBtnContainer' })
const props = defineProps<{
  processInstance: any // 流程实例信息
  processDefinition: any // 流程定义信息
  userOptions: UserSimpleRespVO[]
  normalForm: any // 流程表单 formCreate
  normalFormApi: any // 流程表单 formCreate Api
  writableFields: string[] // 流程表单可以编辑的字段
}>()
const emit = defineEmits<{ success: [] }>()

useFormCreate() // 按需安装 form-create，需在渲染表单之前
const router = useRouter()
const message = useMessage()

const userId = getCurrentUserId()
const formLoading = ref(false)
const popOverVisible = ref({
  approve: false,
  reject: false,
  transfer: false,
  delegate: false,
  addSign: false,
  return: false,
  copy: false,
  comment: false,
  cancel: false,
  deleteSign: false
})
const returnList = ref<BpmTaskRespVO[]>([])
const APPROVAL_ATTACHMENT_FILE_TYPES = [
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'pdf',
  'jpg',
  'jpeg',
  'png',
  'gif',
  'bmp',
  'webp'
]
const APPROVAL_ATTACHMENT_FILE_SIZE = 5

// ========== 审批信息 ==========

const runningTask = ref<any>()
const approveForm = ref<any>({}) // 审批通过时，额外的补充信息
const approveFormFApi = ref<any>({}) // approveForms 的 fAPi
const nodeTypeName = ref('审批')

// 审批通过意见表单
const reasonRequire = ref()
const approveFormRef = ref<FormInstance>()
const approveUploadRef = ref<InstanceType<typeof FileUpload>>()
const signRef = ref<InstanceType<typeof SignDialog>>()
const approveSignFormRef = ref<FormItemInstance>()
const nextAssigneesActivityNode = ref<BpmApprovalDetailActivityNode[]>([])
const nextAssigneesTimelineRef = ref<InstanceType<typeof ProcessInstanceTimeline>>()
let nextApprovalRequestId = 0 // 请求序号；onChange 高频触发时，丢弃过期请求结果
let pendingNextNodesTask: Promise<unknown> | null = null // 跟踪 onChange 触发的最新一轮重算，提交前需 await 等其完成
const approveReasonForm = reactive({
  reason: '',
  signPicUrl: '',
  attachments: [] as string[],
  nextAssignees: {} as Record<string, number[]>
})
const approveReasonRule = computed(() => {
  return {
    reason: [
      {
        required: reasonRequire.value,
        message: nodeTypeName.value + '意见不能为空',
        trigger: 'blur'
      }
    ],
    signPicUrl: [{ required: true, message: '签名不能为空', trigger: 'change' }],
    nextAssignees: [{ required: true, message: '审批人不能为空', trigger: 'blur' }]
  }
})

// 拒绝表单
const rejectFormRef = ref<FormInstance>()
const rejectUploadRef = ref<InstanceType<typeof FileUpload>>()
const rejectReasonForm = reactive({
  reason: '',
  attachments: [] as string[]
})
const rejectReasonRule = computed(() => ({
  reason: [{ required: reasonRequire.value, message: '审批意见不能为空', trigger: 'blur' }]
}))

// 抄送表单
const copyFormRef = ref<FormInstance>()
const copyForm = reactive({
  copyUserIds: [],
  copyReason: ''
})
const copyFormRule = reactive<FormRules<typeof copyForm>>({
  copyUserIds: [{ required: true, message: '抄送人不能为空', trigger: 'change' }]
})

// 评论表单
const commentFormRef = ref<FormInstance>()
const commentForm = reactive({
  message: ''
})
const commentFormRule = reactive<FormRules<typeof commentForm>>({
  message: [{ required: true, message: '评论内容不能为空', trigger: 'blur' }]
})

// 转办表单
const transferFormRef = ref<FormInstance>()
const transferForm = reactive<{ assigneeUserId?: number; reason: string }>({
  assigneeUserId: undefined,
  reason: ''
})
const transferFormRule = reactive<FormRules<typeof transferForm>>({
  assigneeUserId: [{ required: true, message: '新审批人不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '审批意见不能为空', trigger: 'blur' }]
})

// 委派表单
const delegateFormRef = ref<FormInstance>()
const delegateForm = reactive<{ delegateUserId?: number; reason: string }>({
  delegateUserId: undefined,
  reason: ''
})
const delegateFormRule = reactive<FormRules<typeof delegateForm>>({
  delegateUserId: [{ required: true, message: '接收人不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '审批意见不能为空', trigger: 'blur' }]
})

// 加签表单
const addSignFormRef = ref<FormInstance>()
const addSignForm = reactive<{ addSignUserIds?: number[]; reason: string }>({
  addSignUserIds: undefined,
  reason: ''
})
const addSignFormRule = reactive<FormRules<typeof addSignForm>>({
  addSignUserIds: [{ required: true, message: '加签处理人不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '审批意见不能为空', trigger: 'blur' }]
})

// 减签表单
const deleteSignFormRef = ref<FormInstance>()
const deleteSignForm = reactive<{ deleteSignTaskId?: string; reason: string }>({
  deleteSignTaskId: undefined,
  reason: ''
})
const deleteSignFormRule = reactive<FormRules<typeof deleteSignForm>>({
  deleteSignTaskId: [{ required: true, message: '减签人员不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '审批意见不能为空', trigger: 'blur' }]
})

// 退回表单
const returnFormRef = ref<FormInstance>()
const returnForm = reactive<{ targetTaskDefinitionKey?: string; returnReason: string }>({
  targetTaskDefinitionKey: undefined,
  returnReason: ''
})
const returnFormRule = reactive<FormRules<typeof returnForm>>({
  targetTaskDefinitionKey: [{ required: true, message: '退回节点不能为空', trigger: 'change' }],
  returnReason: [{ required: true, message: '退回理由不能为空', trigger: 'blur' }]
})

// 取消表单
const cancelFormRef = ref<FormInstance>()
const cancelForm = reactive({
  cancelReason: ''
})
const cancelFormRule = reactive<FormRules<typeof cancelForm>>({
  cancelReason: [{ required: true, message: '取消理由不能为空', trigger: 'blur' }]
})

/** 弹出气泡卡 */
async function openPopover(type: string) {
  if (popOverVisible.value[type] === true) {
    return
  }
  if (type === 'approve') {
    // 校验流程表单
    const valid = await validateNormalForm()
    if (!valid) {
      message.warning('表单校验不通过，请先完善表单!!')
      return
    }
  }
  if (type === 'return') {
    // 获取退回节点
    returnList.value = await getTaskListByReturn(runningTask.value.id)
    if (returnList.value.length === 0) {
      message.warning('当前没有可退回的节点')
      return
    }
  }
  Object.keys(popOverVisible.value).forEach((item) => {
    popOverVisible.value[item] = item === type
  })
  if (type === 'approve') {
    // 当前任务有节点表单时，等 form-create 的 fApi 就绪后再计算下一个节点；
    // 没有节点表单时，approveFormFApi 永远不会被赋值，跳过等待
    if (runningTask.value?.formId > 0) {
      // 1s 兜底超时；超时 until 会抛错，这里静默吞掉，让首次计算照常进行
      await until(() => typeof approveFormFApi.value?.validate === 'function')
        .toBeTruthy({ timeout: 1000 })
        .catch(() => {})
    }
    // 初始化下一个审批人表单字段
    await initNextAssigneesFormField()
  }
  // await nextTick()
  // formRef.value.resetFields()
}

/** 关闭气泡卡 */
function closePopover(type: string, formRef: FormInstance | undefined) {
  if (formRef) {
    formRef.resetFields()
  }
  if (type === 'approve') {
    approveReasonForm.attachments = []
  }
  if (type === 'reject') {
    rejectReasonForm.attachments = []
  }
  popOverVisible.value[type] = false
  resetNextAssignees()
}

/** 重置下一个节点的自选审批人：节点清空后 Timeline 不再渲染，其中已选择的审批人随之清空 */
function resetNextAssignees() {
  nextAssigneesActivityNode.value = []
  approveReasonForm.nextAssignees = {}
}

/** 流程通过时，根据表单变量查询新的流程节点，判断下一个节点类型是否为自选审批人 */
async function initNextAssigneesFormField() {
  // 记录当前请求序号；如果在等待响应期间又有新请求发出，本次结果作废
  const requestId = ++nextApprovalRequestId
  // 获取修改的流程变量, 暂时只支持流程表单
  const variables = getUpdatedProcessInstanceVariables()
  const data = await getNextApprovalNodes({
    processInstanceId: props.processInstance.id,
    taskId: runningTask.value.id,
    processVariablesStr: JSON.stringify(variables)
  })
  // 已有更新的请求发出，丢弃本次过期结果，避免把旧分支节点回写到当前列表
  if (requestId !== nextApprovalRequestId) {
    return
  }
  // 在最新结果到达时再清空，避免请求期间出现节点信息抖动
  nextAssigneesActivityNode.value = []
  if (data && data.length > 0) {
    const customApproveUsersData: Record<string, any[]> = {} // 用于收集需要设置到 Timeline 组件的自定义审批人数据
    data.forEach((node: any) => {
      if (
        // 情况一：当前节点没有审批人，并且是发起人自选
        (isEmpty(node.tasks) &&
          isEmpty(node.candidateUsers) &&
          BpmCandidateStrategyEnum.START_USER_SELECT === node.candidateStrategy) ||
        // 情况二：当前节点是审批人自选
        (isEmpty(node.candidateUsers) &&
          BpmCandidateStrategyEnum.APPROVE_USER_SELECT === node.candidateStrategy)
      ) {
        nextAssigneesActivityNode.value.push(node)
      }

      // 如果节点有 candidateUsers，设置到 customApproveUsers 中
      if (node.candidateUsers && node.candidateUsers.length > 0) {
        customApproveUsersData[node.id] = node.candidateUsers
      }
    })

    // 将 candidateUsers 设置到 Timeline 组件中
    await nextTick() // 等待下一个 tick，确保 Timeline 组件已经渲染
    if (nextAssigneesTimelineRef.value && Object.keys(customApproveUsersData).length > 0) {
      nextAssigneesTimelineRef.value.batchSetCustomApproveUsers(customApproveUsersData)
    }
  }
  // 分支重新计算后，清理不在最新节点中的自选审批人（包括 Timeline 中已选择的），避免提交无效的 nextAssignees
  Object.keys(approveReasonForm.nextAssignees)
    .filter((id) => !nextAssigneesActivityNode.value.some((node) => String(node.id) === id))
    .forEach((id) => {
      delete approveReasonForm.nextAssignees[id]
      nextAssigneesTimelineRef.value?.setCustomApproveUsers(id, [])
    })
}

/** onChange 高频触发时合并 300ms 内的连续按键，减少网关查询请求 */
const debouncedInitNextAssigneesFormField = useDebounceFn(initNextAssigneesFormField, 300)

/** 选择下一个节点的审批人 */
function selectNextAssigneesConfirm(id: string, userList: any[]) {
  approveReasonForm.nextAssignees[id] = userList?.map((item: any) => item.id)
}

/** 审批通过时，校验每个自选审批人的节点是否都已配置了审批人 */
function validateNextAssignees() {
  if (Object.keys(nextAssigneesActivityNode.value).length === 0) {
    return true
  }
  // 如果需要自选审批人，则校验每个节点是否都已配置审批人
  for (const item of nextAssigneesActivityNode.value) {
    if (isEmpty(item.candidateUsers) && isEmpty(approveReasonForm.nextAssignees[item.id])) {
      message.warning('下一个节点的审批人不能为空!')
      return false
    }
  }
  return true
}

/** 处理审批通过和不通过的操作 */
async function handleAudit(pass: boolean, formRef: FormInstance | undefined) {
  // 附件上传完成前不提交，否则未完成的附件不会随本次审批提交
  if ((pass ? approveUploadRef : rejectUploadRef).value?.uploading) {
    message.warning('附件正在上传中，请稍后提交')
    return
  }
  formLoading.value = true
  try {
    // 校验表单
    if (!(await formRef?.validate(() => undefined))) {
      return
    }
    // 校验流程表单必填字段
    const valid = await validateNormalForm()
    if (!valid) {
      message.warning('表单校验不通过，请先完善表单!!')
      return
    }

    if (pass) {
      // 等待 onChange 触发的最新一轮重算落地，避免拿旧分支节点 + 旧审批人选择 + 新表单变量的错配组合提交
      if (pendingNextNodesTask) {
        await pendingNextNodesTask
      }
      const nextAssigneesValid = validateNextAssignees()
      if (!nextAssigneesValid) {
        return
      }
      const variables = getUpdatedProcessInstanceVariables()
      // 审批通过数据
      const data = {
        id: runningTask.value.id,
        reason: approveReasonForm.reason,
        attachments: approveReasonForm.attachments,
        variables, // 审批通过, 把修改的字段值赋于流程实例变量
        nextAssignees: approveReasonForm.nextAssignees, // 下个自选节点选择的审批人信息
        revisionId: runningTask.value.revisionId // 退回修改的批次，避免使用修改前的页面审批
      } as any
      // 签名
      if (runningTask.value.signEnable) {
        data.signPicUrl = approveReasonForm.signPicUrl
      }
      // 多表单处理：节点表单需要校验；变量已经在 getUpdatedProcessInstanceVariables 中合并到 data.variables，无需再覆盖
      if (runningTask.value?.formId > 0) {
        // fApi 未就绪时无法校验，也取不到节点表单字段，不能提交
        const formCreateApi = approveFormFApi.value
        if (typeof formCreateApi?.validate !== 'function') {
          message.warning('节点表单尚未加载完成，请稍后提交')
          return
        }
        try {
          await formCreateApi.validate()
        } catch (error) {
          // 字段校验失败时 reject 的是字段错误对象，程序异常原样抛出
          if (error instanceof Error) {
            throw error
          }
          message.warning('表单校验不通过，请先完善表单!!')
          return
        }
      }
      await approveTask(data)
      popOverVisible.value.approve = false
      resetNextAssignees()
      message.success('审批通过成功')
    } else {
      // 审批不通过数据
      const data = {
        id: runningTask.value.id,
        reason: rejectReasonForm.reason,
        attachments: rejectReasonForm.attachments,
        revisionId: runningTask.value.revisionId // 退回修改的批次，避免使用修改前的页面审批
      }
      await rejectTask(data)
      popOverVisible.value.reject = false
      message.success('审批不通过成功')
    }
    // 重置表单
    formRef!.resetFields()
    approveReasonForm.attachments = []
    rejectReasonForm.attachments = []
    // 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理抄送 */
async function handleCopy() {
  formLoading.value = true
  try {
    // 1. 校验表单
    const valid = await copyFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 2. 提交抄送
    const data = {
      id: runningTask.value.id,
      reason: copyForm.copyReason,
      copyUserIds: copyForm.copyUserIds
    }
    await copyTask(data)
    copyFormRef.value?.resetFields()
    popOverVisible.value.copy = false
    message.success('操作成功')
  } finally {
    formLoading.value = false
  }
}

/** 处理评论 */
async function handleComment() {
  formLoading.value = true
  try {
    // 1. 校验表单
    const valid = await commentFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    const content = commentForm.message.trim()
    if (!content) {
      message.warning('评论内容不能为空')
      return
    }
    // 2. 提交评论
    await createComment(runningTask.value.id, content)
    commentFormRef.value?.resetFields()
    popOverVisible.value.comment = false
    message.success('评论成功')
    // 3. 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理转交 */
async function handleTransfer() {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await transferFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 提交转交
    const data = {
      id: runningTask.value.id,
      reason: transferForm.reason,
      assigneeUserId: transferForm.assigneeUserId!
    }
    await transferTask(data)
    transferFormRef.value?.resetFields()
    popOverVisible.value.transfer = false
    message.success('操作成功')
    // 2. 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理委派 */
async function handleDelegate() {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await delegateFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 处理委派
    const data = {
      id: runningTask.value.id,
      reason: delegateForm.reason,
      delegateUserId: delegateForm.delegateUserId!
    }

    await delegateTask(data)
    popOverVisible.value.delegate = false
    delegateFormRef.value?.resetFields()
    message.success('操作成功')
    // 2. 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理加签 */
async function handleAddSign(type: string) {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await addSignFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 提交加签
    const data = {
      id: runningTask.value.id,
      type,
      reason: addSignForm.reason,
      userIds: addSignForm.addSignUserIds!
    }
    await createSignTask(data)
    message.success('操作成功')
    addSignFormRef.value?.resetFields()
    popOverVisible.value.addSign = false
    // 2 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理退回 */
async function handleReturn() {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await returnFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 提交退回
    const data = {
      id: runningTask.value.id,
      reason: returnForm.returnReason,
      targetTaskDefinitionKey: returnForm.targetTaskDefinitionKey!
    }

    await returnTask(data)
    popOverVisible.value.return = false
    returnFormRef.value?.resetFields()
    message.success('操作成功')
    // 2 重新加载数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理取消 */
async function handleCancel() {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await cancelFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 提交取消
    await cancelProcessInstanceByStartUser(props.processInstance.id, cancelForm.cancelReason)
    popOverVisible.value.cancel = false
    message.success('操作成功')
    cancelFormRef.value?.resetFields()
    // 2 重新加载数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 处理再次提交 */
async function handleReCreate() {
  // 跳转发起流程界面
  await router.push({
    name: 'BpmProcessInstanceCreate',
    query: { processInstanceId: props.processInstance?.id }
  })
}

/** 获取减签人员标签 */
function getDeleteSignUserLabel(task: any): string {
  const deptName = task?.assigneeUser?.deptName || task?.ownerUser?.deptName
  const nickname = task?.assigneeUser?.nickname || task?.ownerUser?.nickname
  return `${nickname} ( 所属部门：${deptName} )`
}

/** 处理减签 */
async function handleDeleteSign() {
  formLoading.value = true
  try {
    // 1.1 校验表单
    const valid = await deleteSignFormRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 1.2 提交减签
    const data = {
      id: deleteSignForm.deleteSignTaskId!,
      reason: deleteSignForm.reason
    }
    await deleteSignTask(data)
    message.success('减签成功')
    deleteSignFormRef.value?.resetFields()
    popOverVisible.value.deleteSign = false
    // 2 加载最新数据
    reload()
  } finally {
    formLoading.value = false
  }
}

/** 重新加载数据 */
function reload() {
  emit('success')
}

/** 任务是否为处理中状态 */
function isHandleTaskStatus() {
  let canHandle = false
  if (BpmTaskStatusEnum.RUNNING === runningTask.value?.status) {
    canHandle = true
  }
  return canHandle
}

/** 流程状态是否为结束状态 */
function isEndProcessStatus(status: number) {
  let isEndStatus = false
  if (
    BpmProcessInstanceStatus.APPROVE === status ||
    BpmProcessInstanceStatus.REJECT === status ||
    BpmProcessInstanceStatus.CANCEL === status
  ) {
    isEndStatus = true
  }
  return isEndStatus
}

/** 是否显示按钮 */
function isShowButton(btnType: BpmTaskOperationButtonTypeEnum): boolean {
  let isShow = true
  if (runningTask.value?.buttonsSetting && runningTask.value?.buttonsSetting[btnType]) {
    isShow = runningTask.value.buttonsSetting[btnType].enable
  }
  return isShow
}

/** 获取按钮的显示名称 */
function getButtonDisplayName(btnType: BpmTaskOperationButtonTypeEnum) {
  let displayName = OPERATION_BUTTON_NAME.get(btnType)
  if (runningTask.value?.buttonsSetting && runningTask.value?.buttonsSetting[btnType]) {
    displayName = runningTask.value.buttonsSetting[btnType].displayName
  }
  return displayName
}

/** 加载待办任务，初始化审批表单 */
function loadTodoTask(task: any) {
  // 节点表单按任务编号重挂，新实例挂载后回写 fApi；同一任务重新加载时组件复用，保留当前 fApi
  if (runningTask.value?.id !== task?.id) {
    approveFormFApi.value = {}
  }
  approveForm.value = {}
  runningTask.value = task
  // 切换任务时重置请求序号与 pending 重算，避免旧任务飞行中的请求/Promise 串到新任务
  nextApprovalRequestId += 1
  pendingNextNodesTask = null
  resetNextAssignees()
  reasonRequire.value = task?.reasonRequire ?? false
  nodeTypeName.value = task?.nodeType === BpmNodeTypeEnum.TRANSACTOR_NODE ? '办理' : '审批'
  // 处理 approve 表单
  if (task && task.formId && task.formConf) {
    const tempApproveForm: { option?: any; rule?: any; value?: any } = {}
    setPreviewConfAndFields(tempApproveForm, task.formConf, task.formFields, task.formVariables)
    // 为表单添加 onChange 事件，当表单值变化时，重新计算下一个节点的信息；网关分支可能依赖表单字段
    tempApproveForm.option.onChange = () => {
      // 弹窗打开时，才重新计算下一个节点的信息
      if (!popOverVisible.value.approve) {
        return
      }
      // useDebounceFn 会把前一次返回的 Promise reject 掉，需 catch 吞掉 'cancelled'
      pendingNextNodesTask = debouncedInitNextAssigneesFormField().catch(() => {})
    }
    approveForm.value = tempApproveForm
  } else {
    approveForm.value = {} // 占位，避免为空
  }
}

/** 校验流程表单 */
async function validateNormalForm() {
  if (props.processDefinition?.formType === BpmModelFormType.NORMAL) {
    let valid = true
    try {
      await props.normalFormApi?.validate()
    } catch {
      valid = false
    }
    return valid
  } else {
    return true
  }
}

/** 从可以编辑的流程表单字段，获取需要修改的流程实例的变量 */
function getUpdatedProcessInstanceVariables() {
  const variables = {}
  // 从流程表单（流程定义级别）中获取变量
  if (props.writableFields?.length && props.normalFormApi) {
    props.writableFields.forEach((field) => {
      variables[field] = props.normalFormApi.getValue(field)
    })
  }
  // 从节点表单（节点级别）中获取变量；通过 form-create 官方的 formData() 拿当前值
  const nodeFormData = approveFormFApi.value?.formData?.()
  if (nodeFormData) {
    Object.assign(variables, nodeFormData)
  }
  return variables
}

/** 处理签名完成 */
async function handleSignFinish(url: string) {
  approveReasonForm.signPicUrl = url
  await approveSignFormRef.value?.validate('change', () => undefined)
}

/** 审批表单初始化后，隐藏 form-create 自带的提交、重置按钮 */
watch(
  () => approveFormFApi.value,
  (val) => {
    val?.btn?.show(false)
    val?.resetBtn?.show(false)
  },
  {
    deep: true
  }
)

defineExpose({ loadTodoTask })
</script>

<template>
  <div
    class="h-50px bottom-10 text-14px flex items-center color-#32373c dark:color-#fff font-bold btn-container"
  >
    <!-- 【通过】按钮 -->
    <el-popover
      :visible="popOverVisible.approve"
      placement="top-end"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.APPROVE)
      "
    >
      <template #reference>
        <el-button plain type="success" @click="openPopover('approve')">
          <Icon icon="ep:select" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.APPROVE) }}
        </el-button>
      </template>
      <!-- 审批表单 -->
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="approveFormRef"
          :model="approveReasonForm"
          :rules="approveReasonRule"
          label-width="100px"
        >
          <el-card v-if="runningTask?.formId > 0" class="mb-15px !-mt-10px">
            <template #header>
              <span class="el-icon-picture-outline"> 填写表单【{{ runningTask?.formName }}】 </span>
            </template>
            <form-create
              :key="runningTask.id"
              v-model="approveForm.value"
              v-model:api="approveFormFApi"
              :option="approveForm.option"
              :rule="approveForm.rule"
            />
          </el-card>
          <el-form-item :label="`${nodeTypeName}意见`" prop="reason">
            <el-input
              v-model="approveReasonForm.reason"
              :placeholder="`请输入${nodeTypeName}意见`"
              type="textarea"
              :rows="4"
            />
          </el-form-item>
          <el-form-item label="上传附件/图片" prop="attachments">
            <FileUpload
              ref="approveUploadRef"
              v-model="approveReasonForm.attachments"
              :max-number="10"
              :accept="APPROVAL_ATTACHMENT_FILE_TYPES"
              :max-size="APPROVAL_ATTACHMENT_FILE_SIZE"
              :show-description="false"
            />
          </el-form-item>
          <el-form-item
            label="下一个节点的审批人"
            prop="nextAssignees"
            v-if="nextAssigneesActivityNode.length > 0"
          >
            <div class="ml-10px -mt-15px -mb-35px">
              <ProcessInstanceTimeline
                ref="nextAssigneesTimelineRef"
                :activity-nodes="nextAssigneesActivityNode"
                :show-status-icon="false"
                :enable-approve-user-select="true"
                @select-user-confirm="selectNextAssigneesConfirm"
              />
            </div>
          </el-form-item>
          <el-form-item
            v-if="runningTask.signEnable"
            label="签名"
            prop="signPicUrl"
            ref="approveSignFormRef"
          >
            <el-button @click="signRef?.open()">点击签名</el-button>
            <el-image
              class="w-90px h-40px ml-5px"
              v-if="approveReasonForm.signPicUrl"
              :src="approveReasonForm.signPicUrl"
              :preview-src-list="[approveReasonForm.signPicUrl]"
            />
          </el-form-item>
          <el-form-item>
            <el-button
              :disabled="formLoading"
              type="success"
              @click="handleAudit(true, approveFormRef)"
            >
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.APPROVE) }}
            </el-button>
            <el-button @click="closePopover('approve', approveFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【拒绝】按钮 -->
    <el-popover
      :visible="popOverVisible.reject"
      placement="top-end"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.REJECT)
      "
    >
      <template #reference>
        <el-button plain type="danger" @click="openPopover('reject')">
          <Icon icon="ep:close" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.REJECT) }}
        </el-button>
      </template>
      <!-- 审批表单 -->
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="rejectFormRef"
          :model="rejectReasonForm"
          :rules="rejectReasonRule"
          label-width="100px"
        >
          <el-form-item label="审批意见" prop="reason">
            <el-input
              v-model="rejectReasonForm.reason"
              placeholder="请输入审批意见"
              type="textarea"
              :rows="4"
            />
          </el-form-item>
          <el-form-item label="上传附件/图片" prop="attachments">
            <FileUpload
              ref="rejectUploadRef"
              v-model="rejectReasonForm.attachments"
              :max-number="10"
              :accept="APPROVAL_ATTACHMENT_FILE_TYPES"
              :max-size="APPROVAL_ATTACHMENT_FILE_SIZE"
              :show-description="false"
            />
          </el-form-item>
          <el-form-item>
            <el-button
              :disabled="formLoading"
              type="danger"
              @click="handleAudit(false, rejectFormRef)"
            >
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.REJECT) }}
            </el-button>
            <el-button @click="closePopover('reject', rejectFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【评论】按钮 -->
    <el-popover
      :visible="popOverVisible.comment"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="runningTask && isHandleTaskStatus()"
    >
      <template #reference>
        <el-button plain type="primary" @click="openPopover('comment')">
          <Icon icon="ep:chat-line-round" />&nbsp; 评论
        </el-button>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="commentFormRef"
          :model="commentForm"
          :rules="commentFormRule"
          label-width="100px"
        >
          <el-form-item label="评论内容" prop="message">
            <el-input
              v-model="commentForm.message"
              clearable
              placeholder="请输入评论内容"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleComment">
              提交
            </el-button>
            <el-button @click="closePopover('comment', commentFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【抄送】按钮 -->
    <el-popover
      :visible="popOverVisible.copy"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.COPY)
      "
    >
      <template #reference>
        <div @click="openPopover('copy')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="svg-icon:send" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.COPY) }}
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="copyFormRef"
          :model="copyForm"
          :rules="copyFormRule"
          label-width="100px"
        >
          <el-form-item label="抄送人" prop="copyUserIds">
            <el-select
              v-model="copyForm.copyUserIds"
              clearable
              style="width: 100%"
              multiple
              placeholder="请选择抄送人"
            >
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="抄送意见" prop="copyReason">
            <el-input
              v-model="copyForm.copyReason"
              clearable
              placeholder="请输入抄送意见"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleCopy">
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.COPY) }}
            </el-button>
            <el-button @click="closePopover('copy', copyFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【转办】按钮 -->
    <el-popover
      :visible="popOverVisible.transfer"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.TRANSFER)
      "
    >
      <template #reference>
        <div @click="openPopover('transfer')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="fa:share-square-o" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.TRANSFER) }}
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="transferFormRef"
          :model="transferForm"
          :rules="transferFormRule"
          label-width="100px"
        >
          <el-form-item label="新审批人" prop="assigneeUserId">
            <el-select v-model="transferForm.assigneeUserId" clearable style="width: 100%">
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="审批意见" prop="reason">
            <el-input
              v-model="transferForm.reason"
              clearable
              placeholder="请输入审批意见"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleTransfer()">
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.TRANSFER) }}
            </el-button>
            <el-button @click="closePopover('transfer', transferFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【委派】按钮 -->
    <el-popover
      :visible="popOverVisible.delegate"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.DELEGATE)
      "
    >
      <template #reference>
        <div @click="openPopover('delegate')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="ep:position" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.DELEGATE) }}
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="delegateFormRef"
          :model="delegateForm"
          :rules="delegateFormRule"
          label-width="100px"
        >
          <el-form-item label="接收人" prop="delegateUserId">
            <el-select v-model="delegateForm.delegateUserId" clearable style="width: 100%">
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="审批意见" prop="reason">
            <el-input
              v-model="delegateForm.reason"
              clearable
              placeholder="请输入审批意见"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleDelegate()">
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.DELEGATE) }}
            </el-button>
            <el-button @click="closePopover('delegate', delegateFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【加签】按钮 当前任务审批人为A，向前加签选了一个C，则需要C先审批，然后再是A审批，向后加签B，A审批完，需要B再审批完，才算完成这个任务节点 -->
    <el-popover
      :visible="popOverVisible.addSign"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.ADD_SIGN)
      "
    >
      <template #reference>
        <div @click="openPopover('addSign')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="ep:plus" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.ADD_SIGN) }}
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="addSignFormRef"
          :model="addSignForm"
          :rules="addSignFormRule"
          label-width="100px"
        >
          <el-form-item label="加签处理人" prop="addSignUserIds">
            <el-select v-model="addSignForm.addSignUserIds" multiple clearable style="width: 100%">
              <el-option
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="审批意见" prop="reason">
            <el-input
              v-model="addSignForm.reason"
              clearable
              placeholder="请输入审批意见"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleAddSign('before')">
              向前{{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.ADD_SIGN) }}
            </el-button>
            <el-button :disabled="formLoading" type="primary" @click="handleAddSign('after')">
              向后{{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.ADD_SIGN) }}
            </el-button>
            <el-button @click="closePopover('addSign', addSignFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【减签】按钮 -->
    <el-popover
      :visible="popOverVisible.deleteSign"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="runningTask?.children?.length > 0"
    >
      <template #reference>
        <div @click="openPopover('deleteSign')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="ep:semi-select" />&nbsp; 减签
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="deleteSignFormRef"
          :model="deleteSignForm"
          :rules="deleteSignFormRule"
          label-width="100px"
        >
          <el-form-item label="减签人员" prop="deleteSignTaskId">
            <el-select v-model="deleteSignForm.deleteSignTaskId" clearable style="width: 100%">
              <el-option
                v-for="item in runningTask.children"
                :key="item.id"
                :label="getDeleteSignUserLabel(item)"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="审批意见" prop="reason">
            <el-input
              v-model="deleteSignForm.reason"
              clearable
              placeholder="请输入审批意见"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleDeleteSign()">
              减签
            </el-button>
            <el-button @click="closePopover('deleteSign', deleteSignFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!-- 【退回】按钮 -->
    <el-popover
      :visible="popOverVisible.return"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        runningTask && isHandleTaskStatus() && isShowButton(BpmTaskOperationButtonTypeEnum.RETURN)
      "
    >
      <template #reference>
        <div @click="openPopover('return')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="ep:back" />&nbsp;
          {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.RETURN) }}
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="returnFormRef"
          :model="returnForm"
          :rules="returnFormRule"
          label-width="100px"
        >
          <el-form-item label="退回节点" prop="targetTaskDefinitionKey">
            <el-select v-model="returnForm.targetTaskDefinitionKey" clearable style="width: 100%">
              <el-option
                v-for="item in returnList"
                :key="item.taskDefinitionKey"
                :label="item.name"
                :value="item.taskDefinitionKey"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="退回理由" prop="returnReason">
            <el-input
              v-model="returnForm.returnReason"
              clearable
              placeholder="请输入退回理由"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleReturn()">
              {{ getButtonDisplayName(BpmTaskOperationButtonTypeEnum.RETURN) }}
            </el-button>
            <el-button @click="closePopover('return', returnFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>

    <!--【取消】按钮 这个对应发起人的取消, 只有发起人可以取消 -->
    <el-popover
      :visible="popOverVisible.cancel"
      placement="top-start"
      :width="420"
      trigger="click"
      v-if="
        userId === processInstance?.startUser?.id && !isEndProcessStatus(processInstance?.status)
      "
    >
      <template #reference>
        <div @click="openPopover('cancel')" class="hover-bg-gray-100 rounded-xl p-6px">
          <Icon :size="14" icon="fa:mail-reply" />&nbsp; 取消
        </div>
      </template>
      <div class="flex flex-col flex-1 pt-20px px-20px" v-loading="formLoading">
        <el-form
          label-position="top"
          class="mb-auto"
          ref="cancelFormRef"
          :model="cancelForm"
          :rules="cancelFormRule"
          label-width="100px"
        >
          <el-form-item label="取消理由" prop="cancelReason">
            <span class="text-#878c93 text-12px">&nbsp; 取消后，该审批流程将自动结束</span>
            <el-input
              v-model="cancelForm.cancelReason"
              clearable
              placeholder="请输入取消理由"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button :disabled="formLoading" type="primary" @click="handleCancel()">
              确认
            </el-button>
            <el-button @click="closePopover('cancel', cancelFormRef)"> 取消 </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-popover>
    <!-- 【再次提交】 按钮-->
    <div
      @click="handleReCreate()"
      class="hover-bg-gray-100 rounded-xl p-6px"
      v-if="
        userId === processInstance?.startUser?.id &&
        isEndProcessStatus(processInstance?.status) &&
        processDefinition?.formType === 10
      "
    >
      <Icon :size="14" icon="ep:refresh" />&nbsp; 再次提交
    </div>
  </div>

  <!-- 签名弹窗 -->
  <SignDialog ref="signRef" @success="handleSignFinish" />
</template>

<style lang="scss" scoped>
:deep(.el-affix--fixed) {
  background-color: var(--el-bg-color);
}

.btn-container {
  > div {
    display: flex;
    margin: 0 8px;
    cursor: pointer;
    align-items: center;

    &:hover {
      color: #6db5ff;
    }
  }
}
</style>
