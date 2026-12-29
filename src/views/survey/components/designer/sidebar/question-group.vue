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

import { useDesigner } from '../composables/use-designer'
import { useQuestionGroup } from '../composables/use-question-group'

defineOptions({ name: 'SurveyDesignerQuestionGroup' })

const emit = defineEmits<{ save: [] }>()

const message = useMessage()
const { getInsertIndex, insertQuestions } = useDesigner()

const { loading, failed, total, list, queryParams, getList, handleQuery } = useQuestionGroup(
  SurveyTemplateTypeEnum.QUESTION,
  getSimpleSurveyTemplatePage
)

/** 插入题组，题目与选项重新生成标识 */
async function handleInsert(item: SurveyTemplateRespVO) {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const template = await getSurveyTemplate(item.id)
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
    loading.value = false
  }
}

/** 删除题组 */
async function handleDelete(item: SurveyTemplateRespVO) {
  if (loading.value) {
    return
  }
  try {
    await message.delConfirm(`确定删除题组「${item.name}」吗？已插入问卷的题目不受影响。`)
  } catch {
    return
  }
  loading.value = true
  try {
    await deleteSurveyTemplate(item.id)
    message.success('删除成功')
    await getList()
  } finally {
    loading.value = false
  }
}

onMounted(getList)

/** 供父组件在新增题组后刷新 */
defineExpose({ reload: handleQuery })
</script>

<template>
  <div v-loading="loading" class="h-full flex flex-col">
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
    <ElScrollbar class="min-h-0 flex-1">
      <div class="px-12px pb-12px">
        <ElResult v-if="failed" icon="error" sub-title="题组加载失败">
          <template #extra><ElButton @click="getList">重试</ElButton></template>
        </ElResult>
        <template v-else>
          <div v-for="item in list" :key="item.id" class="group-item">
            <button
              type="button"
              class="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left"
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
      v-if="total > queryParams.pageSize!"
      v-model:current-page="queryParams.pageNo"
      class="flex-none justify-center py-8px"
      :page-size="queryParams.pageSize"
      :pager-count="5"
      :total="total"
      size="small"
      layout="prev, pager, next"
      @current-change="getList"
    />
  </div>
</template>

<style lang="scss" scoped>
.group-item {
  display: flex;
  padding: 8px 10px;
  margin-bottom: 8px;
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  align-items: center;
  gap: 6px;

  &:hover {
    border-color: var(--el-color-primary);
  }

  button {
    color: inherit;
  }
}
</style>
