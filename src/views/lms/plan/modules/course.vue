<!-- 培训计划的课程编排 -->
<script lang="ts" setup>
import type { LmsCourseRespVO } from '@/api/lms/course'
import type { LmsPlanRespVO } from '@/api/lms/plan'
import type { LmsPlanCourseRespVO } from '@/api/lms/plan/course'

import { getPlanCourseList, updatePlanCourseList } from '@/api/lms/plan/course'
import { DICT_TYPE, LmsCourseStatusEnum, LmsPlanStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'

defineOptions({ name: 'LmsPlanCourse' })

const props = defineProps<{ plan: LmsPlanRespVO }>()
const emit = defineEmits<{ change: [] }>()

type PlanCourseRow = Omit<LmsPlanCourseRespVO, 'id' | 'planId' | 'sort'>

const message = useMessage()

const loading = ref(false)
const list = ref<PlanCourseRow[]>([])
const selectedCourseId = ref<number>()
const editable = computed(
  () =>
    (props.plan.status === LmsPlanStatusEnum.DRAFT ||
      props.plan.status === LmsPlanStatusEnum.PUBLISHED) &&
    checkPermi(['lms:plan:update'])
)

/** 加载计划课程 */
async function getList() {
  loading.value = true
  try {
    list.value = await getPlanCourseList(props.plan.id)
  } finally {
    loading.value = false
  }
}

/** 加入课程 */
function handleAdd(course?: LmsCourseRespVO) {
  if (!course) {
    return
  }
  if (list.value.some((item) => item.courseId === course.id)) {
    message.warning('该课程已在计划中')
  } else {
    list.value.push({
      courseId: course.id,
      courseName: course.name,
      courseStatus: course.status,
      lessonCount: course.lessonCount,
      credit: course.credit,
      required: true
    })
  }
  nextTick(() => (selectedCourseId.value = undefined))
}

/** 移动课程顺序 */
function handleMove(index: number, offset: number) {
  const [row] = list.value.splice(index, 1)
  list.value.splice(index + offset, 0, row)
}

/** 移除课程 */
function handleRemove(index: number) {
  list.value.splice(index, 1)
}

/** 保存课程 */
async function handleSave() {
  if (props.plan.status === LmsPlanStatusEnum.PUBLISHED) {
    try {
      await message.confirm(
        '计划已发布，保存后将为在训学员补建选课，并重新计算结业进度，是否继续？'
      )
    } catch {
      return
    }
  }
  loading.value = true
  try {
    await updatePlanCourseList({
      planId: props.plan.id,
      courses: list.value.map((item) => ({
        courseId: item.courseId,
        required: item.required,
        deadlineTime: item.deadlineTime
      }))
    })
    message.success('保存成功')
    emit('change')
    await getList()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <div v-if="editable" class="mb-12px flex items-center gap-8px">
    <CourseSelect
      v-model="selectedCourseId"
      :status="LmsCourseStatusEnum.PUBLISHED"
      class="!w-320px"
      placeholder="搜索并加入已发布的课程"
      @change="handleAdd"
    />
    <ElButton :loading="loading" type="primary" @click="handleSave">保存课程</ElButton>
  </div>
  <ElTable v-loading="loading" :data="list" row-key="courseId">
    <ElTableColumn align="center" label="顺序" type="index" width="60" />
    <ElTableColumn label="课程名称" min-width="200" prop="courseName" show-overflow-tooltip />
    <ElTableColumn align="center" label="课程状态" width="90">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.LMS_COURSE_STATUS" :value="row.courseStatus" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="课时" prop="lessonCount" width="70" />
    <ElTableColumn align="center" label="学分" prop="credit" width="70" />
    <ElTableColumn align="center" label="必修" width="90">
      <template #default="{ row }">
        <ElSwitch v-model="row.required" :disabled="!editable" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="截止时间" width="230">
      <template #default="{ row }">
        <ElDatePicker
          v-if="editable"
          v-model="row.deadlineTime"
          class="!w-200px"
          placeholder="为空时使用计划结束时间"
          type="datetime"
          value-format="x"
        />
        <span v-else>{{ formatDateTime(row.deadlineTime) }}</span>
      </template>
    </ElTableColumn>
    <ElTableColumn v-if="editable" align="center" label="操作" width="160">
      <template #default="{ $index }">
        <ElButton :disabled="$index === 0" link type="primary" @click="handleMove($index, -1)">
          上移
        </ElButton>
        <ElButton
          :disabled="$index === list.length - 1"
          link
          type="primary"
          @click="handleMove($index, 1)"
        >
          下移
        </ElButton>
        <ElButton link type="danger" @click="handleRemove($index)">移除</ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
