<!-- 考勤节假日列表 -->
<script lang="ts" setup>
import type { HrmAttendanceHolidayRespVO } from '@/api/hrm/attendance/holiday'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, getDateRangeFromArray } from '@/utils/date'
import { deleteAttendanceHoliday, getAttendanceHolidayPage } from '@/api/hrm/attendance/holiday'
import { formatHrmDate } from '@/views/hrm/utils'

import AttendanceHolidayForm from './modules/attendance-holiday-form.vue'

defineOptions({ name: 'HrmAttendanceHoliday' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总数
const list = ref<HrmAttendanceHolidayRespVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  date: undefined as string[] | undefined,
  type: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const params = {
      ...queryParams,
      date: getDateRangeFromArray(queryParams.date)
    }
    const data = await getAttendanceHolidayPage(params)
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

const formRef = ref<InstanceType<typeof AttendanceHolidayForm>>() // 表单 Ref

/** 新增或编辑考勤节假日 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除考勤节假日 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
    // 发起删除
    await deleteAttendanceHoliday(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【考勤】考勤管理" url="https://doc.iocoder.cn/hrm/attendance/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="72px"
    >
      <el-form-item label="日期" prop="date">
        <el-date-picker
          v-model="queryParams.date"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-360px"
        />
      </el-form-item>
      <el-form-item label="日期类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择日期类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['hrm:attendance:holiday:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" width="100" />
      <el-table-column label="日期" align="center" prop="date" min-width="180">
        <template #default="scope">{{ formatHrmDate(scope.row.date) }}</template>
      </el-table-column>
      <el-table-column label="日期类型" align="center" prop="type" width="140">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_ATTENDANCE_HOLIDAY_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['hrm:attendance:holiday:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['hrm:attendance:holiday:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <AttendanceHolidayForm ref="formRef" @success="handleRefresh" />
</template>
