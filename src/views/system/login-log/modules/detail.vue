<script lang="ts" setup>
import type { LoginLogRespVO } from '@/api/system/login-log'

import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SystemLoginLogDetail' })

const dialogVisible = ref(false)
const detailData = ref<LoginLogRespVO>()

/** 打开弹窗 */
function open(data: LoginLogRespVO) {
  dialogVisible.value = true
  // 列表行已包含全部详情字段，直接展示
  detailData.value = data
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="登录日志详情" width="800">
    <ElDescriptions v-if="detailData" :column="1" border>
      <ElDescriptionsItem label="日志编号" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="登录类型">
        <DictTag :type="DICT_TYPE.SYSTEM_LOGIN_TYPE" :value="detailData.logType" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户名称">
        {{ detailData.username }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="登录地址">
        {{ detailData.userIp }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="浏览器">
        {{ detailData.userAgent }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="登陆结果">
        <DictTag :type="DICT_TYPE.SYSTEM_LOGIN_RESULT" :value="detailData.result" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="登录日期">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
