<!-- 授课安排列表页 -->
<script lang="ts" setup>
// TODO DONE @AI：这个对应的 url 是多少噢？按道理说应该是 xxx/index.vue？是不是要分拆下？包括对应的 modules 啥的；已改为 teaching/schedule/index.vue，考勤与签到码弹窗迁到同级 modules
import type { FormInstance } from 'element-plus'

import type {
  LmsTeachingSchedulePageReqVO,
  LmsTeachingScheduleRespVO
} from '@/api/lms/teaching/schedule'

import { ElMessageBox } from 'element-plus'

import { getTeachingSchedulePage, updateReplay } from '@/api/lms/teaching/schedule'
import {
  DICT_TYPE,
  LmsPlanScheduleStatusEnum,
  LmsPlanScheduleTypeEnum,
  LmsPlanStatusEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'

import AttendanceDialog from './modules/attendance-dialog.vue'
import SignDialog from './modules/sign-dialog.vue'

defineOptions({ name: 'LmsTeachingSchedule' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsTeachingScheduleRespVO[]>([])
const queryParams = reactive<LmsTeachingSchedulePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  queryAll: false,
  title: undefined,
  type: undefined,
  status: undefined,
  startTime: undefined
})
const queryFormRef = ref<FormInstance>()
const signDialogRef = ref<InstanceType<typeof SignDialog>>()
const attendanceDialogRef = ref<InstanceType<typeof AttendanceDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTeachingSchedulePage(queryParams)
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

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 切换查看全部与只看本人 */
async function handleToggleQueryAll() {
  queryParams.queryAll = !queryParams.queryAll
  await handleQuery()
}

/** 查看签到码 */
function handleSign(row: LmsTeachingScheduleRespVO) {
  signDialogRef.value?.open(row)
}

/** 查看考勤 */
function handleAttendance(row: LmsTeachingScheduleRespVO) {
  attendanceDialogRef.value?.open(row)
}

/** 维护直播回放地址，清空后学员不再显示回放 */
async function handleReplay(row: LmsTeachingScheduleRespVO) {
  let replayUrl: string
  try {
    const { value } = await ElMessageBox.prompt(
      '请输入回放地址，清空后学员不再显示回放',
      '维护直播回放',
      {
        inputValue: row.replayUrl ?? '',
        inputPlaceholder: '请输入 http:// 或 https:// 开头的地址',
        inputValidator: (url: string) => {
          if (url && !/^https?:\/\//i.test(url)) {
            return '回放地址需以 http:// 或 https:// 开头'
          }
          return !url || url.length <= 1024 || '回放地址不能超过 1024 个字符'
        }
      }
    )
    replayUrl = value ?? ''
  } catch {
    return
  }
  await updateReplay({ scheduleId: row.id, replayUrl })
  message.success('操作成功')
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="日程标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          class="!w-240px"
          clearable
          placeholder="请输入日程标题"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="排课类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择排课类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="排课状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择排课状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_SCHEDULE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开始时间" prop="startTime">
        <ElDatePicker
          v-model="queryParams.startTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['lms:teaching-schedule:query-all']"
          :type="queryParams.queryAll ? 'primary' : 'default'"
          data-testid="lms-tsched-query-all"
          @click="handleToggleQueryAll"
        >
          <Icon class="mr-5px" icon="ep:view" />
          {{ queryParams.queryAll ? '只看本人' : '查看全部' }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-tsched-table">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="日程标题" min-width="160" prop="title" show-overflow-tooltip />
      <ElTableColumn label="培训计划" min-width="160" prop="planName" show-overflow-tooltip />
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="讲师" prop="lecturerName" width="100" />
      <ElTableColumn align="center" label="授课时间" width="170">
        <template #default="{ row }">
          <div>{{ formatDateTime(row.startTime) }}</div>
          <div>{{ formatDateTime(row.endTime) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="地点 / 参会链接" min-width="150" show-overflow-tooltip>
        <template #default="{ row }">
          <ElLink
            v-if="row.joinUrl"
            :href="row.joinUrl"
            rel="noopener noreferrer"
            target="_blank"
            type="primary"
            underline="never"
          >
            进入直播
          </ElLink>
          <span v-else>{{ row.location }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="必到" width="70">
        <template #default="{ row }">{{ row.required ? '是' : '否' }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_PLAN_SCHEDULE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="180">
        <template #default="{ row }">
          <template
            v-if="
              row.status === LmsPlanScheduleStatusEnum.NORMAL &&
              row.planStatus !== LmsPlanStatusEnum.DRAFT
            "
          >
            <ElButton
              v-if="row.planStatus === LmsPlanStatusEnum.PUBLISHED"
              v-hasPermi="['lms:teaching-schedule:attendance']"
              link
              type="primary"
              @click="handleSign(row)"
            >
              签到码
            </ElButton>
            <ElButton
              v-hasPermi="['lms:teaching-schedule:query']"
              link
              type="primary"
              @click="handleAttendance(row)"
            >
              考勤
            </ElButton>
            <ElButton
              v-if="row.type === LmsPlanScheduleTypeEnum.LIVE"
              v-hasPermi="['lms:teaching-schedule:playback']"
              link
              type="primary"
              @click="handleReplay(row)"
            >
              回放
            </ElButton>
          </template>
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
  </ContentWrap>

  <!-- 签到码弹窗 -->
  <SignDialog ref="signDialogRef" />
  <!-- 考勤弹窗 -->
  <AttendanceDialog ref="attendanceDialogRef" />
</template>
