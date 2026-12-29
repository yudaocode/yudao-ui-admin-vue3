<!-- 成绩排行榜弹窗 -->
<script lang="ts" setup>
import type { ExamRankItemRespVO, ExamRankRespVO } from '@/api/exam/examination/statistics'

import { getExamRank } from '@/api/exam/portal/exam'
import { dateTimeColumnFormatter } from '@/utils/date'
import { ExamRankColors, formatUsedTime } from '@/views/exam/utils'

defineOptions({ name: 'ExamRankDialog' })

const dialogVisible = ref(false) // 弹窗是否展示
const title = ref('') // 弹窗标题
const loading = ref(false) // 是否加载中
const data = ref<ExamRankRespVO>() // 成绩排名

/** 打开弹窗 */
async function open(examinationId: number, examName?: string) {
  title.value = examName ? `成绩排行榜 - ${examName}` : '成绩排行榜'
  dialogVisible.value = true
  data.value = undefined
  loading.value = true
  try {
    data.value = await getExamRank(examinationId)
  } catch {
    // 加载失败时，请求层已提示原因，直接关闭弹窗
    dialogVisible.value = false
  } finally {
    loading.value = false
  }
}

/** 高亮本人所在行 */
function getRowClassName({ row }: { row: ExamRankItemRespVO }) {
  return row.self ? '!bg-[var(--el-color-primary-light-9)]' : ''
}

/** 供父组件打开成绩排行榜弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="860px">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="data">
        <!-- 个人排名 -->
        <div
          class="mb-16px flex flex-wrap items-center gap-x-40px gap-y-12px rounded-6px bg-[var(--el-fill-color-light)] px-20px py-14px"
        >
          <template v-if="data.myRank">
            <div>
              <div class="text-[var(--el-text-color-secondary)]">我的名次</div>
              <div class="mt-4px text-20px font-bold text-[var(--el-color-primary)]">
                第 {{ data.myRank }} / {{ data.totalCount }} 名
              </div>
            </div>
            <div>
              <div class="text-[var(--el-text-color-secondary)]">有效成绩</div>
              <div class="mt-4px text-20px font-bold">{{ data.myScore }} 分</div>
            </div>
            <div>
              <div class="text-[var(--el-text-color-secondary)]">作答用时</div>
              <div class="mt-4px text-20px font-bold">
                {{ formatUsedTime(data.myDurationSeconds) }}
              </div>
            </div>
          </template>
          <span v-else> 共 {{ data.totalCount }} 人参与排名，你还没有有效成绩，暂未上榜 </span>
        </div>

        <!-- 排行榜 -->
        <ElTable :data="data.list" :row-class-name="getRowClassName" max-height="480">
          <ElTableColumn align="center" label="名次" width="80">
            <template #default="scope">
              <ElTag
                v-if="ExamRankColors[scope.row.rank]"
                :color="ExamRankColors[scope.row.rank]"
                class="!border-none"
                effect="dark"
                round
              >
                {{ scope.row.rank }}
              </ElTag>
              <span v-else>{{ scope.row.rank }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="考生姓名" min-width="140" show-overflow-tooltip>
            <template #default="scope">
              {{ scope.row.nickname }}
              <ElTag v-if="scope.row.self" class="ml-6px" size="small">本人</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="部门" min-width="120" prop="deptName" show-overflow-tooltip />
          <ElTableColumn align="center" label="成绩" prop="score" width="90" />
          <ElTableColumn align="center" label="用时" width="150">
            <template #default="scope">{{ formatUsedTime(scope.row.durationSeconds) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="交卷时间"
            prop="submitTime"
            width="180"
          />
        </ElTable>
        <div
          v-if="data.totalCount > data.list.length"
          class="mt-10px text-[var(--el-text-color-secondary)]"
        >
          只展示前 {{ data.list.length }} 条
        </div>
      </template>
    </div>
  </Dialog>
</template>
