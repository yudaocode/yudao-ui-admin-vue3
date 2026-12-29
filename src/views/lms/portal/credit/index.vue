<!-- 我的学分页 -->
<script lang="ts" setup>
import type { LmsPortalCreditSummaryRespVO } from '@/api/lms/portal/study'

import { getMyCreditSummary } from '@/api/lms/portal/study'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'LmsPortalCredit' })

const YEAR_COUNT = 5 // 可查询的最近年数

const loading = ref(false)
const currentYear = new Date().getFullYear()
const creditYear = ref(currentYear)
const summary = ref<LmsPortalCreditSummaryRespVO>()

/** 加载年度学分 */
async function getSummary() {
  loading.value = true
  try {
    summary.value = await getMyCreditSummary(creditYear.value)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getSummary)
</script>

<template>
  <ContentWrap data-testid="lms-my-credit-summary" title="我的年度学分">
    <div v-loading="loading">
      <div class="mb-16px flex flex-wrap items-center gap-16px">
        <ElSelect v-model="creditYear" class="!w-240px" @change="getSummary">
          <ElOption
            v-for="index in YEAR_COUNT"
            :key="index"
            :label="`${currentYear - index + 1} 年`"
            :value="currentYear - index + 1"
          />
        </ElSelect>
        <span>
          已获得 <b class="text-20px">{{ summary?.totalCredit ?? 0 }}</b> 学分
        </span>
      </div>
      <ElTable :data="summary?.records ?? []" empty-text="本年度暂无学分记录">
        <ElTableColumn align="center" label="类型" width="100">
          <template #default="{ row }">
            <DictTag :type="LMS_DICT_TYPE.CREDIT_BIZ_TYPE" :value="row.bizType" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="课程" min-width="180" prop="courseName" show-overflow-tooltip />
        <ElTableColumn align="center" label="学分" prop="credit" width="90" />
        <ElTableColumn align="center" label="获得时间" width="170">
          <template #default="{ row }">{{ formatDateTime(row.gainTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="说明" min-width="160" prop="remark" show-overflow-tooltip />
      </ElTable>
    </div>
  </ContentWrap>
</template>
