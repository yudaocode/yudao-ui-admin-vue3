<!-- 单份统计报表 -->
<script lang="ts" setup>
import type {
  SurveyShareReportDataRespVO,
  SurveyShareReportRespVO
} from '@/api/survey/share/report'

import { getSurveyShareReport, getSurveyShareReportData } from '@/api/survey/share/report'
import { getErrorCode, getErrorMessage } from '@/config/axios/error'
import { SurveyShareErrorCodeEnum } from '@/utils/constants'
import { SurveyPageShell } from '@/views/survey/components/form'

import SurveyShareReportContent from './content.vue'
import SurveyShareReportPasswordForm from './password-form.vue'

defineOptions({ name: 'SurveyShareReportPage' })

const props = defineProps<{
  code: string // 公开短码
}>()

const CLOSED_CODES: (number | undefined)[] = [
  SurveyShareErrorCodeEnum.CODE_INVALID,
  SurveyShareErrorCodeEnum.REPORT_CLOSED
] // 报表已不可访问的错误码

const message = useMessage()

const loading = ref(true) // 首次加载
const dataLoading = ref(false) // 查询统计数据
const failure = ref('') // 无法打开的原因
const passwordError = ref('') // 密码校验失败的提示
const info = shallowRef<SurveyShareReportRespVO>()
const data = shallowRef<SurveyShareReportDataRespVO>()
let password = '' // 最近一次输入的密码，刷新时沿用
let active = true // 页面是否仍在展示

/** 加载报表，免密时直接查询统计数据 */
async function loadReport() {
  loading.value = true
  failure.value = ''
  try {
    const report = await getSurveyShareReport(props.code)
    // 已切换到其它报表时，不能改写新页面的标题
    if (!active) {
      return
    }
    info.value = report
    document.title = `${report.title} - 统计报表`
    if (!report.hasPassword) {
      await loadData()
    }
  } catch (error) {
    failure.value = getErrorMessage(error, '网络异常，请稍后重试')
  } finally {
    loading.value = false
  }
}

/** 查询统计数据 */
async function loadData() {
  dataLoading.value = true
  passwordError.value = ''
  try {
    data.value = await getSurveyShareReportData({
      code: props.code,
      password: password || undefined
    })
  } catch (error) {
    handleDataError(error)
  } finally {
    dataLoading.value = false
  }
}

/** 处理统计数据查询失败 */
function handleDataError(error: unknown) {
  const text = getErrorMessage(error, '网络异常，请稍后重试')
  const errorCode = getErrorCode(error)
  // 情况一：密码错误，或打开后才设置、修改了密码，重新输入
  if (errorCode === SurveyShareErrorCodeEnum.PASSWORD_ERROR) {
    passwordError.value = password ? text : '请输入访问密码'
    info.value = { ...info.value!, hasPassword: true }
    data.value = undefined
    return
  }
  // 情况二：报表已关闭，不再展示已加载的数据
  if (CLOSED_CODES.includes(errorCode)) {
    failure.value = text
    data.value = undefined
    return
  }
  // 情况三：其它失败，保留已加载的数据或密码表单
  if (data.value) {
    message.error(text)
  } else if (info.value?.hasPassword) {
    passwordError.value = text
  } else {
    failure.value = text
  }
}

/** 提交访问密码 */
async function handleSubmit(value: string) {
  password = value
  await loadData()
}

/** 初始化 */
onMounted(loadReport)

/** 卸载 */
onBeforeUnmount(() => {
  active = false
})
</script>

<template>
  <SurveyPageShell>
    <div v-if="loading" class="h-full flex items-center justify-center" role="status">
      统计报表加载中
    </div>
    <div v-else-if="failure" class="min-h-full flex items-center justify-center p-16px">
      <ElResult icon="warning" title="统计报表无法打开" :sub-title="failure">
        <template #extra>
          <ElButton type="primary" @click="loadReport">重新加载</ElButton>
        </template>
      </ElResult>
    </div>
    <SurveyShareReportContent
      v-else-if="data"
      :data="data"
      :loading="dataLoading"
      @refresh="loadData"
    />
    <SurveyShareReportPasswordForm
      v-else-if="info"
      :error="passwordError"
      :info="info"
      :loading="dataLoading"
      @submit="handleSubmit"
    />
  </SurveyPageShell>
</template>
