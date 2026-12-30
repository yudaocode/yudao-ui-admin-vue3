<!-- 收藏的题库列表 -->
<script lang="ts" setup>
import type { ExamPortalPracticeBankRespVO } from '@/api/exam/portal/practice'

import { getFavoriteBankList } from '@/api/exam/portal/favorite'
import { checkPermi } from '@/utils/permission'
import { ExamPortalPracticeBankCard } from '@/views/exam/portal/practice/components'

defineOptions({ name: 'ExamFavoriteBankList' })

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalPracticeBankRespVO[]>([]) // 题库列表
const practicePermission = checkPermi([
  'exam:portal-practice:query',
  'exam:portal-user-question:query'
]) // 是否有刷题权限；没有时不能刷题
let deactivated = false // 是否离开过页面

/** 查询题库列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getFavoriteBankList()
  } finally {
    loading.value = false
  }
}

/** 刷题返回后，刷新列表 */
onActivated(() => {
  if (deactivated) {
    void getList()
  }
  deactivated = false
})
onDeactivated(() => (deactivated = true))

/** 初始化 */
onMounted(getList)
</script>

<template>
  <div v-loading="loading" class="min-h-200px">
    <ElEmpty v-if="!loading && list.length === 0" description="暂无收藏的题库" />
    <div class="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-16px">
      <ExamPortalPracticeBankCard
        v-for="bank in list"
        :key="bank.id"
        :bank="bank"
        :readonly="!practicePermission"
        @favorite="getList"
      />
    </div>
  </div>
</template>
