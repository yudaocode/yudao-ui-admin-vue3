<!-- 流程实例详情页 -->
<script lang="ts" setup>
import type { Api as FormCreateApi } from '@form-create/element-ui'

import type { BpmApprovalDetailActivityNode } from '@/api/bpm/process-instance'
import type { UserSimpleRespVO } from '@/api/system/user'

import {
  getApprovalDetail as getApprovalDetailApi,
  getProcessInstanceBpmnModelView
} from '@/api/bpm/process-instance'
import { resubmitTask } from '@/api/bpm/task'
import { getSimpleUserList } from '@/api/system/user'
import approveSvg from '@/assets/svgs/bpm/approve.svg'
import cancelSvg from '@/assets/svgs/bpm/cancel.svg'
import rejectSvg from '@/assets/svgs/bpm/reject.svg'
import runningSvg from '@/assets/svgs/bpm/running.svg'
import { FieldPermissionType } from '@/views/bpm/components/simple-process-design/consts'
import {
  applySubFormsPermission,
  hasSubForm,
  isSubFieldPermissionField
} from '@/views/bpm/components/simple-process-design/utils'
import { useFormCreate } from '@/plugins/formCreate'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { DICT_TYPE, BpmModelFormType, BpmModelType, BpmTaskStatusEnum } from '@/utils/constants'
import { setPreviewConfAndFields } from '@/components/form-create'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { registerComponent } from '@/utils/router-helper'
import {
  ProcessInstanceBpmnViewer,
  ProcessInstanceSimpleViewer,
  ProcessInstanceTimeline
} from '@/views/bpm/processInstance/components'

import ProcessInstanceCommentList from './modules/comment-list.vue'
import ProcessInstanceOperationButton from './modules/operation-button.vue'
import PrintDialog from './modules/process-print.vue'
import ProcessInstanceTaskList from './modules/task-list.vue'

defineOptions({ name: 'BpmProcessInstanceDetail' })
const props = defineProps<{
  id: string // 流程实例的编号
  taskId?: string // 任务编号
  activityId?: string // 流程活动编号，用于抄送查看
}>()

useFormCreate() // 按需安装 form-create，需在渲染表单之前
const message = useMessage()
const { push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()

const revisionTaskId = ref<string>() // 退回修改中的任务编号：当前用户是修改人时，由后端返回
const revisionId = ref<string>() // 退回修改的批次编号：重新提交时传递，避免过期的页面提交
const resubmitLoading = ref(false)
const processInstanceLoading = ref(false)
const processInstance = ref<any>({})
const processDefinition = ref<any>({})
const processModelView = ref<any>({})
const activityNodes = ref<BpmApprovalDetailActivityNode[]>([])
const BusinessFormComponent = ref<any>(null) // 业务表单的异步组件
const userOptions = ref<UserSimpleRespVO[]>([])
const activeTab = ref('form')
const operationButtonRef = ref<InstanceType<typeof ProcessInstanceOperationButton>>()
const commentListRef = ref<InstanceType<typeof ProcessInstanceCommentList>>()
const printRef = ref<InstanceType<typeof PrintDialog>>()
const auditIconsMap = {
  [BpmTaskStatusEnum.RUNNING]: runningSvg,
  [BpmTaskStatusEnum.APPROVE]: approveSvg,
  [BpmTaskStatusEnum.REJECT]: rejectSvg,
  [BpmTaskStatusEnum.CANCEL]: cancelSvg
}

const fApi = ref<FormCreateApi>()
const detailForm = ref({
  rule: [],
  option: {},
  value: {}
})
const writableFields: Array<string> = [] // 表单可以编辑的字段
const fieldsPermission = ref<Record<string, string>>() // 表单字段权限，打印时沿用

/** 加载流程实例详情 */
function getDetail() {
  // 加载审批详情
  getApprovalDetail()
  // 加载流程模型视图
  getProcessModelView()
}

/** 加载审批详情 */
async function getApprovalDetail() {
  processInstanceLoading.value = true
  try {
    const param = {
      processInstanceId: props.id,
      activityId: props.activityId,
      taskId: props.taskId
    }
    const data = await getApprovalDetailApi(param)
    if (!data) {
      message.error('查询不到审批详情信息！')
      return
    }
    if (!data.processDefinition || !data.processInstance) {
      message.error('查询不到流程信息！')
      return
    }
    processInstance.value = data.processInstance
    processDefinition.value = data.processDefinition
    revisionTaskId.value = data.revisionTaskId
    revisionId.value = data.revisionId

    // 设置表单信息
    if (processDefinition.value.formType === BpmModelFormType.NORMAL) {
      // 获取表单字段权限
      const formFieldsPermission = data.formFieldsPermission
      fieldsPermission.value = formFieldsPermission
      // 清空可编辑字段为空
      writableFields.splice(0)
      // 子表单的子字段权限需要在渲染前写入规则，所以包含子表单时，重新设置表单
      if (detailForm.value.rule?.length > 0 && !hasSubForm(detailForm.value.rule)) {
        // 避免刷新 form-create 显示不了
        detailForm.value.value = processInstance.value.formVariables
      } else {
        setPreviewConfAndFields(
          detailForm,
          processDefinition.value.formConf,
          processDefinition.value.formFields,
          processInstance.value.formVariables
        )
        applySubFormsPermission(detailForm.value.rule, formFieldsPermission)
      }
      nextTick().then(() => {
        fApi.value?.btn.show(false)
        fApi.value?.resetBtn.show(false)
        fApi.value?.disabled(true)
        // 设置表单字段权限
        if (formFieldsPermission) {
          Object.keys(formFieldsPermission)
            .filter((item) => !isSubFieldPermissionField(item)) // 子表单的子字段权限，已写入规则
            .forEach((item) => {
              setFieldPermission(item, formFieldsPermission[item])
            })
        }
      })
    } else {
      // 注意：data.processDefinition.formCustomViewPath 是组件的全路径，例如说：/crm/contract/detail/index.vue
      // 未配置查看路径时没有可渲染的业务表单，保留 undefined
      const formCustomViewPath = data.processDefinition.formCustomViewPath
      BusinessFormComponent.value = formCustomViewPath
        ? registerComponent(formCustomViewPath)
        : undefined
    }

    // 获取审批节点，显示 Timeline 的数据
    activityNodes.value = data.activityNodes

    // 获取待办任务显示操作按钮
    operationButtonRef.value?.loadTodoTask(data.todoTask)
  } finally {
    processInstanceLoading.value = false
  }
}

/** 加载流程模型视图 */
async function getProcessModelView() {
  if (BpmModelType.BPMN === processDefinition.value?.modelType) {
    // 重置，解决 BPMN 流程图刷新不会重新渲染问题
    processModelView.value = {
      bpmnXml: ''
    }
  }
  const data = await getProcessInstanceBpmnModelView(props.id)
  if (data) {
    processModelView.value = data
  }
}

/** 设置表单权限 */
function setFieldPermission(field: string, permission: string) {
  if (permission === FieldPermissionType.READ) {
    fApi.value?.disabled(true, field)
  }
  if (permission === FieldPermissionType.WRITE) {
    fApi.value?.disabled(false, field)
    // 加入可以编辑的字段。子字段全部隐藏的子表单已经隐藏，不加入，避免提交看不到的值
    if (!fApi.value?.getRule(field)?.hidden) {
      writableFields.push(field)
    }
  }
  if (permission === FieldPermissionType.NONE) {
    fApi.value?.hidden(true, field)
  }
}

/** 操作成功后刷新 */
function refresh() {
  // 重新加载详情
  getDetail()
  // 重新加载评论
  commentListRef.value?.getList()
}

/** 退回修改后，重新提交 */
async function handleResubmit() {
  if (!revisionTaskId.value) {
    return
  }
  // 校验流程表单
  try {
    await fApi.value?.validate()
  } catch {
    message.warning('表单校验不通过，请先完善表单!!')
    return
  }
  resubmitLoading.value = true
  try {
    // 只提交可编辑的字段，后端会按退回目标节点的表单字段权限校验
    const variables: Record<string, any> = {}
    writableFields.forEach((field) => {
      variables[field] = fApi.value?.getValue(field)
    })
    await resubmitTask({
      taskId: revisionTaskId.value,
      revisionId: revisionId.value!,
      variables
    })
    message.success('重新提交成功，等待审批人继续审批')
    // 只有待办权限的修改人，提交后不能再查看该流程详情，所以关闭当前页，回到待办列表
    if (!checkPermi(['bpm:process-instance:query'])) {
      delView(unref(currentRoute))
      await push({ name: 'BpmTodoTask' })
      return
    }
    // 刷新后，后端不再返回 revisionTaskId，切换回普通的操作栏
    refresh()
  } finally {
    resubmitLoading.value = false
  }
}

/** 打印流程实例 */
async function handlePrint() {
  printRef.value?.open(props.id, fieldsPermission.value)
}

/** 初始化 */
onMounted(async () => {
  getDetail()
  userOptions.value = await getSimpleUserList()
})
</script>

<template>
  <ContentWrap :bodyStyle="{ padding: '10px 20px 0' }" class="position-relative">
    <div class="processInstance-wrap-main">
      <el-scrollbar>
        <img
          class="position-absolute right-20px"
          width="150"
          :src="auditIconsMap[processInstance.status]"
          alt=""
        />
        <div class="flex">
          <div class="text-#878c93 h-15px">编号：{{ id }}</div>
          <Icon icon="ep:printer" class="ml-15px cursor-pointer" @click="handlePrint" />
        </div>
        <el-divider class="!my-8px" />
        <div class="flex items-center gap-5 mb-10px h-40px">
          <div class="text-26px font-bold mb-5px">{{ processInstance.name }}</div>
          <DictTag
            v-if="processInstance.status"
            :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
            :value="processInstance.status"
          />
        </div>

        <div class="flex items-center gap-5 mb-10px text-13px h-35px">
          <div
            class="bg-gray-100 h-35px rounded-3xl flex items-center p-8px gap-2 dark:color-gray-600"
          >
            <el-avatar
              :size="28"
              v-if="processInstance?.startUser?.avatar"
              :src="processInstance?.startUser?.avatar"
            />
            <el-avatar :size="28" v-else-if="processInstance?.startUser?.nickname">
              {{ processInstance?.startUser?.nickname.substring(0, 1) }}
            </el-avatar>
            {{ processInstance?.startUser?.nickname }}
          </div>
          <div class="text-#878c93"> {{ formatDateTime(processInstance.startTime) }} 提交 </div>
        </div>

        <el-tabs v-model="activeTab">
          <!-- 表单信息 -->
          <el-tab-pane label="审批详情" name="form">
            <div class="form-scroll-area">
              <el-scrollbar>
                <el-row :gutter="40">
                  <el-col :span="17" class="!flex !flex-col formCol">
                    <!-- 表单信息 -->
                    <div
                      v-loading="processInstanceLoading"
                      class="form-box flex flex-col mb-30px flex-1"
                    >
                      <!-- 情况一：流程表单 -->
                      <div v-if="processDefinition?.formType === BpmModelFormType.NORMAL">
                        <form-create
                          v-model="detailForm.value"
                          v-model:api="fApi"
                          :option="detailForm.option"
                          :rule="detailForm.rule"
                        />
                      </div>
                      <!-- 情况二：业务表单 -->
                      <div v-if="processDefinition?.formType === BpmModelFormType.CUSTOM">
                        <BusinessFormComponent :id="processInstance.businessKey" />
                      </div>
                    </div>
                  </el-col>
                  <el-col :span="7">
                    <!-- 审批记录时间线 -->
                    <ProcessInstanceTimeline :activity-nodes="activityNodes" />
                  </el-col>
                </el-row>
              </el-scrollbar>
            </div>
          </el-tab-pane>

          <!-- 流程图 -->
          <el-tab-pane label="流程图" name="diagram" lazy>
            <div class="form-scroll-area">
              <ProcessInstanceSimpleViewer
                v-show="
                  processDefinition.modelType && processDefinition.modelType === BpmModelType.SIMPLE
                "
                :loading="processInstanceLoading"
                :model-view="processModelView"
              />
              <ProcessInstanceBpmnViewer
                v-show="
                  processDefinition.modelType && processDefinition.modelType === BpmModelType.BPMN
                "
                :loading="processInstanceLoading"
                :model-view="processModelView"
              />
            </div>
          </el-tab-pane>

          <!-- 流转记录 -->
          <el-tab-pane label="流转记录" name="record">
            <div class="form-scroll-area">
              <el-scrollbar>
                <ProcessInstanceTaskList :loading="processInstanceLoading" :id="id" />
              </el-scrollbar>
            </div>
          </el-tab-pane>

          <!-- 流程评论 -->
          <el-tab-pane label="流程评论" name="comment">
            <div class="form-scroll-area">
              <el-scrollbar>
                <ProcessInstanceCommentList
                  ref="commentListRef"
                  :loading="processInstanceLoading"
                  :id="id"
                />
              </el-scrollbar>
            </div>
          </el-tab-pane>
        </el-tabs>

        <div class="b-t-solid border-t-1px border-[var(--el-border-color)]">
          <!-- 操作栏按钮 -->
          <ProcessInstanceOperationButton
            v-show="!revisionTaskId"
            ref="operationButtonRef"
            :process-instance="processInstance"
            :process-definition="processDefinition"
            :userOptions="userOptions"
            :normal-form="detailForm"
            :normal-form-api="fApi"
            :writable-fields="writableFields"
            @success="refresh"
          />
          <!-- 退回修改：当前用户是修改人时，修改表单后重新提交 -->
          <div
            v-if="revisionTaskId && checkPermi(['bpm:task:update', 'bpm:process-instance:query'])"
            class="h-50px flex items-center"
          >
            <el-button type="primary" :loading="resubmitLoading" @click="handleResubmit">
              <Icon icon="ep:promotion" />&nbsp; 重新提交
            </el-button>
          </div>
        </div>
      </el-scrollbar>
    </div>
  </ContentWrap>

  <!-- 打印预览弹窗 -->
  <PrintDialog ref="printRef" />
</template>

<style lang="scss" scoped>
$wrap-padding-height: 20px;
$wrap-margin-height: 15px;
$button-height: 51px;
$process-header-height: 194px;

.processInstance-wrap-main {
  height: calc(
    100vh - var(--top-tool-height) - var(--tags-view-height) - var(--app-footer-height) - 35px
  );
  max-height: calc(
    100vh - var(--top-tool-height) - var(--tags-view-height) - var(--app-footer-height) - 35px
  );
  overflow: auto;

  .form-scroll-area {
    display: flex;
    height: calc(
      100vh - var(--top-tool-height) - var(--tags-view-height) - var(--app-footer-height) - 35px -
        $process-header-height - 40px
    );
    max-height: calc(
      100vh - var(--top-tool-height) - var(--tags-view-height) - var(--app-footer-height) - 35px -
        $process-header-height - 40px
    );
    overflow: auto;
    flex-direction: column;

    :deep(.box-card) {
      height: 100%;
      flex: 1;

      .el-card__body {
        height: 100%;
        padding: 0;
      }
    }
  }
}

.form-box {
  :deep(.el-card) {
    border: none;
  }
}
</style>
