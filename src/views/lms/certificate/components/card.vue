<!-- 证书弹窗：按横向 A4 版式展示证书，支持打印或另存 PDF -->
<script lang="ts" setup>
import type { LmsCertificateRespVO } from '@/api/lms/certificate/record'
import type { LmsCertificateTemplateSaveReqVO } from '@/api/lms/certificate/template'

import { useResizeObserver } from '@vueuse/core'

import { LmsCertificateStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'

defineOptions({ name: 'LmsCertificateCard' })

const message = useMessage()
const { resolve } = useRouter()

const DATE_FORMAT = 'YYYY年MM月DD日'
const PREVIEW_TEXT = '预览样本' // 模板预览时，代替证书编号与验真码
const PRINT_STYLE = `
  @page { size: A4 landscape; margin: 0; }
  html, body { margin: 0; padding: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
` // 打印页样式：横向 A4 单页，保留背景色

const dialogVisible = ref(false)
const printLoading = ref(false)
const certificate = ref<Partial<LmsCertificateRespVO>>({})
const cardRef = ref<HTMLElement>()
const contentRef = ref<HTMLElement>()

const template = computed(() => certificate.value.templateSnapshot)
const revoked = computed(() => certificate.value.status === LmsCertificateStatusEnum.REVOKED)
const titleSize = computed(() =>
  Math.min(36, Math.floor(720 / Math.max(template.value?.title.length ?? 0, 1)))
) // 标题字号，标题较长时缩小，保证单行展示
const content = computed(() => {
  const variables: Record<string, string> = {
    userName: certificate.value.userName ?? '',
    courseName: certificate.value.courseTitle || certificate.value.planTitle || '',
    issueDate: formatDate(certificate.value.issueTime, DATE_FORMAT)
  }
  return (template.value?.content ?? '').replace(
    /{(userName|courseName|issueDate)}/g,
    (_, name: string) => variables[name]
  )
}) // 替换占位符后的正文
const verifyUrl = computed(() => {
  const { verifyCode } = certificate.value
  if (!verifyCode) {
    return ''
  }
  const { href } = resolve({ name: 'LmsCertificateVerify', params: { verifyCode } })
  return new URL(href, window.location.href).href
}) // 公开验真页的完整地址

/** 打开证书 */
function open(data: LmsCertificateRespVO) {
  certificate.value = data
  dialogVisible.value = true
}

/** 使用示例数据预览模板 */
function openPreview(data: LmsCertificateTemplateSaveReqVO) {
  const now = new Date()
  certificate.value = {
    userName: '张三',
    courseTitle: '示例课程',
    templateSnapshot: data,
    issueTime: now,
    expireTime: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
  }
  dialogVisible.value = true
}

/** 正文超出区域高度时，逐级缩小字号 */
function fitContent() {
  const element = contentRef.value
  if (!element) {
    return
  }
  let size = 18
  do {
    element.style.fontSize = `calc(${size} * var(--pt))`
  } while (element.scrollHeight > element.clientHeight && --size >= 8)
}

useResizeObserver(contentRef, fitContent)

/** 打印证书，在打印窗口中可选择另存为 PDF */
async function handlePrint() {
  // 1. 克隆证书节点到隐藏的 iframe，避免打印出弹窗与页面的其它内容
  const card = cardRef.value!.cloneNode(true)
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position: fixed; left: -9999px; width: 297mm; height: 210mm; border: 0'
  iframe.srcdoc = '<!DOCTYPE html>'
  const loaded = new Promise((done) => iframe.addEventListener('load', done, { once: true }))
  printLoading.value = true
  document.body.append(iframe)
  try {
    await loaded
    const printWindow = iframe.contentWindow!
    const printDocument = printWindow.document
    const titles = [certificate.value.userName, template.value?.title] // 持证人可能为空
    printDocument.title = titles.filter(Boolean).join('-')
    const style = printDocument.createElement('style')
    style.textContent = PRINT_STYLE
    printDocument.head.append(style)
    printDocument.body.append(card)
    // 2. 等待图片全部加载后再打印
    await Promise.all(Array.from(printDocument.images, (image) => image.decode()))
    printWindow.addEventListener('afterprint', () => iframe.remove())
    printWindow.focus()
    printWindow.print()
  } catch (error) {
    console.error(error)
    iframe.remove()
    message.error('证书图片加载失败，请稍后重试')
  } finally {
    printLoading.value = false
  }
}

/** 供父组件打开证书、预览模板 */
defineExpose({ open, openPreview })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="template?.title || '证书'" width="960">
    <!-- 版式使用行内样式，克隆到打印页后不依赖页面样式；--pt 为 A4 宽度的 1/842，随容器等比缩放 -->
    <div
      v-if="template"
      ref="cardRef"
      data-testid="lms-certificate-card"
      style="
        position: relative;
        width: 100%;
        overflow: hidden;
        font-family: 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif;
        line-height: 1.4;
        color: #404040;
        text-align: center;
        background: #fff;
        aspect-ratio: 842 / 594.5;
        container-type: inline-size;
      "
    >
      <div style="--pt: calc(100cqw / 842); position: absolute; inset: 0">
        <!-- 底图，未配置时使用双层边框 -->
        <img
          v-if="template.backgroundUrl"
          :src="template.backgroundUrl"
          alt=""
          style="position: absolute; inset: 0; width: 100%; height: 100%"
        />
        <template v-else>
          <div
            style="
              position: absolute;
              inset: calc(23 * var(--pt));
              border: calc(3 * var(--pt)) solid #1d4e89;
            "
          ></div>
          <div
            style="
              position: absolute;
              inset: calc(32 * var(--pt));
              border: calc(1 * var(--pt)) solid #1d4e89;
            "
          ></div>
        </template>
        <!-- Logo、标题与持证人 -->
        <img
          v-if="template.logoUrl"
          :src="template.logoUrl"
          alt=""
          style="
            position: absolute;
            top: calc(41 * var(--pt));
            left: calc(341 * var(--pt));
            width: calc(160 * var(--pt));
            height: calc(44 * var(--pt));
            object-fit: contain;
          "
        />
        <div
          :style="{ fontSize: `calc(${titleSize} * var(--pt))` }"
          style="
            position: absolute;
            top: calc(105 * var(--pt));
            right: 0;
            left: 0;
            font-weight: 600;
            color: #1d4e89;
            white-space: nowrap;
          "
        >
          {{ template.title }}
        </div>
        <div
          style="
            position: absolute;
            top: calc(170 * var(--pt));
            right: 0;
            left: 0;
            font-size: calc(16 * var(--pt));
          "
        >
          持证人：{{ certificate.userName }}
        </div>
        <!-- 正文 -->
        <div
          ref="contentRef"
          style="
            position: absolute;
            top: calc(208 * var(--pt));
            left: calc(121 * var(--pt));
            width: calc(600 * var(--pt));
            height: calc(170 * var(--pt));
            line-height: 1.7;
            word-break: break-word;
            white-space: pre-wrap;
          "
        >
          {{ content }}
        </div>
        <!-- 签名与签发人 -->
        <div
          style="
            position: absolute;
            bottom: calc(122 * var(--pt));
            left: calc(70 * var(--pt));
            width: calc(300 * var(--pt));
            font-size: calc(13 * var(--pt));
          "
        >
          <img
            v-if="template.signatureUrl"
            :src="template.signatureUrl"
            alt=""
            style="
              display: block;
              width: calc(120 * var(--pt));
              height: calc(44 * var(--pt));
              margin: 0 auto;
              object-fit: contain;
            "
          />
          <div v-if="template.signerName">签发人：{{ template.signerName }}</div>
        </div>
        <!-- 颁发机构、日期与公章 -->
        <div
          style="
            position: absolute;
            right: calc(70 * var(--pt));
            bottom: calc(102 * var(--pt));
            width: calc(300 * var(--pt));
            font-size: calc(12 * var(--pt));
          "
        >
          <div style="font-size: calc(14 * var(--pt))">{{ template.issuerName }}</div>
          <div>颁发日期：{{ formatDate(certificate.issueTime, DATE_FORMAT) }}</div>
          <div>有效期至：{{ formatDate(certificate.expireTime, DATE_FORMAT, '永久有效') }}</div>
        </div>
        <img
          v-if="template.sealUrl"
          :src="template.sealUrl"
          alt=""
          style="
            position: absolute;
            right: calc(175 * var(--pt));
            bottom: calc(100 * var(--pt));
            width: calc(90 * var(--pt));
            height: calc(90 * var(--pt));
            object-fit: contain;
          "
        />
        <!-- 证书编号与验真信息 -->
        <div
          style="
            position: absolute;
            right: calc(40 * var(--pt));
            bottom: calc(44 * var(--pt));
            left: calc(40 * var(--pt));
            font-size: calc(9 * var(--pt));
            word-break: break-all;
          "
        >
          <div>
            <span>证书编号：{{ certificate.id ?? PREVIEW_TEXT }}</span>
            <span style="margin-left: calc(16 * var(--pt))">
              验真码：{{ certificate.verifyCode || PREVIEW_TEXT }}
            </span>
          </div>
          <div v-if="verifyUrl">验真地址：{{ verifyUrl }}</div>
        </div>
        <!-- 已撤销标识 -->
        <div
          v-if="revoked"
          style="
            position: absolute;
            top: calc(60 * var(--pt));
            right: calc(60 * var(--pt));
            padding: calc(6 * var(--pt)) calc(18 * var(--pt));
            font-size: calc(24 * var(--pt));
            font-weight: 600;
            color: #f56c6c;
            border: calc(3 * var(--pt)) solid #f56c6c;
            transform: rotate(15deg);
          "
        >
          已撤销
        </div>
      </div>
    </div>
    <template #footer>
      <ElButton v-if="!revoked" :loading="printLoading" type="primary" @click="handlePrint">
        打印 / 另存 PDF
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
