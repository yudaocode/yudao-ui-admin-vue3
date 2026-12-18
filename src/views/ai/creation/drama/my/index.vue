<!-- AI 短剧：我的项目；新建、编辑项目跳转到独立路由的项目表单，公开成片在独立的「短剧市场」 -->
<script setup lang="ts">
import { DramaProjectMyList } from '../project/components'

defineOptions({ name: 'AiDrama' })

const { push } = useRouter()

const myListRef = ref<InstanceType<typeof DramaProjectMyList>>()

/** 新增或编辑项目：同一个独立路由的项目表单，可刷新、返回 */
function handleForm(id?: number) {
  if (id) {
    push({ name: 'AiDramaProject', params: { id } })
  } else {
    push({ name: 'AiDramaProjectCreate' })
  }
}

/** 初始化：首次加载列表（页面未缓存时只有 onMounted）；从项目表单返回时，刷新列表 */
let activated = false // 是否已激活过：缓存页面首次激活紧随 onMounted，不重复加载

/** 初始化 */
onMounted(() => {
  myListRef.value?.handleRefresh()
})
onActivated(() => {
  if (!activated) {
    activated = true
    return
  }
  myListRef.value?.handleRefresh()
})
</script>

<template>
  <DocAlert title="AI 短剧制作" url="https://doc.iocoder.cn/ai/drama/" />

  <ContentWrap>
    <!-- 「新建项目」「短剧市场」在我的项目的查询操作区，与芋道其它列表的新增入口一致 -->
    <DramaProjectMyList
      ref="myListRef"
      @edit="handleForm"
      @create="handleForm()"
      @market="push({ name: 'AiDramaMarket' })"
    />
  </ContentWrap>
</template>
