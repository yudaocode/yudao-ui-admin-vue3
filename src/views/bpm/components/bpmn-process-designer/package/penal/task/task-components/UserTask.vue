<script lang="ts" setup>
import type { RoleRespVO } from '@/api/system/role'
import type { PostSimpleRespVO } from '@/api/system/post'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { BpmUserGroupRespVO } from '@/api/bpm/user-group'
import type { BpmProcessExpressionRespVO } from '@/api/bpm/process-expression'

import {
  CANDIDATE_STRATEGY,
  MULTI_LEVEL_DEPT
} from '@/views/bpm/components/simple-process-design/consts'
import { BpmCandidateStrategyEnum, BpmFieldPermissionType } from '@/utils/constants'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, handleTree } from '@/utils/tree'
import { getSimpleRoleList } from '@/api/system/role'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimplePostList } from '@/api/system/post'
import { getSimpleUserList } from '@/api/system/user'
import { getSimpleUserGroupList } from '@/api/bpm/user-group'
import { useFormFieldsPermission } from '@/views/bpm/components/simple-process-design/node'

import { getOtherExtensions } from '../../../utils'
import ProcessExpressionDialog from './ProcessExpressionDialog.vue'

defineOptions({ name: 'UserTask' })
const props = defineProps({
  id: String,
  type: String
})
const prefix = inject('prefix')
type CandidateParam = Array<string | number> | string | number
type UserTaskForm = {
  candidateStrategy?: BpmCandidateStrategyEnum
  candidateParam: CandidateParam
  skipExpression: string
}
const userTaskForm = ref<UserTaskForm>({
  candidateStrategy: undefined, // 分配规则
  candidateParam: [], // 分配选项
  skipExpression: '' // 跳过表达式
})
const bpmnElement = ref()

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances
}

const roleOptions = ref<RoleRespVO[]>([])
const deptTreeOptions = ref()
const postOptions = ref<(PostSimpleRespVO & { disabled: boolean })[]>([])
const userOptions = ref<UserSimpleRespVO[]>([])
const userGroupOptions = ref<(BpmUserGroupRespVO & { disabled: boolean })[]>([])

const { formFieldOptions } = useFormFieldsPermission(BpmFieldPermissionType.READ)
const userFieldOnFormOptions = computed(() => {
  return formFieldOptions.filter((item) => item.type === 'UserSelect')
}) // 表单内用户字段选项, 必须是必填和用户选择器
const deptFieldOnFormOptions = computed(() => {
  return formFieldOptions.filter((item) => item.type === 'DeptSelect')
}) // 表单内部门字段选项, 必须是必填和部门选择器

const deptLevel = ref(1)
const deptLevelLabel = computed(() => {
  let label = '部门负责人来源'
  if (userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER) {
    label = label + '(指定部门向上)'
  } else if (userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER) {
    label = label + '(表单内部门向上)'
  } else {
    label = label + '(发起人部门向上)'
  }
  return label
})

/** 加载用户任务配置 */
function resetTaskForm() {
  const businessObject = bpmnElement.value.businessObject
  if (!businessObject) {
    return
  }

  const extensionElements =
    businessObject?.extensionElements ??
    bpmnInstances().moddle.create('bpmn:ExtensionElements', { values: [] })
  userTaskForm.value.candidateStrategy = extensionElements.values?.filter(
    (ex) => ex.$type === `${prefix}:CandidateStrategy`
  )?.[0]?.value
  const candidateParamStr = extensionElements.values?.filter(
    (ex) => ex.$type === `${prefix}:CandidateParam`
  )?.[0]?.value
  if (candidateParamStr && candidateParamStr.length > 0) {
    if (userTaskForm.value.candidateStrategy === BpmCandidateStrategyEnum.EXPRESSION) {
      // 特殊：流程表达式，只有一个 input 输入框
      userTaskForm.value.candidateParam = [candidateParamStr]
    } else if (
      userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
    ) {
      // 特殊：多级不部门负责人，需要通过'|'分割
      userTaskForm.value.candidateParam = candidateParamStr
        .split('|')[0]
        .split(',')
        .map((item) => {
          // 如果数字超出了最大安全整数范围，则将其作为字符串处理
          let num = Number(item)
          return num >= Number.MAX_SAFE_INTEGER || num <= -Number.MAX_SAFE_INTEGER ? item : num
        })
      deptLevel.value = +candidateParamStr.split('|')[1]
    } else if (
      userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
      userTaskForm.value.candidateStrategy ==
        BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER
    ) {
      userTaskForm.value.candidateParam = +candidateParamStr
      deptLevel.value = +candidateParamStr
    } else if (userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER) {
      userTaskForm.value.candidateParam = candidateParamStr.split('|')[0]
      deptLevel.value = +candidateParamStr.split('|')[1]
    } else {
      userTaskForm.value.candidateParam = candidateParamStr.split(',').map((item) => {
        // 如果数字超出了最大安全整数范围，则将其作为字符串处理
        let num = Number(item)
        return num >= Number.MAX_SAFE_INTEGER || num <= -Number.MAX_SAFE_INTEGER ? item : num
      })
    }
  } else {
    userTaskForm.value.candidateParam = []
  }

  // 跳过表达式
  if (businessObject.skipExpression != undefined) {
    userTaskForm.value.skipExpression = businessObject.skipExpression
  } else {
    userTaskForm.value.skipExpression = ''
  }

  // 改用通过extensionElements来存储数据
  return
  if (businessObject.candidateStrategy != undefined) {
    userTaskForm.value.candidateStrategy = parseInt(businessObject.candidateStrategy) as any
  } else {
    userTaskForm.value.candidateStrategy = undefined
  }
  if (businessObject.candidateParam && businessObject.candidateParam.length > 0) {
    if (userTaskForm.value.candidateStrategy === 60) {
      // 特殊：流程表达式，只有一个 input 输入框
      userTaskForm.value.candidateParam = [businessObject.candidateParam]
    } else {
      userTaskForm.value.candidateParam = businessObject.candidateParam
        .split(',')
        .map((item) => item)
    }
  } else {
    userTaskForm.value.candidateParam = []
  }
}

/** 更新 candidateStrategy 字段时，需要清空 candidateParam，并触发 bpmn 图更新 */
function changeCandidateStrategy() {
  userTaskForm.value.candidateParam = []
  deptLevel.value = 1
  // 注释 by 芋艿：这个交互很多用户反馈费解，https://t.zsxq.com/xNmas 所以暂时屏蔽
  // if (userTaskForm.value.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER) {
  //   // 特殊处理表单内用户字段，当只有发起人选项时应选中发起人
  //   if (!userFieldOnFormOptions.value || userFieldOnFormOptions.value.length <= 1) {
  //     userTaskForm.value.candidateStrategy = BpmCandidateStrategyEnum.START_USER
  //   }
  // }
  updateElementTask()
}

/** 选中某个 options 时候，更新 bpmn 图  */
function updateElementTask() {
  let candidateParam =
    userTaskForm.value.candidateParam instanceof Array
      ? userTaskForm.value.candidateParam.join(',')
      : userTaskForm.value.candidateParam

  // 特殊处理多级部门情况
  if (
    userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
    userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER
  ) {
    candidateParam += '|' + deptLevel.value
  }
  // 特殊处理发起人部门负责人、发起人连续部门负责人
  if (
    userTaskForm.value.candidateStrategy == BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
    userTaskForm.value.candidateStrategy ==
      BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER
  ) {
    candidateParam = deptLevel.value + ''
  }

  const extensions = bpmnInstances().moddle.create('bpmn:ExtensionElements', {
    values: [
      ...getOtherExtensions(bpmnElement.value, [
        `${prefix}:CandidateStrategy`,
        `${prefix}:CandidateParam`
      ]),
      bpmnInstances().moddle.create(`${prefix}:CandidateStrategy`, {
        value: userTaskForm.value.candidateStrategy
      }),
      bpmnInstances().moddle.create(`${prefix}:CandidateParam`, {
        value: candidateParam
      })
    ]
  })
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    extensionElements: extensions
  })
}

/** 更新跳过表达式 */
function updateSkipExpression() {
  if (userTaskForm.value.skipExpression && userTaskForm.value.skipExpression !== '') {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      skipExpression: userTaskForm.value.skipExpression
    })
  } else {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      skipExpression: null
    })
  }
}

const processExpressionDialogRef = ref<InstanceType<typeof ProcessExpressionDialog>>()
/** 打开监听器弹窗 */
async function openProcessExpressionDialog() {
  processExpressionDialogRef.value?.open()
}

/** 选择流程表达式 */
function selectProcessExpression(expression: BpmProcessExpressionRespVO) {
  userTaskForm.value.candidateParam = [expression.expression]
  updateElementTask()
}

/** 切换表单内用户字段 */
function handleFormUserChange(e) {
  if (e === 'PROCESS_START_USER_ID') {
    userTaskForm.value.candidateParam = []
    userTaskForm.value.candidateStrategy = BpmCandidateStrategyEnum.START_USER
  }
  updateElementTask()
}

watch(
  () => props.id,
  () => {
    bpmnElement.value = bpmnInstances().bpmnElement
    nextTick(() => {
      resetTaskForm()
    })
  },
  { immediate: true }
)

/** 初始化 */
onMounted(async () => {
  // 获得角色列表
  roleOptions.value = await getSimpleRoleList()
  // 获得部门列表
  const deptOptions = await getSimpleDeptList()
  deptTreeOptions.value = handleTree(deptOptions, 'id')
  // 获得岗位列表
  postOptions.value = buildStatusOptions(await getSimplePostList())
  // 获得用户列表
  userOptions.value = await getSimpleUserList()
  // 获得用户组列表
  userGroupOptions.value = buildStatusOptions(await getSimpleUserGroupList())
})

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null
})
</script>

<template>
  <ElForm label-width="120px">
    <ElFormItem label="规则类型" prop="candidateStrategy">
      <ElSelect
        v-model="userTaskForm.candidateStrategy"
        clearable
        style="width: 100%"
        @change="changeCandidateStrategy"
      >
        <ElOption
          v-for="(dict, index) in CANDIDATE_STRATEGY"
          :key="index"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.ROLE"
      label="指定角色"
      prop="candidateParam"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        multiple
        style="width: 100%"
        @change="updateElementTask"
      >
        <ElOption v-for="item in roleOptions" :key="item.id" :label="item.name" :value="item.id" />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.DEPT_MEMBER ||
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.DEPT_LEADER ||
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
      "
      label="指定部门"
      prop="candidateParam"
      span="24"
    >
      <ElTreeSelect
        ref="treeRef"
        v-model="userTaskForm.candidateParam"
        :data="deptTreeOptions"
        :props="defaultProps"
        empty-text="加载中，请稍后"
        multiple
        node-key="id"
        show-checkbox
        @change="updateElementTask"
      />
    </ElFormItem>
    <ElFormItem
      v-if="userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.POST"
      label="指定岗位"
      prop="candidateParam"
      span="24"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        multiple
        style="width: 100%"
        @change="updateElementTask"
      >
        <ElOption
          v-for="item in postOptions"
          :key="item.id"
          :label="item.name"
          :value="item.id"
          :disabled="item.disabled"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.USER"
      label="指定用户"
      prop="candidateParam"
      span="24"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        multiple
        style="width: 100%"
        @change="updateElementTask"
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
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.USER_GROUP"
      label="指定用户组"
      prop="candidateParam"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        multiple
        style="width: 100%"
        @change="updateElementTask"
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
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER"
      label="表单内用户字段"
      prop="formUser"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        style="width: 100%"
        @change="handleFormUserChange"
      >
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
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.FORM_DEPT_LEADER"
      label="表单内部门字段"
      prop="formDept"
    >
      <ElSelect
        v-model="userTaskForm.candidateParam"
        clearable
        style="width: 100%"
        @change="updateElementTask"
      >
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
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
        userTaskForm.candidateStrategy ==
          BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER ||
        userTaskForm.candidateStrategy == BpmCandidateStrategyEnum.FORM_DEPT_LEADER
      "
      :label="deptLevelLabel!"
      prop="deptLevel"
      span="24"
    >
      <ElSelect v-model="deptLevel" clearable @change="updateElementTask">
        <ElOption
          v-for="(item, index) in MULTI_LEVEL_DEPT"
          :key="index"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.EXPRESSION"
      label="流程表达式"
      prop="candidateParam"
    >
      <ElInput
        type="textarea"
        v-model="userTaskForm.candidateParam[0]"
        clearable
        style="width: 100%"
        @change="updateElementTask"
      />
      <ElButton
        class="!w-1/1 mt-5px"
        type="success"
        size="small"
        @click="openProcessExpressionDialog"
      >
        <Icon icon="ep:select" class="mr-1px" /> 选择表达式
      </ElButton>
      <!-- 选择弹窗 -->
      <ProcessExpressionDialog ref="processExpressionDialogRef" @select="selectProcessExpression" />
    </ElFormItem>

    <ElFormItem label="跳过表达式" prop="skipExpression">
      <ElInput
        type="textarea"
        v-model="userTaskForm.skipExpression"
        clearable
        style="width: 100%"
        @change="updateSkipExpression"
      />
    </ElFormItem>
  </ElForm>
</template>
