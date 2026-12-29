<!-- 培训计划的排课列表 -->
<script lang="ts" setup>
import type { LmsPlanRespVO } from '@/api/lms/plan'
import type { LmsPlanScheduleRespVO } from '@/api/lms/plan/schedule'

import {
  cancelPlanSchedule,
  deletePlanSchedule,
  getPlanScheduleList
} from '@/api/lms/plan/schedule'
import { DICT_TYPE, LmsPlanScheduleStatusEnum, LmsPlanStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ScheduleForm from './schedule-form.vue'

defineOptions({ name: 'LmsPlanSchedule' })

const props = defineProps<{ plan: LmsPlanRespVO }>()
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const loading = ref(false)
const list = ref<LmsPlanScheduleRespVO[]>([])
const formRef = ref<InstanceType<typeof ScheduleForm>>()
const editable = computed(
  () =>
    props.plan.status === LmsPlanStatusEnum.DRAFT ||
    props.plan.status === LmsPlanStatusEnum.PUBLISHED
)

/** 加载排课 */
async function getList() {
  loading.value = true
  try {
    list.value = await getPlanScheduleList(props.plan.id)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑排课 */
function handleForm(row?: LmsPlanScheduleRespVO) {
  formRef.value?.open(props.plan, row?.id)
}

/** 排课变更后刷新 */
async function handleSuccess() {
  await getList()
  emit('change')
}

/** 取消排课 */
async function handleCancel(row: LmsPlanScheduleRespVO) {
  try {
    await message.confirm(`确认取消排课“${row.title}”？取消后不再计入考勤。`)
  } catch {
    return
  }
  await cancelPlanSchedule(row.id)
  message.success('取消成功')
  await handleSuccess()
}

/** 删除排课 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deletePlanSchedule(id)
  message.success('删除成功')
  await handleSuccess()
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <ElButton
    v-if="editable"
    v-hasPermi="['lms:plan:update']"
    class="mb-12px"
    plain
    type="primary"
    @click="handleForm()"
  >
    <Icon class="mr-5px" icon="ep:plus" />
    新增排课
  </ElButton>
  <ElTable v-loading="loading" :data="list">
    <ElTableColumn label="日程标题" min-width="160" prop="title" show-overflow-tooltip />
    <ElTableColumn align="center" label="类型" width="100">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE" :value="row.type" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="必到" width="70">
      <template #default="{ row }">{{ row.required ? '是' : '否' }}</template>
    </ElTableColumn>
    <ElTableColumn align="center" label="时间" width="170">
      <template #default="{ row }">
        <div>{{ formatDateTime(row.startTime) }}</div>
        <div>{{ formatDateTime(row.endTime) }}</div>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="讲师" prop="lecturerName" width="100" />
    <ElTableColumn label="地点 / 参会链接" min-width="160" show-overflow-tooltip>
      <template #default="{ row }">{{ row.location || row.joinUrl }}</template>
    </ElTableColumn>
    <ElTableColumn align="center" label="关联课程" min-width="130" prop="courseName" />
    <ElTableColumn align="center" label="状态" width="90">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_STATUS" :value="row.status" />
      </template>
    </ElTableColumn>
    <ElTableColumn v-if="editable" align="center" fixed="right" label="操作" width="160">
      <template #default="{ row }">
        <template v-if="row.status === LmsPlanScheduleStatusEnum.NORMAL">
          <ElButton v-hasPermi="['lms:plan:update']" link type="primary" @click="handleForm(row)">
            编辑
          </ElButton>
          <ElButton v-hasPermi="['lms:plan:update']" link type="warning" @click="handleCancel(row)">
            取消
          </ElButton>
        </template>
        <ElButton v-hasPermi="['lms:plan:update']" link type="danger" @click="handleDelete(row.id)">
          删除
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>

  <!-- 表单弹窗：新增/修改排课 -->
  <ScheduleForm ref="formRef" @success="handleSuccess" />
</template>
