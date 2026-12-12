<script lang="ts" setup>
import type { ImPrivateMessageManagerRespVO } from '@/api/im/manager/message/private'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { MESSAGE_PRIVATE_READ_ENABLED } from '@/views/im/utils/config'
import { formatJson } from '@/views/im/utils/message'

import { MessageContentPreview } from '../../components'

defineOptions({ name: 'ImPrivateMessageDetail' })

const dialogVisible = ref(false)
const detailData = ref<ImPrivateMessageManagerRespVO>({} as ImPrivateMessageManagerRespVO)

/** 打开详情 */
function open(row: ImPrivateMessageManagerRespVO) {
  detailData.value = row
  dialogVisible.value = true
}

defineExpose({ open })
</script>

<template>
  <el-dialog v-model="dialogVisible" title="私聊消息详情" width="700">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
      <el-descriptions-item label="客户端编号">{{
        detailData.clientMessageId || '-'
      }}</el-descriptions-item>
      <el-descriptions-item label="发送人">
        {{ detailData.senderNickname }} ({{ detailData.senderId }})
      </el-descriptions-item>
      <el-descriptions-item label="接收人">
        {{ detailData.receiverNickname }} ({{ detailData.receiverId }})
      </el-descriptions-item>
      <el-descriptions-item label="类型">
        <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
      </el-descriptions-item>
      <el-descriptions-item v-if="MESSAGE_PRIVATE_READ_ENABLED" label="状态">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item v-if="MESSAGE_PRIVATE_READ_ENABLED" label="回执">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="detailData.receiptStatus" />
      </el-descriptions-item>
      <el-descriptions-item label="发送时间" :span="2">
        {{ formatDateTime(detailData.sendTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="消息内容" :span="2">
        <MessageContentPreview
          :type="detailData.type"
          :content="detailData.content"
          :sender-nickname="detailData.senderNickname"
        />
      </el-descriptions-item>
      <el-descriptions-item label="原始 JSON" :span="2">
        <pre
          class="m-0 whitespace-pre-wrap break-all font-mono text-12px bg-[#f5f5f5] p-8px rounded-4px"
          >{{ formatJson(detailData.content) }}</pre>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>
