<script lang="ts" setup>
import type { ImPrivateMessageManagerRespVO } from '@/api/im/manager/message/private'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { MESSAGE_PRIVATE_READ_ENABLED, formatJson } from '@/views/im/utils'

import { MessageContentPreview } from '../../components'

defineOptions({ name: 'ImPrivateMessageDetail' })

const dialogVisible = ref(false)
const detailData = ref<ImPrivateMessageManagerRespVO>({} as ImPrivateMessageManagerRespVO)

/** 打开详情 */
function open(row: ImPrivateMessageManagerRespVO) {
  detailData.value = row
  dialogVisible.value = true
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="dialogVisible" title="私聊消息详情" width="700">
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="客户端编号">
        {{ detailData.clientMessageId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送人">
        {{ detailData.senderNickname }} ({{ detailData.senderId }})
      </ElDescriptionsItem>
      <ElDescriptionsItem label="接收人">
        {{ detailData.receiverNickname }} ({{ detailData.receiverId }})
      </ElDescriptionsItem>
      <ElDescriptionsItem label="类型">
        <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="MESSAGE_PRIVATE_READ_ENABLED" label="状态">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="detailData.status" />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="MESSAGE_PRIVATE_READ_ENABLED" label="回执">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="detailData.receiptStatus" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送时间" :span="2">
        {{ formatDateTime(detailData.sendTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="消息内容" :span="2">
        <MessageContentPreview
          :type="detailData.type"
          :content="detailData.content"
          :sender-nickname="detailData.senderNickname"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="原始 JSON" :span="2">
        <pre
          class="m-0 whitespace-pre-wrap break-all font-mono text-12px bg-[#f5f5f5] p-8px rounded-4px"
          >{{ formatJson(detailData.content) }}</pre>
      </ElDescriptionsItem>
    </ElDescriptions>
  </ElDialog>
</template>
