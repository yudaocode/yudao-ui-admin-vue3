<!-- 证书大图弹窗 -->
<script lang="ts" setup>
// TODO DONE @AI：是不是不用前缀噢？；已按目录去冗余前缀重命名为 detail.vue，导出名 ExamCertificateDetail 不变
import type { ExamCertificateRespVO } from '@/api/exam/certificate/record'

import { formatDate } from '@/utils/date'

import ExamCertificateView from './view.vue'

defineOptions({ name: 'ExamCertificateDetail' })

const dialogVisible = ref(false)
const certificate = ref<ExamCertificateRespVO>()

const texts = computed(() => {
  const issueText = certificate.value?.issueTime
    ? `颁发日期：${formatDate(certificate.value.issueTime, 'YYYY-MM-DD')}`
    : ''
  const expireText = certificate.value?.expireTime
    ? `  有效期至：${formatDate(certificate.value.expireTime, 'YYYY-MM-DD')}`
    : ''
  return {
    userName: certificate.value?.userName,
    examName: certificate.value?.examName,
    score: `成绩：${certificate.value?.finalScore} 分`,
    certificateNo: `证书编号：${certificate.value?.certificateNo}`,
    issueDate: `${issueText}${expireText}`,
    organizationName: certificate.value?.templateSnapshot?.organizationName
  }
}) // 证书展示文字

/** 打开弹窗 */
function open(row: ExamCertificateRespVO) {
  certificate.value = row
  dialogVisible.value = true
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="certificate?.certificateNo" width="900">
    <ExamCertificateView
      v-if="dialogVisible && certificate"
      :background-key="certificate.templateSnapshot.backgroundKey"
      :seal-url="certificate.templateSnapshot.sealUrl"
      :texts="texts"
    />
    <template v-if="$slots.footer" #footer>
      <slot name="footer" :certificate="certificate"></slot>
    </template>
  </Dialog>
</template>
