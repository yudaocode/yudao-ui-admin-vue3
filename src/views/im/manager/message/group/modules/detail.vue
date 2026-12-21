<script lang="ts" setup>
import type { ImGroupMessageManagerRespVO } from '@/api/im/manager/message/group'

import { DICT_TYPE, IM_AT_ALL_USER_ID } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { MESSAGE_GROUP_READ_ENABLED, IM_AT_ALL_NICKNAME, formatJson } from '@/views/im/utils'

import { MessageContentPreview } from '../../components'

defineOptions({ name: 'ImGroupMessageDetail' })

const dialogVisible = ref(false)
const detailData = ref<ImGroupMessageManagerRespVO>({} as ImGroupMessageManagerRespVO)

/** 打开详情 */
function open(row: ImGroupMessageManagerRespVO) {
  detailData.value = row
  dialogVisible.value = true
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="dialogVisible" title="群聊消息详情" width="700">
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="客户端编号">
        {{ detailData.clientMessageId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="群">
        {{ detailData.groupName }} ({{ detailData.groupId }})
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送人">
        {{ detailData.senderNickname }} ({{ detailData.senderId }})
      </ElDescriptionsItem>
      <ElDescriptionsItem label="类型">
        <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="MESSAGE_GROUP_READ_ENABLED" label="状态">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_STATUS" :value="detailData.status" />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="MESSAGE_GROUP_READ_ENABLED" label="回执">
        <DictTag :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS" :value="detailData.receiptStatus!" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="@用户" :span="2">
        <template v-if="detailData.atUserIds?.length">
          <span v-for="(userId, idx) in detailData.atUserIds" :key="userId">
            <span v-if="idx > 0">、</span>
            <template v-if="userId === IM_AT_ALL_USER_ID">@{{ IM_AT_ALL_NICKNAME }}</template>
            <template v-else>
              @{{ detailData.atUserNicknames?.[idx] || userId }}
              <span class="text-gray-400">({{ userId }})</span>
            </template>
          </span>
        </template>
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
