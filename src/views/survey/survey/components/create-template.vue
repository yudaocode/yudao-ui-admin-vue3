<!-- 创建问卷：选择模板 -->
<script lang="ts" setup>
import type { SurveyTemplatePageReqVO, SurveyTemplateRespVO } from '@/api/survey/template'

import { getSimpleSurveyTemplatePage } from '@/api/survey/template'
import { DICT_TYPE, SurveyTemplateTypeEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { SurveyTemplateTagFilter } from '@/views/survey/template/components'

defineOptions({ name: 'SurveyCreateTemplate' })
const selected = defineModel<SurveyTemplateRespVO | undefined>()

const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyTemplateRespVO[]>([])
const queryParams = reactive<SurveyTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 8,
  type: SurveyTemplateTypeEnum.SURVEY,
  name: undefined,
  category: undefined,
  tag: undefined
})

/** 刷新模板 */
async function handleRefresh() {
  loading.value = true
  failed.value = false
  const { tag } = queryParams
  try {
    const data = await getSimpleSurveyTemplatePage(queryParams)
    // 切换标签后，忽略之前标签的结果
    if (tag === queryParams.tag) {
      list.value = data.list
      total.value = data.total
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索模板 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="w-full">
    <div class="mb-10px flex gap-10px">
      <ElInput
        v-model="queryParams.name"
        placeholder="搜索模板名称"
        clearable
        class="!w-200px"
        @keyup.enter="handleQuery"
        @clear="handleQuery"
      />
      <ElSelect
        v-model="queryParams.category"
        placeholder="全部分类"
        clearable
        class="!w-140px"
        @change="handleQuery"
      >
        <ElOption
          v-for="dict in getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
      <ElButton @click="handleQuery">搜索</ElButton>
    </div>
    <SurveyTemplateTagFilter
      v-model="queryParams.tag"
      :type="queryParams.type"
      class="mb-10px"
      @change="handleQuery"
    />
    <div v-loading="loading" class="min-h-180px">
      <div v-if="failed" class="pt-60px text-center">
        <ElButton @click="handleRefresh">重新加载模板</ElButton>
      </div>
      <ElEmpty
        v-else-if="!loading && list.length === 0"
        description="没有匹配的模板"
        :image-size="70"
      />
      <div v-else class="grid grid-cols-2 gap-10px">
        <button
          v-for="item in list"
          :key="item.id"
          type="button"
          class="min-w-0 flex flex-col cursor-pointer border rounded-4px border-solid px-12px py-10px text-left leading-20px focus-visible:border-[var(--el-color-primary)] hover:border-[var(--el-color-primary)] focus-visible:outline-none"
          :class="
            selected?.id === item.id
              ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)]'
              : 'border-[var(--el-border-color)] bg-[var(--el-bg-color)]'
          "
          @click="selected = item"
        >
          <span class="w-full flex items-center justify-between gap-8px">
            <span class="truncate text-14px font-600" :title="item.name">{{ item.name }}</span>
            <span class="flex-none text-12px text-[var(--el-text-color-secondary)]">
              {{ item.questionCount }} 题
            </span>
          </span>
          <span class="mt-4px w-full truncate text-12px text-[var(--el-text-color-secondary)]">
            {{ item.description }}
          </span>
        </button>
      </div>
    </div>
    <ElPagination
      v-if="total > queryParams.pageSize!"
      v-model:current-page="queryParams.pageNo"
      class="mt-10px justify-end"
      :page-size="queryParams.pageSize"
      :total="total"
      size="small"
      layout="total, prev, pager, next"
      @current-change="handleRefresh"
    />
  </div>
</template>
