<!-- 常用题组：插入到选中题目之后 -->
<script lang="ts" setup>
import type { SurveyTemplateQuestionContent, SurveyTemplateRespVO } from '@/api/survey/template'

import {
  deleteSurveyTemplate,
  getSimpleSurveyTemplatePage,
  getSurveyTemplate
} from '@/api/survey/template'
import { SurveyTemplateTypeEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { SurveyTemplateTagFilter } from '@/views/survey/template/components'

import { useDesigner } from '../composables/use-designer'

defineOptions({ name: 'SurveyDesignerQuestionGroup' })

const emit = defineEmits<{ save: [] }>()

const PAGE_SIZE = 20

const message = useMessage()
const { getInsertIndex, insertQuestions } = useDesigner()

let unmounted = false // 组件是否已经卸载
const loading = ref(false)
const failed = ref(false)
const actionLoading = ref(false) // 是否正在插入或删除
const total = ref(0)
const list = ref<SurveyTemplateRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: PAGE_SIZE,
  type: SurveyTemplateTypeEnum.QUESTION,
  name: '',
  tag: undefined as string | undefined
})
const tagFilterRef = ref<InstanceType<typeof SurveyTemplateTagFilter>>()

/** 按当前条件查询一页 */
function queryPage() {
  return getSimpleSurveyTemplatePage({
    ...queryParams,
    name: queryParams.name.trim() || undefined
  })
}

/** 查询题组列表 */
async function getList() {
  loading.value = true
  failed.value = false
  try {
    let data = await queryPage()
    // 末页的题组删完后，回到仍有数据的最后一页
    const lastPageNo = Math.max(1, Math.ceil(data.total / PAGE_SIZE))
    if (!unmounted && queryParams.pageNo > lastPageNo) {
      queryParams.pageNo = lastPageNo
      data = await queryPage()
    }
    if (unmounted) {
      return
    }
    list.value = data.list
    total.value = data.total
  } catch {
    // 由列表区域展示重试入口
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
async function handleQuery() {
  queryParams.pageNo = 1
  await getList()
}

/** 插入题组，题目与选项重新生成标识 */
async function handleInsert(item: SurveyTemplateRespVO) {
  if (actionLoading.value) {
    return
  }
  actionLoading.value = true
  try {
    const template = await getSurveyTemplate(item.id)
    if (unmounted) {
      return
    }
    if (!template?.content) {
      message.warning('题组不存在或已删除')
      await getList()
      return
    }
    const content = template.content as SurveyTemplateQuestionContent
    const questions = content.questions ?? []
    if (questions.length === 0) {
      message.warning('题组中没有题目')
      return
    }
    if (insertQuestions(questions, content.logicRules, getInsertIndex())) {
      message.success(`已添加 ${questions.length} 项，可以按撤销恢复`)
    }
  } finally {
    actionLoading.value = false
  }
}

/** 删除题组 */
async function handleDelete(item: SurveyTemplateRespVO) {
  if (actionLoading.value) {
    return
  }
  try {
    await message.delConfirm(`确定删除题组「${item.name}」吗？已插入问卷的题目不受影响。`)
  } catch {
    return
  }
  actionLoading.value = true
  try {
    await deleteSurveyTemplate(item.id)
    if (unmounted) {
      return
    }
    message.success('删除成功')
    await Promise.all([getList(), tagFilterRef.value?.reload()])
  } finally {
    actionLoading.value = false
  }
}

/** 新增题组后，刷新列表与标签 */
async function reload() {
  await Promise.all([handleQuery(), tagFilterRef.value?.reload()])
}

/** 初始化 */
onMounted(getList)

/** 组件卸载后，不再插入题组与刷新列表 */
onBeforeUnmount(() => {
  unmounted = true
})

/** 供父组件在新增题组后刷新 */
defineExpose({ reload })
</script>

<template>
  <div v-loading="loading || actionLoading" class="h-full flex flex-col">
    <div class="flex flex-none gap-8px p-12px">
      <ElInput
        v-model="queryParams.name"
        clearable
        placeholder="搜索题组"
        @keyup.enter="handleQuery"
        @clear="handleQuery"
      >
        <template #append>
          <ElButton title="搜索题组" aria-label="搜索题组" @click="handleQuery">
            <Icon icon="ep:search" />
          </ElButton>
        </template>
      </ElInput>
      <ElButton
        v-if="checkPermi(['survey:template:create'])"
        title="把当前问卷的题目存为题组"
        @click="emit('save')"
      >
        新建
      </ElButton>
    </div>
    <SurveyTemplateTagFilter
      ref="tagFilterRef"
      v-model="queryParams.tag"
      :type="queryParams.type"
      class="mx-12px mb-12px flex-none"
      @change="handleQuery"
    />
    <ElScrollbar class="min-h-0 flex-1">
      <div class="px-12px pb-12px">
        <ElResult v-if="failed" icon="error" sub-title="题组加载失败">
          <template #extra><ElButton @click="getList">重试</ElButton></template>
        </ElResult>
        <template v-else>
          <div
            v-for="item in list"
            :key="item.id"
            class="mb-8px flex items-center gap-6px border border-[var(--el-border-color-lighter)] rounded-4px border-solid px-10px py-8px text-[var(--el-text-color-regular)] hover:border-[var(--el-color-primary)]"
          >
            <button
              type="button"
              class="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-inherit"
              :title="item.description || item.name"
              @click="handleInsert(item)"
            >
              <span class="block truncate text-13px">{{ item.name }}</span>
              <span class="text-12px text-[var(--el-text-color-secondary)]">
                {{ item.questionCount }} 题
              </span>
            </button>
            <ElButton
              v-if="checkPermi(['survey:template:delete'])"
              link
              title="删除题组"
              :aria-label="`删除题组${item.name}`"
              @click="handleDelete(item)"
            >
              <Icon icon="ep:delete" />
            </ElButton>
          </div>
          <ElEmpty
            v-if="!loading && list.length === 0"
            :image-size="60"
            description="没有匹配的题组"
          />
        </template>
      </div>
    </ElScrollbar>
    <ElPagination
      v-if="total > PAGE_SIZE"
      v-model:current-page="queryParams.pageNo"
      class="flex-none justify-center py-8px"
      :page-size="PAGE_SIZE"
      :pager-count="5"
      :total="total"
      size="small"
      layout="prev, pager, next"
      @current-change="getList"
    />
  </div>
</template>
