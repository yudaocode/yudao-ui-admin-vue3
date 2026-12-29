<!-- 场次考勤抽屉 -->
<script lang="ts" setup>
// TODO @AI：我们项目里，一般使用弹窗；不过这个可以保留下，后续我们总结下，哪些适合抽屉，哪些适合弹窗；
import type {
  LmsTeachingAttendancePageReqVO,
  LmsTeachingAttendanceRespVO,
  LmsTeachingScheduleRespVO
} from '@/api/lms/teaching/schedule'

import { getAttendancePage } from '@/api/lms/teaching/schedule'
import { LMS_DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

import AttendanceForm from './attendance-form.vue'

defineOptions({ name: 'LmsTeachingAttendanceDrawer' })

const drawerVisible = ref(false)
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
const formRef = ref<InstanceType<typeof AttendanceForm>>()

/** 打开考勤 */
async function open(row: LmsTeachingScheduleRespVO) {
  schedule.value = row
  queryParams.scheduleId = row.id
  queryParams.status = undefined
  list.value = []
  total.value = 0
  drawerVisible.value = true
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

/** 供父组件打开抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" :title="`考勤 - ${schedule?.title ?? ''}`" size="65%">
    <div data-testid="lms-attendance-drawer">
      <div class="mb-12px flex items-center gap-12px">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择考勤状态"
          @change="handleQuery"
        >
          <ElOption :value="0" label="未签到" />
          <ElOption
            v-for="dict in getIntDictOptions(LMS_DICT_TYPE.ATTENDANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
      </div>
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
            <span v-else>未签到</span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="签到时间" width="170">
          <template #default="{ row }">{{ formatDateTime(row.signInTime, '-') }}</template>
        </ElTableColumn>
        <ElTableColumn align="center" label="签到方式" width="110">
          <template #default="{ row }">
            <DictTag v-if="row.signType" :type="LMS_DICT_TYPE.SIGN_TYPE" :value="row.signType" />
            <span v-else>-</span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="参与时长" width="100">
          <template #default="{ row }">
            {{ row.duration ? `${Math.floor(row.duration / 60)} 分钟` : '-' }}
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
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </div>
    <!-- 表单弹窗 -->
    <AttendanceForm ref="formRef" @success="handleRefresh" />
  </ElDrawer>
</template>
