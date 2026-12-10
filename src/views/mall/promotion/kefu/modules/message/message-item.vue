<script lang="ts" setup>
import type { KeFuMessageRespVO } from '@/api/mall/promotion/kefu/message'

import { UserTypeEnum } from '@/utils/constants'

defineOptions({ name: 'MessageItem' })
defineProps<{
  message: KeFuMessageRespVO
}>()
</script>

<template>
  <!-- 消息组件 -->
  <div
    :class="[
      message.senderType === UserTypeEnum.MEMBER
        ? `ml-10px`
        : message.senderType === UserTypeEnum.ADMIN
          ? `mr-10px`
          : ''
    ]"
  >
    <slot></slot>
  </div>
</template>
