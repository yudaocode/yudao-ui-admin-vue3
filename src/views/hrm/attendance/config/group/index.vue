<!-- 考勤组列表 -->
<script lang="ts" setup>
import type { HrmAttendanceGroupRespVO } from '@/api/hrm/attendance/group'
import type { FormInstance } from 'element-plus'
import { deleteAttendanceGroup, getAttendanceGroupPage } from '@/api/hrm/attendance/group'
import { formatHrmAttendanceWeeks } from '@/views/hrm/utils'

import AttendanceGroupForm from './modules/attendance-group-form.vue'

defineOptions({ name: 'HrmAttendanceGroup' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<HrmAttendanceGroupRespVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: ''
})
const queryFormRef = ref<FormInstance>() // 搜索的表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAttendanceGroupPage(queryParams)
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

const formRef = ref<InstanceType<typeof AttendanceGroupForm>>() // 表单 Ref

/** 新增或编辑考勤组 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 刷新页面数据 */
async function refresh() {
  await handleRefresh()
}

/** 删除考勤组 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
    // 发起删除
    await deleteAttendanceGroup(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(refresh)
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
      label-width="68px"
    >
      <el-form-item label="考勤组" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入考勤组名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['hrm:attendance:group:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <el-table-column label="考勤组" prop="name" fixed="left" min-width="160" />
      <el-table-column label="考勤班次" min-width="420">
        <template #default="scope">
          <el-space wrap>
            <el-tag v-for="(shift, index) in scope.row.shifts || []" :key="index" effect="plain">
              {{ formatHrmAttendanceWeeks(shift.weeks) }} {{ shift.startTime }}-{{ shift.endTime }}
            </el-tag>
          </el-space>
        </template>
      </el-table-column>
      <el-table-column label="考勤规则" min-width="120">
        <template #default>早晚打卡</template>
      </el-table-column>
      <el-table-column label="适用范围" min-width="220">
        <template #default="scope">
          <div v-if="scope.row.deptNames?.length">部门：{{ scope.row.deptNames.join('、') }}</div>
          <div v-if="scope.row.employeeNames?.length">
            员工：{{ scope.row.employeeNames.join('、') }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="120" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['hrm:attendance:group:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            :disabled="scope.row.defaultStatus"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['hrm:attendance:group:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <AttendanceGroupForm ref="formRef" @success="refresh" />
</template>
