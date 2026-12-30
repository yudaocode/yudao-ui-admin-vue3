<!-- 证照状态标签：带剩余或过期天数 -->
<script lang="ts" setup>
import { DICT_TYPE, TmsCertStateEnum } from '@/utils/constants'
import { formatRemainDays } from '@/views/tms/utils'

defineOptions({ name: 'TmsCertStateTag' })

defineProps<{
  state?: number // 证照状态，参见 TmsCertStateEnum 枚举
  remainDays?: number // 剩余天数，过期为负数
}>()
</script>

<template>
  <div v-if="state !== undefined && state !== null" class="inline-flex items-center gap-4px">
    <DictTag :type="DICT_TYPE.TMS_CERT_STATE" :value="state" />
    <span
      v-if="state === TmsCertStateEnum.EXPIRING || state === TmsCertStateEnum.EXPIRED"
      class="text-12px text-gray-500"
    >
      {{ formatRemainDays(remainDays) }}
    </span>
  </div>
</template>
