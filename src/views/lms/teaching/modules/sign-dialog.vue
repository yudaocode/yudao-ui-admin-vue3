<!-- 签到码弹窗 -->
<script lang="ts" setup>
import type {
  LmsTeachingScheduleRespVO,
  LmsTeachingSignTokenRespVO
} from '@/api/lms/teaching/schedule'

import { getSignToken } from '@/api/lms/teaching/schedule'
import { Qrcode } from '@/components/qrcode'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'LmsTeachingSignDialog' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const schedule = ref<LmsTeachingScheduleRespVO>()
const signToken = ref<LmsTeachingSignTokenRespVO>()

const SIGN_IN_ADVANCE = 30 * 60 * 1000 // 未设置签到开放时间时，默认提前 30 分钟开放
const signInStartTime = computed(() => {
  const row = schedule.value
  return row && (row.signInStartTime ?? row.startTime - SIGN_IN_ADVANCE)
})
const signInEndTime = computed(() => schedule.value?.signInEndTime ?? schedule.value?.endTime)

/** 打开弹窗。生成签到码会使旧签到码失效，由讲师点击后生成 */
function open(row: LmsTeachingScheduleRespVO) {
  schedule.value = row
  signToken.value = undefined
  dialogVisible.value = true
}

/** 生成签到码 */
async function handleGenerate() {
  if (signToken.value) {
    try {
      await message.confirm('重新生成后，当前签到码立即失效，是否继续？')
    } catch {
      return
    }
  }
  loading.value = true
  try {
    signToken.value = await getSignToken(schedule.value!.id)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="签到码" width="480">
    <div v-loading="loading" class="text-center" data-testid="lms-sign-modal">
      <h3 class="mb-8px text-16px font-bold">{{ schedule?.title }}</h3>
      <p class="mb-16px text-[var(--el-text-color-secondary)]">
        签到时间：{{ formatDateTime(signInStartTime, '-') }} 至
        {{ formatDateTime(signInEndTime, '-') }}
      </p>
      <template v-if="signToken">
        <Qrcode :text="signToken.qrContent" :width="220" class="mx-auto" />
        <div class="my-12px text-36px font-bold tracking-8px">{{ signToken.code }}</div>
        <p class="text-[var(--el-text-color-secondary)]">
          有效期至 {{ formatDateTime(signToken.expireTime) }}
        </p>
      </template>
      <ElEmpty v-else :image-size="80" description="生成后，学员可扫码或输入 6 位口令签到" />
    </div>
    <template #footer>
      <ElButton :disabled="loading" type="primary" @click="handleGenerate">
        {{ signToken ? '重新生成' : '生成签到码' }}
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
