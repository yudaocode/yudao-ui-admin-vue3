<script lang="ts" setup>
import type { NotifyMessageRespVO } from '@/api/system/notify/message'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SystemNotifyMessageDetail' })

const dialogVisible = ref(false)
const detailData = ref<NotifyMessageRespVO>()

/** 打开弹窗 */
function open(data: NotifyMessageRespVO) {
  dialogVisible.value = true
  // 列表行已包含全部详情字段，直接展示
  detailData.value = data
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="站内信详情">
    <ElDescriptions v-if="detailData" :column="1" border>
      <ElDescriptionsItem label="编号" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户类型">
        <DictTag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户编号">
        {{ detailData.userId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模版编号">
        {{ detailData.templateId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模板编码">
        {{ detailData.templateCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送人名称">
        {{ detailData.templateNickname }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模版内容">
        {{ detailData.templateContent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模版参数">
        {{ detailData.templateParams }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模版类型">
        <DictTag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="detailData.templateType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="是否已读">
        <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData.readStatus" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="阅读时间">
        {{ formatDateTime(detailData.readTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
