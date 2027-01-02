<!-- 签到、核销凭证：核销码、二维码与核销状态，供现场出示 -->
<script lang="ts" setup>
import { Qrcode } from '@/components/qrcode'
import { useClipboard } from '@/hooks/web/useClipboard'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SurveyCheckInVoucher' })

defineProps<{
  checkInTime?: Date | null // 核销时间，未核销时为空
  code: string // 核销码，同时为二维码的内容
}>()

const message = useMessage()
const { copy } = useClipboard()

/** 复制核销码 */
async function handleCopy(code: string) {
  if (await copy(code)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <div
    class="mx-auto box-border max-w-360px w-full break-inside-avoid border border-[var(--survey-primary,var(--el-color-primary))] rounded-8px border-solid p-16px text-center"
  >
    <div class="flex items-center justify-center gap-8px">
      <span class="text-15px font-600">签到 / 核销凭证</span>
      <ElTag :type="checkInTime ? 'success' : 'warning'">
        {{ checkInTime ? '已核销' : '未核销' }}
      </ElTag>
    </div>
    <div class="my-12px flex justify-center" :class="{ 'opacity-40': checkInTime }">
      <Qrcode :text="code" :width="180" />
    </div>
    <div
      class="select-all break-all text-26px text-[var(--survey-primary,var(--el-color-primary))] font-600 leading-36px tracking-2px"
    >
      {{ code }}
    </div>
    <div
      class="mt-8px text-13px text-[var(--survey-text-secondary,var(--el-text-color-secondary))]"
    >
      <template v-if="checkInTime">核销时间：{{ formatDateTime(checkInTime) }}</template>
      <template v-else>请截图或复制保存，到现场时出示给工作人员扫码核销</template>
    </div>
    <ElButton v-if="!checkInTime" class="mt-12px" type="primary" plain @click="handleCopy(code)">
      <Icon icon="ep:copy-document" class="mr-5px" />复制核销码
    </ElButton>
  </div>
</template>
