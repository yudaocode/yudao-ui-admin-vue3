<!-- SkyWalking 链路追踪页 -->
<script lang="ts" setup>
import { getConfigValueByKey } from '@/api/infra/config'
import { IFrame } from '@/components/iframe'

defineOptions({ name: 'InfraSkyWalking' })

const loading = ref(true)
const src = ref('http://skywalking.shop.iocoder.cn')

/** 初始化 */
onMounted(async () => {
  try {
    const data = await getConfigValueByKey('url.skywalking')
    if (data && data.length > 0) {
      src.value = data
    }
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <doc-alert title="服务监控" url="https://doc.iocoder.cn/server-monitor/" />

  <ContentWrap :bodyStyle="{ padding: '0px' }" class="!mb-0">
    <IFrame v-if="!loading" v-loading="loading" :src="src" />
  </ContentWrap>
</template>
