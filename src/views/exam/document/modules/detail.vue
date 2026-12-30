<!-- 参考资料详情弹窗 -->
<script lang="ts" setup>
import type { ExamBankDocumentRespVO } from '@/api/exam/document'

import { getDocument } from '@/api/exam/document'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { downloadFileFromUrl } from '@/utils/download'
import { getFileNameFromUrl } from '@/utils/file'
import { ExamDocumentHighlight } from '@/views/exam/document/components'

defineOptions({ name: 'ExamDocumentDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const document = ref<ExamBankDocumentRespVO>()
const keyword = ref<string>() // 列表的检索关键词，用于高亮

/** 打开弹窗 */
async function open(id: number, searchKeyword?: string) {
  document.value = undefined
  keyword.value = searchKeyword
  dialogVisible.value = true
  loading.value = true
  try {
    const data = await getDocument(id)
    if (!data) {
      message.warning('参考资料不存在或已删除')
      dialogVisible.value = false
      return
    }
    document.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="参考资料详情" width="860">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="document">
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="资料标题" :span="2">
            <ExamDocumentHighlight :keyword="keyword" :text="document.title" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="所属题库">{{ document.bankName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="document.status" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="字数">{{ document.contentLength }}</ElDescriptionsItem>
          <ElDescriptionsItem label="排序">{{ document.sort }}</ElDescriptionsItem>
          <ElDescriptionsItem label="附件" :span="2">
            <ElButton
              v-if="document.fileUrl"
              link
              type="primary"
              @click="
                downloadFileFromUrl({ source: document.fileUrl, fileName: document.fileName })
              "
            >
              {{ document.fileName || getFileNameFromUrl(document.fileUrl) }}
            </ElButton>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间" :span="2">
            {{ formatDateTime(document.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注" :span="2">{{ document.remark }}</ElDescriptionsItem>
        </ElDescriptions>
        <!-- 完整正文 -->
        <div class="mb-8px mt-20px text-16px font-bold">资料正文</div>
        <ElScrollbar v-if="document.content" max-height="45vh">
          <div class="whitespace-pre-wrap break-words pr-12px leading-24px">
            <ExamDocumentHighlight :keyword="keyword" :text="document.content" />
          </div>
        </ElScrollbar>
        <ElEmpty v-else :image-size="60" description="没有正文，请下载附件查看" />
      </template>
    </div>
  </Dialog>
</template>
