<!-- 答卷详情 -->
<script lang="ts" setup>
import type { SurveyAnswerDetailRespVO, SurveyAnswerRespVO } from '@/api/survey/answer'
import type { AnswerPrintTemplate } from '@/views/survey/components/print'

import { isCancel } from 'axios'

import { cancelSurveyAnswer, getSurveyAnswer } from '@/api/survey/answer'
import { getAreaTree } from '@/api/system/area'
import {
  DICT_TYPE,
  SurveyAnswerAuditStatusEnum,
  SurveyAnswerAuditStatusOptions,
  SurveyAnswerStatusEnum,
  SurveyPaginationModeEnum
} from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { parseSchema } from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'
import {
  buildDimensionOption,
  formatAnswerDuration,
  formatScoreRate,
  formatStatNumber
} from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import DataStatChart from './stat-chart.vue'

defineOptions({ name: 'SurveyDataAnswerDetail' })
const props = defineProps<{
  auditVisible: boolean // 是否展示审核操作
  canDelete: boolean
  canExport: boolean
  canUpdate: boolean
  checkInVisible: boolean // 是否展示核销信息与操作
  printing: boolean // 是否正在准备打印
  switchScreenVisible: boolean // 是否展示切屏次数
}>()
const emit = defineEmits<{
  audit: [rows: SurveyAnswerRespVO[], auditStatus: number]
  checkIn: [row: SurveyAnswerRespVO]
  delete: [row: SurveyAnswerRespVO]
  edit: [id: number]
  print: [template: AnswerPrintTemplate, ids: number[]]
  printWord: [ids: number[]]
  status: [status: number, rows: SurveyAnswerRespVO[]]
}>()

const { getChannelName, survey } = useDataContext()

const drawerVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const answerId = ref<number>()
const detail = ref<SurveyAnswerDetailRespVO>()

const schema = computed(() => {
  if (!detail.value) {
    return undefined
  }
  const data = parseSchema(detail.value.schema)
  return {
    ...data,
    style: { ...data.style, paginationMode: SurveyPaginationModeEnum.SINGLE }
  }
})
const evaluation = computed(() => detail.value?.evaluation)
const audit = computed(() =>
  detail.value && detail.value.auditStatus !== SurveyAnswerAuditStatusEnum.NONE
    ? SurveyAnswerAuditStatusOptions.find((item) => item.value === detail.value?.auditStatus)
    : undefined
) // 审核状态，无需审核时不展示
const auditable = computed(
  () =>
    props.canUpdate && props.auditVisible && detail.value?.status === SurveyAnswerStatusEnum.VALID
)
const checkInable = computed(
  () =>
    props.canUpdate &&
    props.checkInVisible &&
    detail.value?.status === SurveyAnswerStatusEnum.VALID &&
    !detail.value.anonymous &&
    !detail.value.checkInTime &&
    (detail.value.auditStatus === SurveyAnswerAuditStatusEnum.NONE ||
      detail.value.auditStatus === SurveyAnswerAuditStatusEnum.APPROVED)
) // 待审核、审核不通过的答卷不能核销
const chartFileName = computed(() =>
  detail.value?.anonymous
    ? `${survey.value.title}-测评`
    : `${survey.value.title}-测评-${detail.value?.id}`
) // 匿名答卷不带编号，避免泄露提交先后
const dimensionOption = computed(() => {
  const dimensions = evaluation.value?.dimensions ?? []
  return buildDimensionOption(
    dimensions.map((item) => item.name),
    [{ name: '得分率', values: dimensions.map((item) => item.rate) }]
  )
})

/** 是否已有审核结论 */
function isAudited(auditStatus: number) {
  return (
    auditStatus === SurveyAnswerAuditStatusEnum.APPROVED ||
    auditStatus === SurveyAnswerAuditStatusEnum.REJECTED
  )
}

/** 抽屉是否仍在展示指定答卷 */
function isShowing(id: number) {
  return drawerVisible.value && answerId.value === id
}

/** 加载答卷 */
async function getDetail() {
  const id = answerId.value
  if (!id) {
    return
  }
  // 取消未完成的查询，避免重新加载同一份答卷时受旧结果影响
  cancelSurveyAnswer()
  loading.value = true
  failed.value = false
  detail.value = undefined
  try {
    const data = await getSurveyAnswer(id)
    // 抽屉已关闭或切换到其它答卷时丢弃，避免作废、删除到其它答卷
    if (!isShowing(id)) {
      return
    }
    if (data?.id === id) {
      detail.value = data
    } else {
      failed.value = true
    }
  } catch (error) {
    if (isCancel(error) || !isShowing(id)) {
      return
    }
    failed.value = true
  }
  // 不使用 finally：被取消或丢弃的查询不能结束当前答卷的加载状态
  loading.value = false
}

/** 打开抽屉 */
function open(id: number) {
  answerId.value = id
  drawerVisible.value = true
  return getDetail()
}

/** 打印当前答卷 */
function handlePrint(command: 'word' | AnswerPrintTemplate) {
  if (!detail.value) {
    return
  }
  const ids = [detail.value.id]
  if (command === 'word') {
    emit('printWord', ids)
  } else {
    emit('print', command, ids)
  }
}

/** 切换到相邻的答卷 */
function handleSwitch(id?: number | null) {
  if (id) {
    answerId.value = id
    return getDetail()
  }
}

/** 重新加载，抽屉关闭时跳过 */
async function refresh() {
  if (drawerVisible.value) {
    await getDetail()
  }
}

/** 关闭抽屉，并取消未完成的查询 */
function close() {
  drawerVisible.value = false
  if (loading.value) {
    cancelSurveyAnswer()
    loading.value = false
  }
}

/** 组件卸载时，取消未完成的查询 */
onBeforeUnmount(close)

/** 供父组件打开、刷新与关闭抽屉 */
defineExpose({ close, open, refresh })
</script>

<template>
  <!-- 点击关闭时，v-model 在动画结束后才更新，因此监听动画开始时触发的 close -->
  <ElDrawer v-model="drawerVisible" size="860px" destroy-on-close @close="close">
    <template #header>
      <div class="flex items-center gap-8px">
        <span class="text-16px font-600">
          {{ detail?.anonymous ? '匿名答卷' : `答卷 ${detail?.id ?? ''}` }}
        </span>
        <template v-if="detail">
          <DictTag :type="DICT_TYPE.SURVEY_ANSWER_STATUS" :value="detail.status" />
        </template>
        <div class="ml-auto flex items-center">
          <ElButton :disabled="loading || !detail?.prevId" @click="handleSwitch(detail?.prevId)">
            上一份
          </ElButton>
          <ElButton :disabled="loading || !detail?.nextId" @click="handleSwitch(detail?.nextId)">
            下一份
          </ElButton>
        </div>
      </div>
    </template>
    <div v-loading="loading" class="min-h-240px">
      <ElResult v-if="failed" icon="error" title="答卷加载失败" sub-title="答卷可能已被删除">
        <template #extra><ElButton @click="getDetail">重试</ElButton></template>
      </ElResult>
      <template v-else-if="detail && schema">
        <!-- 提交信息 -->
        <ElDescriptions :column="2" border :label-width="96" class="mb-16px">
          <ElDescriptionsItem label="提交人">
            {{ detail.anonymous ? '匿名' : detail.userName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="部门">{{ detail.deptName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="提交时间">
            {{ detail.anonymous ? formatDate(detail.endTime) : formatDateTime(detail.endTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="用时">
            {{ formatAnswerDuration(detail.duration) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="渠道">
            {{ getChannelName(detail.channelCode) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="版本">V{{ detail.version }}</ElDescriptionsItem>
          <template v-if="!detail.anonymous">
            <ElDescriptionsItem label="IP">{{ detail.userIp }}</ElDescriptionsItem>
            <ElDescriptionsItem label="IP 归属地">{{ detail.ipRegion }}</ElDescriptionsItem>
            <ElDescriptionsItem label="操作系统">{{ detail.os }}</ElDescriptionsItem>
            <ElDescriptionsItem label="浏览器">{{ detail.browser }}</ElDescriptionsItem>
            <ElDescriptionsItem label="浏览器标识" :span="2">
              {{ detail.userAgent }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="透传参数" :span="2">
              {{ detail.extValue }}
            </ElDescriptionsItem>
          </template>
          <ElDescriptionsItem v-if="switchScreenVisible" label="切屏次数" :span="2">
            <ElTag v-if="detail.switchScreenCount > 0" type="warning">
              {{ detail.switchScreenCount }} 次
            </ElTag>
            <template v-else>0 次</template>
          </ElDescriptionsItem>
          <template v-if="checkInVisible && !detail.anonymous">
            <ElDescriptionsItem label="核销码">{{ detail.checkInCode }}</ElDescriptionsItem>
            <ElDescriptionsItem label="核销时间">
              {{ detail.checkInTime ? formatDateTime(detail.checkInTime) : '未核销' }}
            </ElDescriptionsItem>
          </template>
          <ElDescriptionsItem v-if="audit" label="审核状态" :span="2">
            <ElTag :type="audit.tagType">{{ audit.label }}</ElTag>
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="detail.reviewRemark"
            :label="isAudited(detail.auditStatus) ? '审核意见' : '处理备注'"
            :span="2"
          >
            {{ detail.reviewRemark }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <!-- 测评 -->
        <section v-if="evaluation" class="mb-16px">
          <h3 class="mb-12px text-15px font-600">测评结果</h3>
          <div class="mb-8px flex items-baseline gap-8px">
            <span class="text-28px font-600">{{ formatStatNumber(evaluation.total) }}</span>
            <span class="text-[var(--el-text-color-secondary)]">
              / {{ formatStatNumber(evaluation.max) }} 分
            </span>
            <ElTag v-if="evaluation.levelName">{{ evaluation.levelName }}</ElTag>
          </div>
          <template v-if="evaluation.dimensions.length">
            <DataStatChart :option="dimensionOption" :height="300" :file-name="chartFileName" />
            <ElTable :data="evaluation.dimensions">
              <ElTableColumn label="维度" prop="name" min-width="140" />
              <ElTableColumn label="得分" width="100">
                <template #default="{ row }">{{ formatStatNumber(row.score) }}</template>
              </ElTableColumn>
              <ElTableColumn label="得分率" width="100">
                <template #default="{ row }">{{ formatScoreRate(row.rate) }}</template>
              </ElTableColumn>
              <ElTableColumn label="等级" prop="levelName" min-width="120" />
            </ElTable>
          </template>
        </section>

        <!-- 答案 -->
        <SurveyRenderer
          :key="detail.id"
          :model-value="detail.answers"
          mode="readonly"
          :schema="schema"
          :title="survey.title"
          description=""
          :anonymous="detail.anonymous"
          :quotas="[]"
          :server-time="Date.now()"
          :load-area-tree="getAreaTree"
        />
      </template>
    </div>
    <template v-if="detail" #footer>
      <ElDropdown class="mr-12px" :disabled="printing" @command="handlePrint">
        <ElButton :loading="printing">打印</ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem command="registration">报名表</ElDropdownItem>
            <ElDropdownItem command="evaluation" :disabled="!evaluation">测评报告</ElDropdownItem>
            <ElDropdownItem v-if="canExport" command="word">
              Word 模板套打（.docx）
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
      <template v-if="auditable">
        <ElButton
          v-if="detail.auditStatus !== SurveyAnswerAuditStatusEnum.APPROVED"
          type="success"
          plain
          @click="emit('audit', [detail], SurveyAnswerAuditStatusEnum.APPROVED)"
        >
          通过
        </ElButton>
        <ElButton
          v-if="detail.auditStatus !== SurveyAnswerAuditStatusEnum.REJECTED && !detail.checkInTime"
          type="warning"
          plain
          @click="emit('audit', [detail], SurveyAnswerAuditStatusEnum.REJECTED)"
        >
          不通过
        </ElButton>
      </template>
      <ElButton v-if="checkInable" @click="emit('checkIn', detail)">核销</ElButton>
      <ElButton
        v-if="canUpdate && detail.status === SurveyAnswerStatusEnum.VALID"
        @click="emit('edit', detail.id)"
      >
        编辑
      </ElButton>
      <ElButton
        v-if="canUpdate && detail.status === SurveyAnswerStatusEnum.VALID"
        type="danger"
        plain
        @click="emit('status', SurveyAnswerStatusEnum.INVALID, [detail])"
      >
        作废
      </ElButton>
      <ElButton
        v-if="canUpdate && detail.status === SurveyAnswerStatusEnum.INVALID"
        @click="emit('status', SurveyAnswerStatusEnum.VALID, [detail])"
      >
        恢复
      </ElButton>
      <ElButton v-if="canDelete" type="danger" @click="emit('delete', detail)">删除</ElButton>
    </template>
  </ElDrawer>
</template>
