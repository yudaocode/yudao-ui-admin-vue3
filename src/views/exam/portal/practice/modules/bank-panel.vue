<!-- 可以刷题的题库 -->
<script lang="ts" setup>
import type { ExamPortalPracticeBankRespVO } from '@/api/exam/portal/practice'

import { getPracticeBankList } from '@/api/exam/portal/practice'
import { DICT_TYPE, ExamPracticeModeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ExamPracticeBankPanel' })

const emit = defineEmits<{ start: [mode: number, bankId?: number, restart?: boolean] }>()

const message = useMessage() // 消息弹窗

const loading = ref(true) // 列表的加载中
const list = ref<ExamPortalPracticeBankRespVO[]>([]) // 题库列表

/** 查询题库列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getPracticeBankList()
  } finally {
    loading.value = false
  }
}

/** 从第 1 题重新开始 */
async function handleRestart(bankId: number) {
  try {
    // 二次确认
    await message.confirm('是否从第 1 题重新开始？已有的刷题记录和错题会保留。')
  } catch {
    return
  }
  emit('start', ExamPracticeModeEnum.ORDER, bankId, true)
}

/** 查询题型的试题数 */
function getTypeCounts(bank: ExamPortalPracticeBankRespVO) {
  return getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)
    .map((dict) => ({
      label: dict.label,
      count: bank.typeCounts[dict.value] ?? 0
    }))
    .filter((item) => item.count > 0)
}

/** 查询练习进度 */
function getPercentage(bank: ExamPortalPracticeBankRespVO) {
  return bank.questionCount > 0
    ? Math.min(Math.round((bank.practicedCount / bank.questionCount) * 100), 100)
    : 0
}

defineExpose({ getList })

/** 初始化 */
onMounted(getList)
</script>

<template>
  <div v-loading="loading" class="min-h-200px">
    <ElEmpty v-if="!loading && list.length === 0" description="暂无开放刷题的题库" />
    <div class="bank-grid">
      <div v-for="bank in list" :key="bank.id" class="bank-card">
        <div class="flex items-start gap-8px">
          <div class="min-w-0 flex-1 break-words text-16px font-bold">{{ bank.name }}</div>
          <ElTag class="flex-none" :type="bank.allDept ? 'success' : 'info'">
            {{ bank.allDept ? '全员' : '本部门' }}
          </ElTag>
        </div>
        <div class="mt-8px flex flex-1 flex-wrap content-start gap-6px">
          <span class="mr-4px">共 {{ bank.questionCount }} 题</span>
          <ElTag v-for="item in getTypeCounts(bank)" :key="item.label" size="small" type="info">
            {{ item.label }} {{ item.count }}
          </ElTag>
        </div>
        <div class="mt-12px flex justify-between text-13px">
          <span>已练 {{ bank.practicedCount }} / {{ bank.questionCount }} 题</span>
          <span v-if="bank.rightRate !== undefined && bank.rightRate !== null">
            正确率 {{ bank.rightRate }}%
          </span>
        </div>
        <ElProgress :percentage="getPercentage(bank)" :show-text="false" class="my-8px" />
        <div class="mt-8px flex flex-wrap gap-8px">
          <ElButton
            :disabled="bank.questionCount === 0"
            size="small"
            type="primary"
            @click="emit('start', ExamPracticeModeEnum.ORDER, bank.id)"
          >
            {{ bank.practicedCount > 0 ? '继续练习' : '顺序练习' }}
          </ElButton>
          <ElButton
            v-if="bank.practicedCount > 0"
            class="!ml-0"
            size="small"
            @click="handleRestart(bank.id)"
          >
            重新开始
          </ElButton>
          <ElButton
            :disabled="bank.questionCount === 0"
            class="!ml-0"
            size="small"
            @click="emit('start', ExamPracticeModeEnum.RANDOM, bank.id)"
          >
            随机练习
          </ElButton>
          <ElButton
            :disabled="bank.wrongCount === 0"
            class="!ml-0"
            plain
            size="small"
            type="danger"
            @click="emit('start', ExamPracticeModeEnum.WRONG, bank.id)"
          >
            错题重练（{{ bank.wrongCount }}）
          </ElButton>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.bank-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.bank-card {
  display: flex;
  flex-direction: column;
  max-width: 460px;
  padding: 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;
}

@media (width <= 480px) {
  .bank-grid {
    grid-template-columns: 1fr;
  }
}
</style>
