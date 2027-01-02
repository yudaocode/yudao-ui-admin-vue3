<!-- 选项设置：切换选项来源，静态选项逐项编辑，系统字典与外部接口只读预览；级联题不支持系统字典 -->
<script lang="ts" setup>
import type { SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { fetchSurveyHttpOptionList, getSurveyDictOptionList } from '@/api/survey/survey'
import { isEqual, toPlainText } from '@/utils'
import {
  SurveyCascaderSourceOptions,
  SurveyOptionSourceEnum,
  SurveyOptionSourceOptions,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { createSurveyKey, getNestedKeys } from '@/views/survey/components/schema'
import { DictTypeSelect } from '@/views/system/dict/components'

import {
  getOptionHttpError,
  getOptionSource,
  isSameOptions,
  MAX_HTTP_HEADER_COUNT,
  patchObject,
  toOptionHttp,
  toOptionHttpForm,
  toStaticQuestion
} from '../utils'
import CascaderOptions from './cascader-options.vue'
import QuestionOptions from './question-options.vue'

defineOptions({ name: 'SurveyDesignerOptionSource' })

const props = defineProps<{
  question: SurveyQuestion // 题目或子题
  ownerKey?: string // 子题所在的子表单，引用范围以子表单为准
  apply: (question: SurveyQuestion, input?: boolean) => Promise<boolean> // 提交修改，返回是否已应用；选项被引用时需要用户确认
}>()

const message = useMessage()

const source = ref(getOptionSource(props.question)) // 正在设置的来源，选定字典或拉取成功后才写入题目
const httpForm = ref(toOptionHttpForm(props.question))
const loading = ref(false)
let controller: AbortController | undefined // 进行中的请求

const savedSource = computed(() => getOptionSource(props.question)) // 题目当前生效的来源
const options = computed(() => props.question.options ?? [])
const isCascader = computed(() => props.question.type === SurveyQuestionTypeEnum.CASCADER)
const sourceOptions = computed(() =>
  isCascader.value ? SurveyCascaderSourceOptions : SurveyOptionSourceOptions
)
const optionCount = computed(() => getNestedKeys(options.value).length) // 选项总数，级联包含全部下级
const httpChanged = computed(
  () => !isEqual(toOptionHttp(httpForm.value), toOptionHttp(toOptionHttpForm(props.question)))
)
const pendingTip = computed(() => {
  if (source.value === SurveyOptionSourceEnum.DICT && savedSource.value !== source.value) {
    return '选择字典类型后生效，当前仍使用原来的选项'
  }
  if (source.value !== SurveyOptionSourceEnum.HTTP) {
    return ''
  }
  if (savedSource.value !== source.value) {
    return '测试拉取成功后生效，当前仍使用原来的选项'
  }
  return httpChanged.value ? '接口配置有修改，测试拉取成功后才会保存' : ''
}) // 设置尚未写入题目的提示

/** 加载选项；已切换来源、重新加载或离开题目时丢弃结果，返回 undefined */
async function loadOptions(
  request: (signal: AbortSignal) => Promise<SurveyOption[]>
): Promise<SurveyOption[] | undefined> {
  controller?.abort()
  const current = new AbortController()
  controller = current
  loading.value = true
  try {
    const list = await request(current.signal)
    return current.signal.aborted ? undefined : list
  } catch (error) {
    if (current.signal.aborted) {
      return undefined
    }
    throw error
  } finally {
    if (controller === current) {
      loading.value = false
    }
  }
}

/** 切换来源；改为静态选项时保留当前选项的文案，其余来源等设置完成后再写入 */
async function handleSourceChange(value: string) {
  controller?.abort()
  source.value = value
  if (
    value === SurveyOptionSourceEnum.STATIC &&
    savedSource.value !== value &&
    !(await props.apply(toStaticQuestion(props.question)))
  ) {
    source.value = savedSource.value
  }
}

/** 选择字典类型，读取启用的字典项 */
async function handleDictType(dictType?: string) {
  if (!dictType) {
    return
  }
  const list = await loadOptions((signal) => getSurveyDictOptionList(dictType, signal))
  if (!list) {
    return
  }
  const changed = dictType !== props.question.optionDictType || savedSource.value !== source.value
  if (!changed && isSameOptions(list, options.value)) {
    message.success('字典项已是最新')
    return
  }
  await props.apply(
    patchObject(props.question, {
      optionSource: SurveyOptionSourceEnum.DICT,
      optionDictType: dictType,
      optionHttp: undefined,
      options: list
    })
  )
}

/** 测试拉取外部接口，成功后连同配置更新兜底快照 */
async function handleFetch() {
  const error = getOptionHttpError(httpForm.value)
  if (error) {
    message.warning(error)
    return
  }
  const http = toOptionHttp(httpForm.value)
  const list = await loadOptions((signal) => fetchSurveyHttpOptionList(http, signal))
  if (!list) {
    return
  }
  if (list.length === 0) {
    message.warning('接口没有返回可用的选项，兜底快照未更新')
    return
  }
  const applied = await props.apply(
    patchObject(props.question, {
      optionSource: SurveyOptionSourceEnum.HTTP,
      optionDictType: undefined,
      optionHttp: http,
      options: list
    })
  )
  if (applied) {
    message.success(`拉取成功，共 ${getNestedKeys(list).length} 项`)
  }
}

/** 获取树形预览的节点名称 */
function getOptionLabel(data: Record<string, any>): string {
  return toPlainText(data.label) || data.key
}

/** 添加请求头 */
function handleAddHeader() {
  httpForm.value.headers.push({ id: createSurveyKey('h_'), name: '', value: '' })
}

/** 来源写入题目、撤销或重做后，按题目重置设置 */
watch(
  () => [props.question.optionSource, props.question.optionDictType, props.question.optionHttp],
  () => {
    controller?.abort()
    source.value = savedSource.value
    httpForm.value = toOptionHttpForm(props.question)
  }
)

/** 离开题目后，不再把结果写入 */
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="w-full">
    <ElRadioGroup
      :model-value="source"
      aria-label="选项来源"
      class="mb-8px"
      @change="(value) => handleSourceChange(String(value))"
    >
      <ElRadioButton v-for="item in sourceOptions" :key="item.value" :value="item.value">
        {{ item.label }}
      </ElRadioButton>
    </ElRadioGroup>

    <!-- 静态选项 -->
    <CascaderOptions
      v-if="source === SurveyOptionSourceEnum.STATIC && isCascader"
      :question="question"
      @change="apply"
    />
    <QuestionOptions
      v-else-if="source === SurveyOptionSourceEnum.STATIC"
      :question="question"
      :owner-key="ownerKey"
      @change="apply"
    />
    <template v-else>
      <!-- 系统字典 -->
      <template v-if="source === SurveyOptionSourceEnum.DICT">
        <div class="flex items-center gap-8px">
          <DictTypeSelect
            :model-value="savedSource === source ? question.optionDictType : undefined"
            filterable
            show-type
            placeholder="搜索字典名称或类型"
            class="min-w-0 flex-1"
            @update:model-value="handleDictType"
          />
          <ElButton
            v-if="savedSource === source"
            link
            type="primary"
            :loading="loading"
            @click="handleDictType(question.optionDictType)"
          >
            刷新
          </ElButton>
        </div>
        <div class="mt-4px text-12px leading-20px text-[var(--el-text-color-secondary)]">
          填报时实时读取最新字典，无需重新发布
        </div>
      </template>
      <!-- 外部接口 -->
      <template v-else>
        <div class="flex flex-col gap-8px">
          <ElInput
            v-model="httpForm.url"
            maxlength="500"
            aria-label="接口地址"
            placeholder="https:// 开头的接口地址"
          >
            <template #prepend>GET</template>
          </ElInput>
          <ElInput
            v-model="httpForm.dataPath"
            maxlength="200"
            aria-label="数据路径"
            placeholder="例如 data.list，响应为数组时不填"
          >
            <template #prepend>数据路径</template>
          </ElInput>
          <ElInput v-model="httpForm.labelField" maxlength="64" aria-label="文案字段">
            <template #prepend>文案字段</template>
          </ElInput>
          <ElInput v-model="httpForm.valueField" maxlength="64" aria-label="值字段">
            <template #prepend>值字段</template>
          </ElInput>
          <ElInput
            v-if="isCascader"
            v-model="httpForm.childrenField"
            maxlength="64"
            aria-label="下级字段"
          >
            <template #prepend>下级字段</template>
          </ElInput>
          <div
            v-for="(header, index) in httpForm.headers"
            :key="header.id"
            class="flex items-center gap-6px"
          >
            <ElInput
              v-model="header.name"
              maxlength="64"
              aria-label="请求头名称"
              placeholder="请求头名称"
              class="min-w-0 flex-1"
            />
            <ElInput
              v-model="header.value"
              maxlength="1000"
              aria-label="请求头的值"
              placeholder="值"
              class="min-w-0 flex-1"
            />
            <ElButton
              link
              title="删除请求头"
              aria-label="删除请求头"
              @click="httpForm.headers.splice(index, 1)"
            >
              <Icon icon="ep:close" />
            </ElButton>
          </div>
        </div>
        <ElButton
          link
          type="primary"
          class="my-6px"
          :disabled="httpForm.headers.length >= MAX_HTTP_HEADER_COUNT"
          @click="handleAddHeader"
        >
          <Icon icon="ep:plus" class="mr-2px" />添加请求头
        </ElButton>
        <ElButton type="primary" plain class="w-full !ml-0" :loading="loading" @click="handleFetch">
          测试拉取并更新兜底快照
        </ElButton>
        <div class="mt-4px text-12px leading-20px text-[var(--el-text-color-secondary)]">
          填报时由服务端实时拉取，接口不可用时使用兜底快照
          <template v-if="isCascader">；最多 5 级，合计不超过 500 项</template>
        </div>
      </template>
      <ElAlert
        v-if="pendingTip"
        :title="pendingTip"
        type="warning"
        :closable="false"
        class="!mt-8px"
      />

      <!-- 只读预览 -->
      <template v-if="savedSource === source">
        <ElAlert
          v-if="options.length === 0"
          :title="
            source === SurveyOptionSourceEnum.DICT
              ? '该字典没有启用的字典项，启用后才能发布'
              : '还没有兜底快照，请测试拉取'
          "
          type="warning"
          :closable="false"
          class="!mt-8px"
        />
        <div v-else v-loading="loading" class="mt-8px">
          <div class="mb-4px text-12px leading-20px text-[var(--el-text-color-secondary)]">
            {{ source === SurveyOptionSourceEnum.DICT ? '当前字典项' : '兜底快照' }}，共
            {{ optionCount }} 项
          </div>
          <ElScrollbar max-height="200px">
            <ElTree
              v-if="isCascader"
              :data="options"
              :props="{ label: getOptionLabel, children: 'children' }"
              node-key="key"
            />
            <div v-else class="flex flex-wrap gap-6px">
              <ElTag
                v-for="option in options"
                :key="option.key"
                type="info"
                :title="`值：${option.key}`"
                class="max-w-full"
              >
                {{ toPlainText(option.label) || option.key }}
              </ElTag>
            </div>
          </ElScrollbar>
        </div>
      </template>
    </template>
  </div>
</template>
