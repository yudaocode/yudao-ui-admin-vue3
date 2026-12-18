<script lang="ts" setup>
import type { HrmEmployeeWorkExperienceRespVO } from '@/api/hrm/employee/work-experience'
import { dateColumnFormatter } from '@/utils/date'
import {
  deleteEmployeeWorkExperience,
  getEmployeeWorkExperienceList
} from '@/api/hrm/employee/work-experience'

import EmployeeWorkExperienceForm from './employee-work-experience-form.vue'

defineOptions({ name: 'HrmEmployeeWorkExperienceList' })

const props = defineProps<{
  employeeId: number
}>()

const message = useMessage() // 消息弹窗
const loading = ref(true) // 列表的加载中
const list = ref<HrmEmployeeWorkExperienceRespVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getEmployeeWorkExperienceList(props.employeeId)
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof EmployeeWorkExperienceForm>>() // 表单 Ref

/** 新增或编辑工作经历 */
function handleForm(row?: HrmEmployeeWorkExperienceRespVO) {
  formRef.value?.open(props.employeeId, row)
}

/** 删除按钮操作 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
    // 发起删除
    await deleteEmployeeWorkExperience(id)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 操作栏 -->
  <el-row class="mb-12px" justify="end">
    <el-button v-hasPermi="['hrm:employee:update']" type="primary" plain @click="handleForm()">
      <Icon icon="ep:plus" class="mr-5px" />新增
    </el-button>
  </el-row>
  <!-- 列表 -->
  <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
    <el-table-column label="工作单位" prop="workUnit" min-width="160" />
    <el-table-column label="职务" prop="postName" min-width="120" />
    <el-table-column
      label="开始日期"
      prop="startTime"
      width="120"
      :formatter="dateColumnFormatter"
    />
    <el-table-column label="结束日期" prop="endTime" width="120" :formatter="dateColumnFormatter" />
    <el-table-column label="离职原因" prop="reason" min-width="150" />
    <el-table-column label="证明人" prop="witnessName" min-width="100" />
    <el-table-column label="证明人电话" prop="witnessPhone" min-width="130" />
    <el-table-column label="工作备注" prop="remark" min-width="160" />
    <el-table-column label="操作" fixed="right" width="120">
      <template #default="{ row }">
        <el-button
          v-hasPermi="['hrm:employee:update']"
          link
          type="primary"
          @click="handleForm(row)"
        >
          编辑
        </el-button>
        <el-button
          v-hasPermi="['hrm:employee:delete']"
          link
          type="danger"
          @click="handleDelete(row.id)"
        >
          删除
        </el-button>
      </template>
    </el-table-column>
  </el-table>

  <!-- 表单弹窗：添加/修改 -->
  <EmployeeWorkExperienceForm ref="formRef" @success="handleRefresh" />
</template>
