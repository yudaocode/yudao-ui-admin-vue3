<script setup lang="ts">
import SimpleProcessModel from './simple-process-model.vue'
import { SimpleFlowNode, NODE_DEFAULT_TEXT } from './consts'
import { getForm } from '@/api/bpm/form'
import { handleTree } from '@/utils/tree'
import type { RoleRespVO } from '@/api/system/role'
import { getSimpleRoleList } from '@/api/system/role'
import type { DeptSimpleRespVO } from '@/api/system/dept'
import { getSimpleDeptList } from '@/api/system/dept'
import type { PostSimpleRespVO } from '@/api/system/post'
import { getSimplePostList } from '@/api/system/post'
import type { UserSimpleRespVO } from '@/api/system/user'
import { getSimpleUserList } from '@/api/system/user'
import { getSimpleUserGroupList } from '@/api/bpm/user-group'
import type { BpmUserGroupRespVO } from '@/api/bpm/user-group'
import { BpmModelFormType, BpmNodeIdEnum, BpmNodeTypeEnum } from '@/utils/constants'

defineOptions({
  name: 'SimpleProcessDesigner'
})

const emits = defineEmits(['success'])

const props = defineProps({
  modelName: {
    type: String,
    required: false
  },
  // 流程表单 ID
  modelFormId: {
    type: Number,
    required: false,
    default: undefined
  },
  // 表单类型
  modelFormType: {
    type: Number,
    required: false,
    default: BpmModelFormType.NORMAL
  },
  // 可发起流程的人员编号
  startUserIds: {
    type: Array,
    required: false
  },
  // 可发起流程的部门编号
  startDeptIds: {
    type: Array,
    required: false
  }
})

const processData = inject('processData') as Ref
const loading = ref(false)
const formFields = ref<string[]>([])
const formType = ref(props.modelFormType)

watch(
  () => props.modelFormType,
  (newVal) => {
    formType.value = newVal
  }
)

watch(
  () => props.modelFormId,
  async (newVal) => {
    if (newVal) {
      const form = await getForm(newVal)
      formFields.value = form?.fields
    } else {
      // 如果 modelFormId 为空，清空表单字段
      formFields.value = []
    }
  },
  { immediate: true }
)

const roleOptions = ref<RoleRespVO[]>([])
const postOptions = ref<PostSimpleRespVO[]>([])
const userOptions = ref<UserSimpleRespVO[]>([])
const deptOptions = ref<DeptSimpleRespVO[]>([])
const deptTreeOptions = ref()
const userGroupOptions = ref<BpmUserGroupRespVO[]>([])

provide('formFields', formFields)
provide('formType', formType)
provide('roleList', roleOptions)
provide('postList', postOptions)
provide('userList', userOptions)
provide('deptList', deptOptions)
provide('userGroupList', userGroupOptions)
provide('deptTree', deptTreeOptions)
provide('startUserIds', props.startUserIds)
provide('startDeptIds', props.startDeptIds)
provide('tasks', [])
provide('processInstance', {})

const processNodeTree = ref<SimpleFlowNode | undefined>()
provide('processNodeTree', processNodeTree)
const errorDialogVisible = ref(false)
let errorNodes: SimpleFlowNode[] = []

/** 添加更新模型的方法 */
function updateModel() {
  if (!processNodeTree.value) {
    processNodeTree.value = {
      name: '发起人',
      type: BpmNodeTypeEnum.START_USER_NODE,
      id: BpmNodeIdEnum.START_USER_NODE_ID,
      childNode: {
        id: BpmNodeIdEnum.END_EVENT_NODE_ID,
        name: '结束',
        type: BpmNodeTypeEnum.END_EVENT_NODE
      }
    }
    // 初始化时也触发一次保存
    saveSimpleFlowModel(processNodeTree.value)
  }
}

async function saveSimpleFlowModel(simpleModelNode: SimpleFlowNode) {
  if (!simpleModelNode) {
    return
  }

  try {
    processData.value = simpleModelNode
    // 导入等场景会替换整棵树，同步给 provide 的 processNodeTree，避免节点配置与校验使用旧树
    processNodeTree.value = simpleModelNode
    emits('success', simpleModelNode)
  } catch (error) {
    console.error('保存失败:', error)
  }
}

/** 校验节点设置。 暂时以 showText 为空 未节点错误配置 */
const validateNode = (node: SimpleFlowNode | undefined, errorNodes: SimpleFlowNode[]) => {
  if (node) {
    const { type, showText, conditionNodes } = node
    if (type == BpmNodeTypeEnum.END_EVENT_NODE) {
      return
    }
    if (type == BpmNodeTypeEnum.START_USER_NODE) {
      // 发起人节点暂时不用校验，直接校验孩子节点
      validateNode(node.childNode, errorNodes)
    }

    if (
      type === BpmNodeTypeEnum.USER_TASK_NODE ||
      type === BpmNodeTypeEnum.COPY_TASK_NODE ||
      type === BpmNodeTypeEnum.CONDITION_NODE
    ) {
      if (!showText) {
        errorNodes.push(node)
      }
      validateNode(node.childNode, errorNodes)
    }

    if (
      type == BpmNodeTypeEnum.CONDITION_BRANCH_NODE ||
      type == BpmNodeTypeEnum.PARALLEL_BRANCH_NODE ||
      type == BpmNodeTypeEnum.INCLUSIVE_BRANCH_NODE
    ) {
      // 分支节点
      // 1. 先校验各个分支
      conditionNodes?.forEach((item) => {
        validateNode(item, errorNodes)
      })
      // 2. 校验孩子节点
      validateNode(node.childNode, errorNodes)
    }
  }
}

/** 初始化 */
onMounted(async () => {
  try {
    loading.value = true
    // // 获取表单字段
    // if (props.modelId) {
    //   const bpmnModel = await getModel(props.modelId)
    //   if (bpmnModel) {
    //     formType.value = bpmnModel.formType
    //     if (formType.value === BpmModelFormType.NORMAL && bpmnModel.formId) {
    //       const bpmnForm = (await getForm(bpmnModel.formId)) as unknown as FormVO
    //       formFields.value = bpmnForm?.fields
    //     }
    //   }
    // }
    // 获得角色列表
    roleOptions.value = await getSimpleRoleList()
    // 获得岗位列表
    postOptions.value = await getSimplePostList()
    // 获得用户列表
    userOptions.value = await getSimpleUserList()
    // 获得部门列表
    deptOptions.value = await getSimpleDeptList()
    deptTreeOptions.value = handleTree(deptOptions.value, 'id')
    // 获取用户组列表
    userGroupOptions.value = await getSimpleUserGroupList()
    // 加载流程数据
    if (processData.value) {
      processNodeTree.value = processData?.value
    } else {
      updateModel()
    }
  } finally {
    loading.value = false
  }
})

defineExpose({})
</script>

<template>
  <div v-loading="loading" class="overflow-auto">
    <SimpleProcessModel
      ref="simpleProcessModelRef"
      v-if="processNodeTree"
      :flow-node="processNodeTree"
      :readonly="false"
      @save="saveSimpleFlowModel"
    />
    <Dialog v-model="errorDialogVisible" title="保存失败" width="400" :fullscreen="false">
      <div class="mb-2">以下节点内容不完善，请修改后保存</div>
      <div
        class="mb-3 b-rounded-1 bg-gray-100 p-2 line-height-normal"
        v-for="(item, index) in errorNodes"
        :key="index"
      >
        {{ item.name }} : {{ NODE_DEFAULT_TEXT.get(item.type) }}
      </div>
      <template #footer>
        <el-button type="primary" @click="errorDialogVisible = false">知道了</el-button>
      </template>
    </Dialog>
  </div>
</template>
