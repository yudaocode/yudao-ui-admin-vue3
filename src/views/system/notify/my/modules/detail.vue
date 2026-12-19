<script lang="ts" setup>
import type { NotifyMessageRespVO } from '@/api/system/notify/message'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'MyNotifyMessageDetailDetail' })

const dialogVisible = ref(false)
const detailData = ref({} as NotifyMessageRespVO)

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
    <el-descriptions :column="1" border>
      <el-descriptions-item label="发送人">
        {{ detailData.templateNickname }}
      </el-descriptions-item>
      <el-descriptions-item label="发送时间">
        {{ formatDateTime(detailData.createTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="消息类型">
        <DictTag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="detailData.templateType" />
      </el-descriptions-item>
      <el-descriptions-item label="是否已读">
        <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="detailData.readStatus" />
      </el-descriptions-item>
      <el-descriptions-item v-if="detailData.readStatus" label="阅读时间">
        {{ formatDateTime(detailData.readTime) }}
      </el-descriptions-item>
      <el-descriptions-item label="内容">
        {{ detailData.templateContent }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
