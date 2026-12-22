<script lang="ts" setup>
import type { ApiAccessLogRespVO } from '@/api/infra/api-access-log'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateRangeText } from '@/utils/date'

defineOptions({ name: 'ApiAccessLogDetail' })

const dialogVisible = ref(false)
const detailData = ref<ApiAccessLogRespVO>()

/** 打开弹窗 */
function open(data: ApiAccessLogRespVO) {
  dialogVisible.value = true
  // 列表行已包含全部详情字段，直接展示
  detailData.value = data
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
      <ElDescriptionsItem label="链路追踪">
        {{ detailData.traceId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="应用名">
        {{ detailData.applicationName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户信息">
        {{ detailData.userId }}
        <dict-tag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户 IP">
        {{ detailData.userIp }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户 UA">
        {{ detailData.userAgent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求信息">
        {{ detailData.requestMethod }} {{ detailData.requestUrl }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求参数">
        {{ detailData.requestParams }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求结果">
        {{ detailData.responseBody }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求时间">
        {{ formatDateRangeText(detailData.beginTime, detailData.endTime, 'YYYY-MM-DD HH:mm:ss') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="请求耗时">{{ detailData.duration }} ms</ElDescriptionsItem>
      <ElDescriptionsItem label="操作结果">
        <div v-if="detailData.resultCode === 0">正常</div>
        <div v-else-if="detailData.resultCode > 0">
          失败 | {{ detailData.resultCode }} | {{ detailData.resultMsg }}
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作模块">
        {{ detailData.operateModule }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作名">
        {{ detailData.operateName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="操作名">
        <dict-tag :type="DICT_TYPE.INFRA_OPERATE_TYPE" :value="detailData.operateType" />
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
