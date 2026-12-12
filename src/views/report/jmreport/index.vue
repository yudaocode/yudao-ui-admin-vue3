<!-- 积木报表页 -->
<script lang="ts" setup>
import { getRefreshToken } from '@/utils/auth'
import { IFrame } from '@/components/iframe'

defineOptions({ name: 'JimuReport' })

// 使用 getRefreshToken() 方法，而不使用 getAccessToken() 方法的原因：积木报表无法方便的刷新访问令牌
const src = ref(import.meta.env.VITE_BASE_URL + '/jmreport/list?token=' + getRefreshToken())
</script>

<template>
  <DocAlert title="积木报表" url="https://doc.iocoder.cn/report/jimu/" />

  <ContentWrap :bodyStyle="{ padding: '0px' }" class="!mb-0">
    <IFrame :src="src" />
  </ContentWrap>
</template>
