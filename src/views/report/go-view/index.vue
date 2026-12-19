<!-- GoView 大屏页 -->
<script lang="ts" setup>
import { getAccessToken, getRefreshToken } from '@/utils/auth'
import { IFrame } from '@/components/iframe'

defineOptions({ name: 'GoView' })

const src = ref(
  `${import.meta.env.VITE_GOVIEW_URL}?accessToken=${getAccessToken()}&refreshToken=${getRefreshToken()}`
)
</script>

<template>
  <DocAlert title="GoView 大屏" url="https://doc.iocoder.cn/report/screen/" />

  <ContentWrap :bodyStyle="{ padding: '0px' }" class="!mb-0">
    <IFrame :src="src" />
  </ContentWrap>
</template>
