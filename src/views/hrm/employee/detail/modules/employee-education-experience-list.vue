<script lang="ts" setup>
import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'
import { DICT_TYPE } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import {
  deleteEmployeeEducationExperience,
  getEmployeeEducationExperienceList
} from '@/api/hrm/employee/education-experience'
import { formatEmployeeTeachingMethod } from '@/views/hrm/utils'

import EmployeeEducationExperienceForm from './employee-education-experience-form.vue'

defineOptions({ name: 'HrmEmployeeEducationExperienceList' })

const props = defineProps<{
  employeeId: number
}>()

const message = useMessage() // 消息弹窗
const loading = ref(true) // 列表的加载中
const list = ref<HrmEmployeeEducationExperienceRespVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getEmployeeEducationExperienceList(props.employeeId)
  } finally {
    loading.value = false
  }
}

const formRef = ref<InstanceType<typeof EmployeeEducationExperienceForm>>() // 表单 Ref

/** 新增或编辑教育经历 */
function handleForm(row?: HrmEmployeeEducationExperienceRespVO) {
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
    await deleteEmployeeEducationExperience(id)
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
    <el-table-column label="学历" prop="education" min-width="100">
      <template #default="{ row }">
        <dict-tag
          v-if="row.education != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_EDUCATION"
          :value="row.education"
        />
      </template>
    </el-table-column>
    <el-table-column label="毕业院校" prop="graduateSchool" min-width="150" />
    <el-table-column label="专业" prop="major" min-width="120" />
    <el-table-column
      label="入学日期"
      prop="admissionTime"
      width="120"
      :formatter="dateColumnFormatter"
    />
    <el-table-column
      label="毕业日期"
      prop="graduationTime"
      width="120"
      :formatter="dateColumnFormatter"
    />
    <el-table-column label="教学方式" prop="teachingMethods" width="110">
      <template #default="{ row }">
        {{ formatEmployeeTeachingMethod(row.teachingMethods) }}
      </template>
    </el-table-column>
    <el-table-column label="第一学历" prop="firstDegree" width="100">
      <template #default="{ row }">
        <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.firstDegree" />
      </template>
    </el-table-column>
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
  <EmployeeEducationExperienceForm ref="formRef" @success="handleRefresh" />
</template>
