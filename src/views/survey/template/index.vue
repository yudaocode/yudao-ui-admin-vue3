<!-- 问卷模板：问卷模板、主题皮肤与常用题组 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'
import type {
  SurveyTemplatePageReqVO,
  SurveyTemplateQuestionContent,
  SurveyTemplateRespVO,
  SurveyTemplateSchemaContent
} from '@/api/survey/template'

import type { SurveyTemplateCommand } from './modules/template-card.vue'

import {
  copySurveyTemplate,
  deleteSurveyTemplate,
  getSurveyTemplate,
  getSurveyTemplatePage,
  updateSurveyTemplateStatus
} from '@/api/survey/template'
import {
  CommonStatusEnum,
  DICT_TYPE,
  SurveyQuestionTypeEnum,
  SurveyTemplateTypeEnum
} from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { createSchema, getQuestionTypeMeta, parseSchema } from '@/views/survey/components/schema'
import { SurveyCreateTemplateForm } from '@/views/survey/survey/components'
import { SurveyPreviewDialog } from '@/views/survey/survey/detail/components'

import { SurveyTemplateFromSurveyForm, SurveyTemplateTagFilter } from './components'
import SurveyTemplateForm from './modules/form.vue'
import SurveyTemplateCard from './modules/template-card.vue'

defineOptions({ name: 'SurveyTemplate' })

const message = useMessage()
const route = useRoute()
const router = useRouter()

const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyTemplateRespVO[]>([])
const queryParams = reactive<SurveyTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 12,
  type: getRouteType(),
  name: undefined,
  category: undefined,
  tag: undefined,
  status: undefined
})
const tagFilterRef = ref<InstanceType<typeof SurveyTemplateTagFilter>>()
const createTemplateFormRef = ref<InstanceType<typeof SurveyCreateTemplateForm>>()
const fromSurveyFormRef = ref<InstanceType<typeof SurveyTemplateFromSurveyForm>>()
const formRef = ref<InstanceType<typeof SurveyTemplateForm>>()
const previewRef = ref<InstanceType<typeof SurveyPreviewDialog>>()

/** 获取地址中的模板类型，缺省或无效时为问卷模板 */
function getRouteType(): number {
  const type = Object.values(SurveyTemplateTypeEnum).find(
    (item) => String(item) === route.query.tab
  )
  return type ?? SurveyTemplateTypeEnum.SURVEY
}

/** 查询列表 */
async function getList() {
  loading.value = true
  failed.value = false
  const { tag, type } = queryParams
  try {
    const data = await getSurveyTemplatePage(queryParams)
    // 切换页签或标签后，忽略之前条件的结果
    if (type === queryParams.type && tag === queryParams.tag) {
      list.value = data.list
      total.value = data.total
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  return getList()
}

/** 重置按钮操作 */
function resetQuery() {
  queryParams.name = undefined
  queryParams.category = undefined
  queryParams.tag = undefined
  queryParams.status = undefined
  return handleQuery()
}

/** 模板变更后刷新列表与标签 */
async function handleChanged() {
  await Promise.all([getList(), tagFilterRef.value?.reload()])
}

/** 切换页签 */
async function handleTabChange() {
  list.value = []
  total.value = 0
  // 页面按完整地址缓存，直接改地址栏可以保留页签，又不会重建页面和增加标签
  const { href } = router.resolve({ query: { tab: queryParams.type } })
  window.history.replaceState(window.history.state, '', href)
  await resetQuery()
}

/** 新建：主题直接编辑样式，其余从已有问卷保存 */
function handleCreate() {
  if (queryParams.type === SurveyTemplateTypeEnum.THEME) {
    formRef.value?.open(queryParams.type)
    return
  }
  fromSurveyFormRef.value?.open({ type: queryParams.type })
}

/** 预览 */
async function handlePreview(row: SurveyTemplateRespVO) {
  loading.value = true
  try {
    const template = await getSurveyTemplate(row.id)
    if (!template?.content) {
      message.warning('模板不存在或已删除')
      await getList()
      return
    }
    previewRef.value?.open({
      title: row.name,
      description: row.description,
      schema: buildPreviewSchema(row.type, template.content)
    })
  } finally {
    loading.value = false
  }
}

/** 组装预览内容；主题用示例题展示效果 */
function buildPreviewSchema(type: number, content: SurveyTemplateRespVO['content']) {
  if (type === SurveyTemplateTypeEnum.SURVEY) {
    return parseSchema((content as SurveyTemplateSchemaContent).schema)
  }
  if (type === SurveyTemplateTypeEnum.QUESTION) {
    const { logicRules, questions } = content as SurveyTemplateQuestionContent
    return {
      ...createSchema(questions),
      logicRules: logicRules ?? []
    }
  }
  const examples = [
    SurveyQuestionTypeEnum.RADIO,
    SurveyQuestionTypeEnum.RATE,
    SurveyQuestionTypeEnum.INPUT_TEXTAREA
  ].flatMap((item) => getQuestionTypeMeta(item)?.factory() ?? [])
  return createSchema(examples, content as SurveyStyleConfig)
}

/** 确认后执行操作并刷新 */
async function handleConfirmAction(content: string, action: () => Promise<unknown>) {
  try {
    await message.confirm(content)
  } catch {
    return
  }
  loading.value = true
  try {
    await action()
    message.success('操作成功')
  } finally {
    loading.value = false
  }
  await handleChanged()
}

/** 处理卡片操作 */
function handleCommand(command: SurveyTemplateCommand, row: SurveyTemplateRespVO) {
  switch (command) {
    case 'copy':
      return handleConfirmAction(`确定复制「${row.name}」吗？复制后可以修改。`, () =>
        copySurveyTemplate(row.id)
      )
    case 'delete':
      return handleConfirmAction(`确定删除「${row.name}」吗？已使用它创建的问卷不受影响。`, () =>
        deleteSurveyTemplate(row.id)
      )
    case 'disable':
      return handleConfirmAction(`停用后不能再选用「${row.name}」，确定停用吗？`, () =>
        updateSurveyTemplateStatus(row.id, CommonStatusEnum.DISABLE)
      )
    case 'enable':
      return handleConfirmAction(`确定启用「${row.name}」吗？`, () =>
        updateSurveyTemplateStatus(row.id, CommonStatusEnum.ENABLE)
      )
    case 'preview':
      return handlePreview(row)
    case 'update':
      return formRef.value?.open(row.type, row.id)
    case 'use':
      return createTemplateFormRef.value?.open({ template: row })
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="queryParams.type" @tab-change="handleTabChange">
      <ElTabPane label="问卷模板" :name="SurveyTemplateTypeEnum.SURVEY" />
      <ElTabPane label="主题皮肤" :name="SurveyTemplateTypeEnum.THEME" />
      <ElTabPane label="常用题组" :name="SurveyTemplateTypeEnum.QUESTION" />
    </ElTabs>
    <!-- 搜索 -->
    <ElForm :model="queryParams" :inline="true" class="-mb-15px">
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          clearable
          placeholder="请输入名称"
          class="!w-200px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem
        v-if="queryParams.type === SurveyTemplateTypeEnum.SURVEY"
        label="分类"
        prop="category"
      >
        <ElSelect
          v-model="queryParams.category"
          clearable
          placeholder="全部分类"
          class="!w-150px"
          @change="handleQuery"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
        <ElButton
          v-hasPermi="['survey:template:create']"
          type="primary"
          plain
          @click="handleCreate"
        >
          <Icon icon="ep:plus" class="mr-5px" />新建
        </ElButton>
      </ElFormItem>
    </ElForm>
    <SurveyTemplateTagFilter
      ref="tagFilterRef"
      v-model="queryParams.tag"
      :type="queryParams.type"
      class="mt-15px"
      @change="handleQuery"
    />
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-240px">
      <ElResult v-if="failed" icon="error" title="模板加载失败">
        <template #extra><ElButton @click="getList">重试</ElButton></template>
      </ElResult>
      <ElEmpty v-else-if="!loading && list.length === 0" description="没有匹配的模板" />
      <div v-else class="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-14px">
        <SurveyTemplateCard
          v-for="item in list"
          :key="item.id"
          :template="item"
          @command="(command) => handleCommand(command, item)"
        />
      </div>
    </div>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      :page-sizes="[12, 24, 48, 96]"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：从模板创建问卷 -->
  <SurveyCreateTemplateForm ref="createTemplateFormRef" />
  <!-- 表单弹窗：从问卷保存为模板 -->
  <SurveyTemplateFromSurveyForm ref="fromSurveyFormRef" @success="handleQuery" />
  <!-- 表单弹窗：新增或编辑模板 -->
  <SurveyTemplateForm ref="formRef" @success="handleChanged" />
  <!-- 预览弹窗 -->
  <SurveyPreviewDialog ref="previewRef" />
</template>
