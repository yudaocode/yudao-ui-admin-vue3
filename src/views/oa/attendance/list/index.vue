<!-- 考勤记录列表页 -->
<script setup lang="ts">
import type { OaAttendanceRespVO } from '@/api/oa/attendance'
import type { FormInstance } from 'element-plus'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteAttendance, getAttendancePage } from '@/api/oa/attendance'
import { UserDialogSelect } from '@/views/system/user/components'

import OaAttendanceForm from './oa-attendance-form.vue'

defineOptions({ name: 'OaAttendanceList' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<OaAttendanceRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined as number | undefined,
  type: undefined as number | undefined,
  status: undefined as number | undefined,
  attendanceTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()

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

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof OaAttendanceForm>>()
/** 编辑考勤记录 */
function handleForm(id: number) {
  formRef.value?.open(id)
}

/** 删除操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAttendance(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【流程】考勤、请假、加班、转正与离职"
    url="https://doc.iocoder.cn/oa/attendance-application/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="员工" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="考勤类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择考勤类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_ATTENDANCE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="考勤状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择考勤状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_ATTENDANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="考勤时间" prop="attendanceTime">
        <ElDatePicker
          v-model="queryParams.attendanceTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="员工" prop="userName" align="center" min-width="120" />
      <ElTableColumn label="部门" prop="deptName" align="center" min-width="120" />
      <ElTableColumn label="考勤类型" align="center" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_ATTENDANCE_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="考勤状态" align="center" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.OA_ATTENDANCE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="考勤时间"
        prop="attendanceTime"
        :formatter="dateTimeColumnFormatter"
        align="center"
        width="180"
      />
      <ElTableColumn label="考勤 IP" prop="attendanceIp" align="center" min-width="130" />
      <ElTableColumn
        label="备注"
        prop="remark"
        align="center"
        min-width="180"
        show-overflow-tooltip
      />
      <ElTableColumn label="操作" align="center" width="140">
        <template #default="scope">
          <ElButton
            type="primary"
            link
            v-hasPermi="['oa:attendance:update']"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            type="danger"
            link
            v-hasPermi="['oa:attendance:delete']"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 修改考勤记录弹窗 -->
  <OaAttendanceForm ref="formRef" @success="handleRefresh" />
</template>
