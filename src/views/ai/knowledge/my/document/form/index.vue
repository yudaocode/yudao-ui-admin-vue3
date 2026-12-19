<!-- 知识库文档导入页：新增导入，或修改已有文档的分段规则 -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'

import { useRoute, useRouter } from 'vue-router'

import { pick } from 'lodash-es'

import { useTagsViewStore } from '@/store/modules/tagsView'
import { getKnowledgeDocument } from '@/api/ai/knowledge/document'
import { getKnowledge } from '@/api/ai/knowledge'
import { KnowledgeChunkStrategyEnum } from '@/utils/constants'

import UploadStep from './modules/upload-step.vue'
import SplitStep from './modules/split-step.vue'
import ProcessStep from './modules/process-step.vue'

const { delView } = useTagsViewStore()
const route = useRoute()
const router = useRouter()

// 组件引用
const uploadDocumentRef = ref<InstanceType<typeof UploadStep>>()
const documentSegmentRef = ref<InstanceType<typeof SplitStep>>()
const processCompleteRef = ref<InstanceType<typeof ProcessStep>>()
const currentStep = ref(0)
const steps = [{ title: '导入来源' }, { title: '导入规则' }, { title: '提交导入' }]
const knowledge = ref<AiKnowledgeRespVO>() // 知识库，用于只读展示解析设置
const formData = ref({
  knowledgeId: undefined as any, // 知识库编号
  id: undefined as any, // 编辑的文档编号(documentId)
  chunkStrategy: KnowledgeChunkStrategyEnum.AUTO, // 分段方式
  chunkMaxTokens: 500, // 分段最大 token 数
  chunkOverlapTokens: undefined as number | undefined, // 分段重叠 token 数，留空按切分器默认值
  delimiter: undefined as string | undefined, // 分隔符
  chunkRegex: undefined as string | undefined, // 分段正则
  chunkModelId: undefined as number | undefined, // 智能分段模型
  documentIds: [] as number[], // 提交后实际导入的文档编号
  importItems: [] as any[], // 提交后每个文件的导入结果
  list: [] as Array<{
    id?: number // 文档编号
    name: string // 文档名称
    url: string // 文档 URL
    source?: number // 来源：10 上传；20 远程链接
    chunks?: Array<{
      content?: string
      contentLength?: number
      tokens?: number
    }>
    processStatus?: number
    chunkCount?: number
    processErrorMessage?: string
    actionLabel?: string
  }> // 用于存储导入的文件列表
})

provide('parent', getCurrentInstance()) // 提供 parent 给子组件使用

/** 初始化数据 */
async function initData() {
  // 【新增场景】从路由参数中获取知识库 ID
  if (route.query.knowledgeId) {
    formData.value.knowledgeId = route.query.knowledgeId as any
  }

  // 【修改场景】从路由参数中获取文档 ID，只改分段规则
  const documentId = route.query.id
  if (documentId) {
    const document = await getKnowledgeDocument(documentId as any)
    Object.assign(
      formData.value,
      pick(document, [
        'id',
        'knowledgeId',
        'chunkStrategy',
        'chunkMaxTokens',
        'chunkOverlapTokens',
        'delimiter',
        'chunkRegex',
        'chunkModelId'
      ])
    )
    formData.value.list = [
      { id: document.id, name: document.name, url: document.url as string, source: document.source }
    ]
    // 进入下一步
    goToNextStep()
  }
  // 解析设置只读展示
  if (formData.value.knowledgeId) {
    knowledge.value = await getKnowledge(formData.value.knowledgeId)
  }
}

/** 切换到下一步 */
function goToNextStep() {
  if (currentStep.value < steps.length - 1) {
    currentStep.value++
  }
}

/** 切换到上一步 */
function goToPrevStep() {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

/** 返回列表页 */
function handleBack() {
  // 先删除当前页签
  delView(unref(router.currentRoute))
  // 跳转到列表页
  router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: formData.value.knowledgeId } })
}

/** 初始化 */
onMounted(initData)

/** 卸载 */
onBeforeUnmount(() => {
  // 清理所有的引用
  uploadDocumentRef.value = undefined
  documentSegmentRef.value = undefined
  processCompleteRef.value = undefined
})

/** 暴露方法给子组件使用 */
defineExpose({
  goToNextStep,
  goToPrevStep,
  handleBack
})
</script>

<template>
  <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
  <ContentWrap class="relative">
    <div class="mx-auto">
      <!-- 头部导航栏 -->
      <div
        class="absolute top-0 left-0 right-0 h-50px bg-white border-b border-b-solid border-b-[#dcdfe6] z-10 flex items-center px-20px"
      >
        <!-- 左侧标题 -->
        <div class="w-200px flex items-center overflow-hidden">
          <Icon icon="ep:arrow-left" class="cursor-pointer flex-shrink-0" @click="handleBack" />
          <span class="ml-10px text-16px truncate">
            {{ formData.id ? '修改文档分段规则' : '导入知识库文档' }}
          </span>
        </div>

        <!-- 步骤条 -->
        <div class="flex-1 flex items-center justify-center h-full">
          <div class="w-400px flex items-center justify-between h-full">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="flex items-center mx-15px relative h-full"
              :class="[
                currentStep === index
                  ? 'text-[#3473ff] border-[#3473ff] border-b-2 border-b-solid'
                  : 'text-gray-500'
              ]"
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

        <!-- 右侧占位：与左侧标题等宽，保持步骤条居中 -->
        <div class="w-200px flex items-center justify-end gap-2"> </div>
      </div>

      <!-- 主体内容 -->
      <div class="mt-50px">
        <!-- 第一步：上传文档 -->
        <div v-if="currentStep === 0" class="mx-auto w-760px">
          <UploadStep v-model="formData" ref="uploadDocumentRef" />
        </div>

        <!-- 第二步：文档分段 -->
        <div v-if="currentStep === 1" class="mx-auto w-760px">
          <SplitStep v-model="formData" :knowledge="knowledge" ref="documentSegmentRef" />
        </div>

        <!-- 第三步：处理并完成 -->
        <div v-if="currentStep === 2" class="mx-auto w-760px">
          <ProcessStep :model-value="formData" ref="processCompleteRef" />
        </div>
      </div>
    </div>
  </ContentWrap>
</template>
