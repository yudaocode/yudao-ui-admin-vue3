<script lang="ts" setup>
import type { PmsKnowledgeDocumentShareRespVO } from '@/api/pms/kb/interaction/share'

import {
  closeKnowledgeDocumentShare,
  getKnowledgeDocumentShare,
  openKnowledgeDocumentShare,
  updateKnowledgeDocumentShareMemberList
} from '@/api/pms/kb/interaction/share'
import { Qrcode } from '@/components/qrcode'
import { base64ToFile, downloadFileFromBlobPart } from '@/utils/download'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'PmsKnowledgeDocumentShareDialog' })

const message = useMessage()
const router = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)
const documentId = ref<number>()
const share = ref<PmsKnowledgeDocumentShareRespVO>()
const shareUserIds = ref<number[]>([])
const qrCodeDataUrl = ref('')
const qrCodeOptions = {
  margin: 1,
  color: { dark: '#1f2937', light: '#ffffff' }
}
const shareUrl = computed(() => {
  if (!share.value) {
    return ''
  }
  const { href } = router.resolve({
    name: 'PmsKnowledgeDocumentShare',
    params: { token: share.value.token }
  })
  return new URL(href, window.location.href).href
})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  documentId.value = id
  qrCodeDataUrl.value = ''
  formLoading.value = true
  try {
    share.value = await getKnowledgeDocumentShare(id)
    shareUserIds.value = share.value?.shareUserIds || []
  } finally {
    formLoading.value = false
  }
}

/** 开启文档分享或保存分享成员 */
async function submitShare() {
  if (!documentId.value) {
    return
  }
  formLoading.value = true
  try {
    if (share.value) {
      await updateKnowledgeDocumentShareMemberList({
        documentId: documentId.value,
        shareUserIds: shareUserIds.value
      })
      message.success('分享成员已更新')
      dialogVisible.value = false
    } else {
      share.value = await openKnowledgeDocumentShare({
        documentId: documentId.value,
        shareUserIds: shareUserIds.value
      })
      message.success('分享已开启')
    }
  } finally {
    formLoading.value = false
  }
}

/** 关闭文档分享 */
async function closeShare() {
  if (!documentId.value) {
    return
  }
  formLoading.value = true
  try {
    await closeKnowledgeDocumentShare(documentId.value)
    share.value = undefined
    shareUserIds.value = []
    qrCodeDataUrl.value = ''
    message.success('分享已关闭')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 记录公共二维码组件生成的图片数据，供下载使用 */
function handleQrCodeDone(dataUrl: string) {
  qrCodeDataUrl.value = dataUrl
}

/** 下载公开分享二维码 */
function downloadQrCode() {
  if (!qrCodeDataUrl.value) {
    return
  }
  const file = base64ToFile(qrCodeDataUrl.value, 'knowledge-document-share') // 扩展名取自真实 MIME
  downloadFileFromBlobPart({ fileName: file.name, source: file })
}

/** 复制分享链接 */
async function copyShareUrl() {
  await navigator.clipboard.writeText(shareUrl.value)
  message.success('链接已复制')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="分享文档" width="600px">
    <ElForm label-width="100px">
      <ElFormItem label="公开链接">
        <div v-if="share" class="flex w-full gap-8px">
          <ElInput :model-value="shareUrl" readonly />
          <ElButton @click="copyShareUrl">复制链接</ElButton>
        </div>
        <ElText v-else type="info">开启后，任何获得链接的人都可以查看当前文档。</ElText>
      </ElFormItem>
      <ElFormItem v-if="share" label="二维码">
        <div class="flex items-center gap-12px">
          <Qrcode
            :text="shareUrl"
            :width="160"
            :options="qrCodeOptions"
            class="h-160px w-160px border border-[var(--el-border-color)] rounded-4px"
            @done="handleQrCodeDone"
          />
          <ElButton :disabled="!qrCodeDataUrl" @click="downloadQrCode">下载二维码</ElButton>
        </div>
      </ElFormItem>
      <ElFormItem label="分享给成员">
        <UserDialogSelect
          v-model="shareUserIds"
          :multiple="true"
          placeholder="请选择内部分享成员"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElPopconfirm
        v-if="share"
        cancel-button-text="取消"
        confirm-button-text="确定"
        title="关闭后，现有公开链接将立即失效。是否继续？"
        width="280"
        @confirm="closeShare"
      >
        <template #reference>
          <ElButton :disabled="formLoading" type="danger">关闭分享</ElButton>
        </template>
      </ElPopconfirm>
      <ElButton :disabled="formLoading" type="primary" @click="submitShare">
        {{ share ? '保存成员' : '开启分享' }}
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
