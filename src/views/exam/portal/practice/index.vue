<!-- 我的练习 -->
<script lang="ts" setup>
import type { ExamPortalPracticeBankRespVO } from '@/api/exam/portal/practice'

import { getPracticeBankList } from '@/api/exam/portal/practice'
import { ExamPortalPracticeSortOptions } from '@/utils/constants'

import { ExamPortalPracticeBankCard } from './components'

defineOptions({ name: 'ExamPortalPractice' })

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalPracticeBankRespVO[]>([]) // 题库列表
const sortByHeat = ref(false) // 是否按热度排序；否则保持默认排序
const onlyFavorite = ref(false) // 是否只看已收藏
let deactivated = false // 是否离开过页面

const banks = computed(() => {
  const result = list.value.filter((bank) => !onlyFavorite.value || bank.favorite)
  if (!sortByHeat.value) {
    return result
  }
  return result.sort(
    (a, b) => b.practiceUserCount - a.practiceUserCount || b.favoriteCount - a.favoriteCount
  )
}) // 展示的题库列表

/** 查询题库列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getPracticeBankList()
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
  <ContentWrap>
    <div class="mb-16px flex flex-wrap items-center justify-end gap-16px">
      <ElCheckbox v-model="onlyFavorite">只看已收藏</ElCheckbox>
      <ElRadioGroup v-model="sortByHeat">
        <ElRadioButton
          v-for="item in ExamPortalPracticeSortOptions"
          :key="item.label"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
    </div>
    <div v-loading="loading" class="min-h-200px">
      <ElEmpty
        v-if="!loading && banks.length === 0"
        :description="onlyFavorite ? '暂无已收藏的题库' : '暂无开放刷题的题库'"
      />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-16px">
        <ExamPortalPracticeBankCard
          v-for="bank in banks"
          :key="bank.id"
          :bank="bank"
          @favorite="getList"
        />
      </div>
    </div>
  </ContentWrap>
</template>
