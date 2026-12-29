<!-- 场次考勤弹窗 -->
<script lang="ts" setup>
// TODO DONE @AI：我们项目里，一般使用弹窗；不过这个可以保留下，后续我们总结下，哪些适合抽屉，哪些适合弹窗；按 2026-12-28 新规统一使用弹窗，已改为 Dialog
import type {
  LmsTeachingAttendancePageReqVO,
  LmsTeachingAttendanceRespVO,
  LmsTeachingScheduleRespVO
} from '@/api/lms/teaching/schedule'

import { getAttendancePage } from '@/api/lms/teaching/schedule'
import { LMS_ATTENDANCE_UNSIGNED_OPTION, LMS_DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

import AttendanceForm from './attendance-form.vue'

defineOptions({ name: 'LmsTeachingAttendanceDialog' })

const dialogVisible = ref(false)
const loading = ref(false)
const total = ref(0)
const list = ref<LmsTeachingAttendanceRespVO[]>([])
const selectedRows = ref<LmsTeachingAttendanceRespVO[]>([])
const schedule = ref<LmsTeachingScheduleRespVO>()
const queryParams = reactive<LmsTeachingAttendancePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  scheduleId: 0,
  status: undefined
})
const statusOptions = computed(() => [
  LMS_ATTENDANCE_UNSIGNED_OPTION,
  ...getIntDictOptions(LMS_DICT_TYPE.ATTENDANCE_STATUS)
])
const formRef = ref<InstanceType<typeof AttendanceForm>>()

/** 打开考勤 */
async function open(row: LmsTeachingScheduleRespVO) {
  schedule.value = row
  queryParams.scheduleId = row.id
  queryParams.status = undefined
  list.value = []
  selectedRows.value = []
  total.value = 0
  dialogVisible.value = true
  await handleQuery()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAttendancePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 选中学员 */
function handleSelectionChange(rows: LmsTeachingAttendanceRespVO[]) {
  selectedRows.value = rows
}

/** 修改考勤，支持单人与批量 */
function handleForm(rows: LmsTeachingAttendanceRespVO[]) {
  formRef.value?.open(queryParams.scheduleId, rows)
}

/** 供父组件打开场次考勤弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="`考勤 - ${schedule?.title ?? ''}`"
    max-height="65vh"
    scroll
    width="1080"
  >
    <div data-testid="lms-attendance-dialog">
      <!-- 搜索 -->
      <ElForm :inline="true" :model="queryParams" label-width="68px">
        <ElFormItem label="考勤状态" prop="status">
          <ElSelect
            v-model="queryParams.status"
            class="!w-240px"
            clearable
            placeholder="请选择考勤状态"
            @change="handleQuery"
          >
            <ElOption
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem>
          <ElButton
            v-hasPermi="['lms:teaching-schedule:attendance']"
            :disabled="!selectedRows.length"
            plain
            type="primary"
            @click="handleForm(selectedRows)"
          >
            <Icon class="mr-5px" icon="ep:edit" />
            批量修改考勤
          </ElButton>
        </ElFormItem>
      </ElForm>
      <!-- 列表 -->
      <ElTable v-loading="loading" :data="list" @selection-change="handleSelectionChange">
        <ElTableColumn
          v-if="checkPermi(['lms:teaching-schedule:attendance'])"
          align="center"
          type="selection"
          width="50"
        />
        <ElTableColumn label="学员" min-width="100" prop="nickname" />
        <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
        <ElTableColumn align="center" label="考勤状态" width="100">
          <template #default="{ row }">
            <DictTag
              v-if="row.status"
              :type="LMS_DICT_TYPE.ATTENDANCE_STATUS"
              :value="row.status"
            />
            <span v-else>{{ LMS_ATTENDANCE_UNSIGNED_OPTION.label }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="签到时间"
          prop="signInTime"
          width="170"
        />
        <ElTableColumn align="center" label="签到方式" width="110">
          <template #default="{ row }">
            <DictTag :type="LMS_DICT_TYPE.SIGN_TYPE" :value="row.signType" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="参与时长" width="100">
          <template #default="{ row }">
            {{ row.duration ? `${Math.floor(row.duration / 60)} 分钟` : '' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="修正说明" min-width="120" prop="remark" show-overflow-tooltip />
        <ElTableColumn align="center" fixed="right" label="操作" width="80">
          <template #default="{ row }">
            <ElButton
              v-hasPermi="['lms:teaching-schedule:attendance']"
              link
              type="primary"
              @click="handleForm([row])"
            >
              修改
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
  </Dialog>

  <!-- 表单弹窗：修改考勤 -->
  <AttendanceForm ref="formRef" @success="handleRefresh" />
</template>
