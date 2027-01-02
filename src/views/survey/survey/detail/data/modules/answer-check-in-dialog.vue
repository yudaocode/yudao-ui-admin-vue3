<!-- 扫码核销：支持手动输入、扫码枪、摄像头与二维码图片 -->
<script lang="ts" setup>
import type { SurveyAnswerCheckInRespVO } from '@/api/survey/answer'
import type { InputInstance } from 'element-plus'

import { checkInSurveyAnswer } from '@/api/survey/answer'
import { getErrorMessage } from '@/config/axios/error'
import { formatDateTime } from '@/utils/date'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerCheckInDialog' })
const emit = defineEmits<{
  success: [] // 关闭弹窗时，有需要刷新的核销结果
}>()

/** 核销记录 */
interface CheckInRecord {
  id: number // 记录序号
  code: string // 输入的核销码
  error?: string // 失败原因，处理中与成功时为空
  data?: SurveyAnswerCheckInRespVO // 核销结果，处理中与失败时为空
}

const ScanCodeDialog = defineAsyncComponent(
  () => import('@/views/survey/components/widgets/controls/scan-code-dialog.vue')
) // 点击扫码后才加载

const { surveyId } = useDataContext()

const dialogVisible = ref(false)
const scanVisible = ref(false)
const scanLoaded = ref(false) // 是否加载过扫码弹窗
const code = ref('')
const inputRef = ref<InputInstance>()
const records = ref<CheckInRecord[]>([]) // 本次打开弹窗后的核销记录，最新的在前

const latest = computed(() => records.value[0])
const latestView = computed(() => {
  if (latest.value?.data) {
    return {
      title: '核销成功',
      icon: 'ep:circle-check-filled',
      background: 'bg-[var(--el-color-success-light-9)]',
      color: 'text-[var(--el-color-success)]'
    }
  }
  if (latest.value?.error) {
    return {
      title: '核销失败',
      icon: 'ep:circle-close-filled',
      background: 'bg-[var(--el-color-danger-light-9)]',
      color: 'text-[var(--el-color-danger)]'
    }
  }
  return {
    title: '正在核销',
    icon: 'ep:loading',
    background: 'bg-[var(--el-fill-color-light)]',
    color: 'text-[var(--el-text-color-secondary)]'
  }
}) // 最近一次核销的展示样式

/** 打开弹窗 */
function open() {
  code.value = ''
  records.value = []
  dialogVisible.value = true
}

/** 聚焦输入框，便于扫码枪连续核销 */
async function focusInput() {
  await nextTick()
  inputRef.value?.focus()
}

/** 核销；先记录并清空输入框再请求，扫码枪连续扫描时不会丢失后面的核销码 */
async function handleCheckIn() {
  const checkInCode = code.value.trim().toUpperCase()
  if (!checkInCode) {
    return
  }
  records.value.unshift({ id: records.value.length + 1, code: checkInCode })
  const record = records.value[0]
  code.value = ''
  focusInput()
  try {
    record.data = await checkInSurveyAnswer({ surveyId: surveyId.value, checkInCode })
  } catch (error) {
    record.error = getErrorMessage(error, '核销失败，请稍后重试')
  }
}

/** 打开扫码弹窗 */
function handleScan() {
  scanLoaded.value = true
  scanVisible.value = true
}

/** 识别成功后直接核销 */
function handleScanSuccess(text: string) {
  code.value = text
  return handleCheckIn()
}

/** 关闭弹窗，有核销成功或仍在处理的答卷时刷新列表 */
function handleClosed() {
  if (records.value.some((item) => !item.error)) {
    emit('success')
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    title="扫码核销"
    width="600"
    @closed="handleClosed"
    @opened="focusInput"
  >
    <div class="flex gap-8px">
      <ElInput
        ref="inputRef"
        v-model="code"
        clearable
        maxlength="32"
        placeholder="输入核销码，或使用扫码枪扫描后回车"
        aria-label="核销码"
        @keyup.enter="handleCheckIn"
      />
      <ElButton type="primary" :disabled="!code.trim()" @click="handleCheckIn"> 核销 </ElButton>
      <ElButton class="!ml-0" @click="handleScan">
        <Icon icon="ep:camera" class="mr-5px" />扫码识别
      </ElButton>
    </div>

    <!-- 本次结果 -->
    <div
      v-if="latest"
      class="mt-16px flex items-start gap-12px rounded-8px p-16px"
      :class="latestView.background"
      role="status"
    >
      <Icon :icon="latestView.icon" :size="32" :class="latestView.color" />
      <div class="min-w-0 flex-1 leading-24px">
        <div class="text-16px font-600">{{ latestView.title }}</div>
        <div>核销码：{{ latest.code }}</div>
        <template v-if="latest.data">
          <div>提交人：{{ latest.data.userName || '未识别' }}</div>
          <div>答卷编号：{{ latest.data.answerId }}</div>
          <div>核销时间：{{ formatDateTime(latest.data.checkInTime) }}</div>
        </template>
        <div v-else-if="latest.error" class="break-words text-[var(--el-color-danger)]">{{
          latest.error
        }}</div>
      </div>
    </div>

    <!-- 最近核销记录 -->
    <div class="mb-8px mt-16px font-600">最近核销记录</div>
    <ElTable :data="records" row-key="id" max-height="260" empty-text="本次还没有核销记录">
      <ElTableColumn label="核销码" prop="code" width="130" />
      <ElTableColumn label="提交人" min-width="100" show-overflow-tooltip>
        <template #default="{ row }">{{ row.data?.userName }}</template>
      </ElTableColumn>
      <ElTableColumn label="结果" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.data" class="text-[var(--el-color-success)]">
            {{ formatDateTime(row.data.checkInTime) }} 核销成功
          </span>
          <span v-else-if="row.error" class="text-[var(--el-color-danger)]">{{ row.error }}</span>
          <span v-else>核销中</span>
        </template>
      </ElTableColumn>
    </ElTable>
    <template #footer>
      <ElButton @click="dialogVisible = false">关闭</ElButton>
    </template>
  </Dialog>

  <ScanCodeDialog
    v-if="scanLoaded"
    v-model="scanVisible"
    title="扫码核销"
    @success="handleScanSuccess"
  />
</template>
