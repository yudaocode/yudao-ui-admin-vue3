<!-- 工作流新增和编辑页 -->
<script setup lang="ts">
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { createWorkflow, getWorkflow, updateWorkflow } from '@/api/ai1/workflow'
import BasicInfo from './modules/basic-info.vue'
import WorkflowDesign from './modules/workflow-design.vue'
import { isVueFlowGraph } from '@/views/ai1/workflow/utils'

const router = useRouter()
const { delView } = useTagsViewStore()
const route = useRoute()
const message = useMessage()

const basicInfoRef = ref<InstanceType<typeof BasicInfo>>() // 基本信息步骤
const workflowDesignRef = ref<InstanceType<typeof WorkflowDesign>>() // 工作流设计步骤

/** 校验基本信息：未通过时抛出异常 */
async function validateBasic() {
  await basicInfoRef.value?.validate()
}

/** 校验工作流设计：同步画布数据并做基础校验，未通过时抛出异常 */
async function validateWorkflow() {
  await workflowDesignRef.value?.validate()
}

const currentStep = ref(-1) // 当前步骤；-1 表示数据未加载完成
const steps = [
  { title: '基本信息', validator: validateBasic },
  { title: '工作流设计', validator: validateWorkflow }
] // 步骤及其校验：切换步骤、保存前依次执行

/** 工作流表单；graph 为已保存的图字符串，保存时以 workflowData 为准 */
const formData: any = ref({
  id: undefined,
  name: '',
  code: '',
  remark: '',
  graph: '',
  status: CommonStatusEnum.ENABLE
})
const workflowData = ref<any>({}) // 当前编辑的工作流图，提供给设计步骤读写
provide('workflowData', workflowData)

const GRAPH_UNREADABLE_MESSAGE = '工作流图无法读取，不能进入设计或保存'
/** 已保存的图非空但无法读取：禁止进入设计和保存，避免覆盖原数据 */
const graphUnreadable = ref(false)

/**
 * 加载已保存的工作流图
 *
 * 1. 空图（空串、null、没有节点）：按新图继续设计
 * 2. Vue Flow 图：正常编辑
 * 3. 其它（解析失败、不是对象、节点无法读取）：标记为无法读取
 */
function loadWorkflowGraph(graph?: string) {
  workflowData.value = {}
  if (!graph?.trim()) {
    return
  }
  let data: any
  try {
    data = JSON.parse(graph)
  } catch {
    graphUnreadable.value = true
    return
  }
  if (data === null) {
    return
  }
  const isObject = typeof data === 'object' && !Array.isArray(data)
  const noNodes =
    isObject && (data.nodes == null || (Array.isArray(data.nodes) && !data.nodes.length))
  if (noNodes || isVueFlowGraph(data)) {
    workflowData.value = data
    return
  }
  graphUnreadable.value = true
}

/** 图无法读取时提示，并返回 true */
function checkGraphUnreadable() {
  if (graphUnreadable.value) {
    message.error(GRAPH_UNREADABLE_MESSAGE)
  }
  return graphUnreadable.value
}

const actionType = route.params.type as string // 路由中的操作类型；update 时加载已保存的工作流
/** 初始化数据：修改时加载工作流与图，完成后进入第一步 */
async function initData() {
  // 编辑情况下，需要加载工作流配置
  if (actionType === 'update') {
    const workflowId = parseId(route.params.id)
    if (!workflowId) {
      message.warning('参数错误，工作流不能为空！')
      handleBack()
      return
    }
    formData.value = await getWorkflow(workflowId)
    loadWorkflowGraph(formData.value.graph)
    checkGraphUnreadable()
  }

  // 设置当前步骤
  currentStep.value = 0
}

/** 校验所有步骤数据是否完整 */
async function validateAllSteps() {
  try {
    // 基本信息校验
    try {
      await validateBasic()
    } catch (error) {
      currentStep.value = 0
      throw new Error('请完善基本信息')
    }

    // 工作流设计校验
    try {
      await validateWorkflow()
      // 设计步骤未打开过时，还没有可保存的图数据（新建或空图），需要先进入设计
      if (!isVueFlowGraph(workflowData.value)) {
        throw new Error('请设计工作流')
      }
    } catch (error) {
      currentStep.value = 1
      throw new Error((error as Error)?.message || '请完善工作流信息')
    }
    return true
  } catch (error) {
    throw error
  }
}

/** 保存操作 */
async function handleSave() {
  if (checkGraphUnreadable()) {
    return
  }
  // 保存前校验所有步骤的数据
  try {
    await validateAllSteps()
  } catch (error) {
    message.warning(error instanceof Error ? error.message : '请完善所有步骤的必填信息')
    return
  }

  // 更新表单数据
  const data = {
    ...formData.value,
    graph: JSON.stringify(workflowData.value)
  }
  if (actionType === 'update') {
    await updateWorkflow(data)
  } else {
    await createWorkflow(data)
  }

  // 保存成功，提示并跳转到列表页
  message.success('保存成功')
  delView(unref(router.currentRoute))
  await router.push({ name: 'AiWorkflow' })
}

/** 步骤切换处理 */
async function handleStepClick(index: number) {
  if (index === 1 && checkGraphUnreadable()) {
    return
  }
  try {
    if (index !== 0) {
      await validateBasic()
    }
    if (index !== 1) {
      await validateWorkflow()
    }

    // 切换步骤
    currentStep.value = index
  } catch (error) {
    console.error('步骤切换失败:', error)
    message.warning('请先完善当前步骤必填信息')
  }
}

/** 返回列表页 */
function handleBack() {
  // 先删除当前页签
  delView(unref(router.currentRoute))
  // 跳转到列表页
  router.push({ name: 'AiWorkflow' })
}

/** 初始化 */
onMounted(initData)
</script>

<template>
  <ContentWrap>
    <div class="mx-auto">
      <!-- 头部导航栏 -->
      <div
        class="absolute top-0 left-0 right-0 h-50px bg-white border-b border-b-solid border-b-[#dcdfe6] z-10 flex items-center px-20px"
      >
        <!-- 左侧标题 -->
        <div class="w-200px flex items-center overflow-hidden">
          <Icon icon="ep:arrow-left" class="cursor-pointer flex-shrink-0" @click="handleBack" />
          <span class="ml-10px text-16px truncate" :title="formData.name || '创建流程'">
            {{ formData.name || '创建流程' }}
          </span>
        </div>

        <!-- 步骤条 -->
        <div class="flex-1 flex items-center justify-center h-full">
          <div class="w-400px flex items-center justify-between h-full">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="flex items-center cursor-pointer mx-15px relative h-full"
              :class="[
                currentStep === index
                  ? 'text-[#3473ff] border-[#3473ff] border-b-2 border-b-solid'
                  : 'text-gray-500'
              ]"
              @click="handleStepClick(index)"
            >
              <div
                class="w-28px h-28px rounded-full flex items-center justify-center mr-8px border-2 border-solid text-15px"
                :class="[
                  currentStep === index
                    ? 'bg-[#3473ff] text-white border-[#3473ff]'
                    : 'border-gray-300 bg-white text-gray-500'
                ]"
              >
                {{ index + 1 }}
              </div>
              <span class="text-16px font-bold whitespace-nowrap">{{ step.title }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧按钮 -->
        <div class="w-200px flex items-center justify-end gap-2">
          <el-button type="primary" @click="handleSave"> 保 存 </el-button>
        </div>
      </div>

      <!-- 主体内容 -->
      <div class="mt-50px">
        <!-- 第一步：基本信息 -->
        <div v-if="currentStep === 0" class="mx-auto w-560px">
          <el-alert
            v-if="graphUnreadable"
            class="mb-15px"
            type="error"
            :title="GRAPH_UNREADABLE_MESSAGE"
            :closable="false"
            show-icon
          />
          <BasicInfo v-model="formData" ref="basicInfoRef" />
        </div>

        <!-- 第二步：工作流设计 -->
        <WorkflowDesign v-if="currentStep === 1" v-model="formData" ref="workflowDesignRef" />
      </div>
    </div>
  </ContentWrap>
</template>
