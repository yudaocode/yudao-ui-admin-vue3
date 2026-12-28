<script lang="ts" setup>
import type { SmsChannelSimpleRespVO } from '@/api/system/sms/channel'
import type { SmsLogRespVO } from '@/api/system/sms/log'

import { getSimpleSmsChannelList } from '@/api/system/sms/channel'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SystemSmsLogDetail' })

const dialogVisible = ref(false)
const detailData = ref<SmsLogRespVO>() // 直接使用列表行数据
const channelList = ref<SmsChannelSimpleRespVO[]>([])

/** 打开弹窗 */
async function open(row: SmsLogRespVO) {
  dialogVisible.value = true
  detailData.value = row
  // 加载短信渠道选项
  channelList.value = await getSimpleSmsChannelList()
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="详情" width="800">
    <ElDescriptions v-if="detailData" :column="1" border>
      <ElDescriptionsItem label="日志主键" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="短信渠道">
        {{ channelList.find((channel) => channel.id === detailData?.channelId)?.signature }}
        <DictTag :type="DICT_TYPE.SYSTEM_SMS_CHANNEL_CODE" :value="detailData.channelCode" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="短信模板">
        {{ detailData.templateId }} | {{ detailData.templateCode }}
        <DictTag :type="DICT_TYPE.SYSTEM_SMS_TEMPLATE_TYPE" :value="detailData.templateType!" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 的模板编号">
        {{ detailData.apiTemplateId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户信息">
        {{ detailData.mobile }}
        <span v-if="detailData.userType && detailData.userId">
          <DictTag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
          ({{ detailData.userId }})
        </span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="短信内容">
        {{ detailData.templateContent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="短信参数">
        {{ detailData.templateParams }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送状态">
        <DictTag :type="DICT_TYPE.SYSTEM_SMS_SEND_STATUS" :value="detailData.sendStatus!" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送时间">
        {{ formatDateTime(detailData.sendTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 发送结果">
        {{ detailData.apiSendCode }} | {{ detailData.apiSendMsg }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 短信编号">
        {{ detailData.apiSerialNo }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 请求编号">
        {{ detailData.apiRequestId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 接收状态">
        <DictTag :type="DICT_TYPE.SYSTEM_SMS_RECEIVE_STATUS" :value="detailData.receiveStatus!" />
        {{ formatDateTime(detailData.receiveTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="API 接收结果">
        {{ detailData.apiReceiveCode }} | {{ detailData.apiReceiveMsg }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
