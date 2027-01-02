<!-- 新增与编辑答卷：新增使用当前线上版本，编辑使用答卷所属版本 -->
<script lang="ts" setup>
import type { SurveySettingChannelVO } from '@/api/survey/survey'
import type { SurveyAnswers, SurveyQuotaRespVO, SurveySchema } from '@/api/survey/types'

import {
  createSurveyAnswer,
  getSurveyAnswer,
  recognizeSurveyAnswerOcr,
  updateSurveyAnswer,
  uploadSurveyAnswerFile
} from '@/api/survey/answer'
import {
  getPortalAnswerDeptSimpleList,
  getPortalAnswerUserSimpleList
} from '@/api/survey/portal/answer'
import { getSurveyOcrStatus, getSurveySetting, getSurveyVersion } from '@/api/survey/survey'
import { getSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { getAreaTree } from '@/api/system/area'
import { SurveyPaginationModeEnum, SurveyShareQueryFieldPermissionEnum } from '@/utils/constants'
import {
  createDefaultAnswers,
  hasOcrQuestion,
  parseSchema,
  relaxRandomDrawPool
} from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerForm' })
const emit = defineEmits<{
  success: []
}>()

const message = useMessage()
const { survey, surveyId } = useDataContext()

const drawerVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}答卷`)
const loading = ref(false)
const formLoading = ref(false)
const defaultData: {
  id?: number
  version?: number
  channelCode?: string
  reviewRemark: string
} = {
  id: undefined,
  version: undefined,
  channelCode: undefined,
  reviewRemark: ''
}
const formData = ref({ ...defaultData })
const schema = shallowRef<SurveySchema>() // 问卷内容，加载完成前为空
const answers = shallowRef<SurveyAnswers>({})
const quotas = shallowRef<SurveyQuotaRespVO[]>([])
const channels = ref<SurveySettingChannelVO[]>([])
const serverTime = ref(Date.now())
const ocrEnabled = ref(false) // 后端是否已配置 OCR 服务商
let initialData = { ...defaultData } // 加载完成时的表单，用于判断是否有未保存的修改
let initialAnswers: SurveyAnswers = {} // 加载完成时的答案
let openKey = 0 // 打开次数，用于丢弃已关闭或重新打开前的加载结果

const fields = computed(() =>
  Object.fromEntries(
    (schema.value?.questions ?? []).map((question) => [
      question.key,
      SurveyShareQueryFieldPermissionEnum.WRITE
    ])
  )
) // 后台可修改全部题目，公式与随机编号由渲染器限制

/** 打开抽屉，不传编号时为新增 */
async function open(id?: number) {
  const key = ++openKey
  formData.value = { ...defaultData, id }
  schema.value = undefined
  answers.value = {}
  ocrEnabled.value = false
  drawerVisible.value = true
  loading.value = true
  try {
    await Promise.all([id ? loadAnswer(id, key) : loadLatest(key), loadQuotas(key)])
    serverTime.value = Date.now()
    initialData = { ...formData.value }
    initialAnswers = answers.value
    loadOcrStatus(key)
  } catch (error) {
    if (key === openKey) {
      drawerVisible.value = false
    }
    throw error
  } finally {
    if (key === openKey) {
      loading.value = false
    }
  }
}

/** 加载当前线上版本与投放渠道，并填入题目的默认值；动态选项随时变化，每次重新查询版本内容 */
async function loadLatest(key: number) {
  const version = survey.value.version!
  const [setting, data] = await Promise.all([
    getSurveySetting(surveyId.value),
    getSurveyVersion(surveyId.value, version)
  ])
  if (key !== openKey) {
    return
  }
  channels.value = setting.channels
  formData.value.version = version
  // 补录没有抽题结果，随机池的题目按需填写
  const content = data ? relaxRandomDrawPool(parseSchema(data.content)) : undefined
  answers.value = content ? createDefaultAnswers(content) : {}
  setSchema(content)
}

/** 加载答卷 */
async function loadAnswer(id: number, key: number) {
  const data = await getSurveyAnswer(id)
  if (key !== openKey) {
    return
  }
  if (!data) {
    message.warning('答卷不存在或已删除')
    drawerVisible.value = false
    return
  }
  formData.value.version = data.version
  formData.value.reviewRemark = data.reviewRemark ?? ''
  answers.value = data.answers
  setSchema(parseSchema(data.schema))
}

/** 设置问卷内容，全部题目在一页内展示 */
function setSchema(data?: SurveySchema) {
  schema.value = data && {
    ...data,
    style: { ...data.style, paginationMode: SurveyPaginationModeEnum.SINGLE }
  }
}

/** 加载名额余量 */
async function loadQuotas(key: number) {
  const list = await getSurveyOptionQuotaList(surveyId.value)
  if (key !== openKey) {
    return
  }
  quotas.value = list
    .filter((item) => !item.removed)
    .map((item) => {
      const remain = Math.max(item.limitCount - item.usedCount, 0)
      return {
        questionKey: item.questionKey,
        type: item.type,
        itemKey: item.itemKey,
        fullStrategy: item.fullStrategy,
        remain,
        full: remain === 0,
        expired: false // 时段是否截止由保存时的校验判断
      }
    })
}

/** 加载 OCR 配置状态；没有题目启用识图填表时不需要 */
async function loadOcrStatus(key: number) {
  if (!hasOcrQuestion(schema.value?.questions)) {
    return
  }
  try {
    const { enabled } = await getSurveyOcrStatus()
    if (key === openKey) {
      ocrEnabled.value = enabled
    }
  } catch {
    // 加载失败时不展示识图按钮，仍可手动填写
  }
}

/** 上传文件 */
function handleUpload(questionKey: string, file: File) {
  return uploadSurveyAnswerFile(surveyId.value, questionKey, file, formData.value.version)
}

/** 识别图片 */
function handleRecognizeOcr(questionKey: string, file: File) {
  return recognizeSurveyAnswerOcr(surveyId.value, questionKey, file, formData.value.version)
}

/** 保存 */
async function handleSubmit(data: SurveyAnswers) {
  if (formLoading.value) {
    return
  }
  const { id, channelCode, reviewRemark } = formData.value
  formLoading.value = true
  try {
    // 提交请求
    if (id) {
      await updateSurveyAnswer({ id, answers: data, reviewRemark })
    } else {
      await createSurveyAnswer({
        surveyId: surveyId.value,
        answers: data,
        channelCode,
        reviewRemark
      })
    }
    message.success('操作成功')
    drawerVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 是否有未保存的修改；渲染器每次修改都会返回新的答案对象 */
function isChanged() {
  const { channelCode, reviewRemark } = formData.value
  return (
    answers.value !== initialAnswers ||
    channelCode !== initialData.channelCode ||
    reviewRemark !== initialData.reviewRemark
  )
}

/** 关闭前确认，避免丢失已填写的内容；保存过程中不能关闭 */
async function handleBeforeClose(done: () => void) {
  if (formLoading.value) {
    return
  }
  if (!loading.value && isChanged()) {
    try {
      await message.confirm('关闭后不会保留未保存的内容，确定关闭吗？')
    } catch {
      return
    }
  }
  done()
}

/** 关闭后丢弃未完成的加载结果 */
function handleClosed() {
  openKey++
  loading.value = false
  schema.value = undefined
}

/** 供父组件打开抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="title"
    size="860px"
    destroy-on-close
    :close-on-click-modal="false"
    :before-close="handleBeforeClose"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="min-h-240px">
      <!-- 保存过程中不能继续填写，避免新输入的内容丢失 -->
      <div v-if="schema && !loading" :inert="formLoading">
        <ElAlert type="info" show-icon :closable="false" class="!mb-16px">
          <template #title>
            <template v-if="formData.id">
              按答卷所属的 V{{ formData.version }} 版本编辑，保存后重新计分，并按新的选择调整名额
            </template>
            <template v-else>
              按当前线上的 V{{ formData.version }}
              版本补录，不受收集状态、截止时间与填写次数限制；会占用名额，并计入回收总量
            </template>
          </template>
        </ElAlert>
        <ElForm :model="formData" label-width="80px">
          <ElFormItem v-if="!formData.id && !survey.anonymous" label="渠道" prop="channelCode">
            <ElSelect
              v-model="formData.channelCode"
              clearable
              placeholder="默认渠道"
              class="!w-240px"
            >
              <ElOption
                v-for="item in channels"
                :key="item.code"
                :label="item.name"
                :value="item.code"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="处理备注" prop="reviewRemark">
            <ElInput
              v-model="formData.reviewRemark"
              type="textarea"
              :rows="2"
              maxlength="255"
              show-word-limit
              placeholder="选填，例如答卷来源或修改原因"
            />
          </ElFormItem>
        </ElForm>
        <SurveyRenderer
          v-model="answers"
          mode="edit"
          :schema="schema"
          :title="survey.title"
          description=""
          :fields="fields"
          :quotas="quotas"
          :server-time="serverTime"
          :submitting="formLoading"
          submit-text="保存"
          :upload-file="handleUpload"
          :ocr-enabled="ocrEnabled"
          :recognize-ocr="handleRecognizeOcr"
          :load-area-tree="getAreaTree"
          :load-user-list="getPortalAnswerUserSimpleList"
          :load-dept-list="getPortalAnswerDeptSimpleList"
          @submit="handleSubmit"
        />
      </div>
    </div>
  </ElDrawer>
</template>
