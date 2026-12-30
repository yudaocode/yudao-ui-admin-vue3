<!-- 收藏的考试列表 -->
<script lang="ts" setup>
import type { ExamPortalExamRespVO } from '@/api/exam/portal/exam'

import { getFavoriteExamList } from '@/api/exam/portal/favorite'
import { checkPermi } from '@/utils/permission'
import { ExamPortalExamCard } from '@/views/exam/portal/exam/components'
import PreCheck from '@/views/exam/portal/exam/modules/pre-check.vue'
import RankDialog from '@/views/exam/portal/exam/modules/rank-dialog.vue'

defineOptions({ name: 'ExamFavoriteExamList' })

const router = useRouter()

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalExamRespVO[]>([]) // 考试列表
const preCheckRef = ref<InstanceType<typeof PreCheck>>()
const rankDialogRef = ref<InstanceType<typeof RankDialog>>()
const examPermission = checkPermi(['exam:portal-exam:query']) // 是否有我的考试权限；没有时不能参加考试、查看排行榜
let deactivated = false // 是否离开过页面

/** 查询考试列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getFavoriteExamList()
  } finally {
    loading.value = false
  }
}

/** 打开考前确认弹窗 */
async function handleOpenPreCheck(examinationId: number) {
  try {
    await preCheckRef.value?.open(examinationId)
  } catch {
    // 加载失败时，请求层已提示原因，弹窗已关闭
  }
}

/** 继续考试 */
function handleContinue(answerId?: number) {
  if (answerId) {
    void router.push({ name: 'ExamPortalAnswer', query: { id: answerId } })
  }
}

/** 考试返回后，刷新列表 */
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
    <ElEmpty v-if="!loading && list.length === 0" description="暂无收藏的考试" />
    <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),420px))] gap-16px">
      <ExamPortalExamCard
        v-for="exam in list"
        :key="exam.id"
        :exam="exam"
        :readonly="!examPermission"
        show-result
        @continue="handleContinue"
        @favorite="getList"
        @start="handleOpenPreCheck"
      >
        <ElButton
          v-if="examPermission && exam.rankVisible"
          class="!ml-0 flex-1"
          @click="rankDialogRef?.open(exam.id, exam.name)"
        >
          排行榜
        </ElButton>
      </ExamPortalExamCard>
    </div>
  </div>

  <!-- 考前确认弹窗 -->
  <PreCheck ref="preCheckRef" @success="handleContinue" />
  <!-- 成绩排行榜弹窗 -->
  <RankDialog ref="rankDialogRef" />
</template>
