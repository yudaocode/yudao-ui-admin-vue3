<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { DICT_TYPE, HrmEmployeeStatusTab } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getEmployeePage } from '@/api/hrm/employee'

defineOptions({ name: 'HrmDeptEmployeeList' })

const props = defineProps<{
  deptId: number
}>()

const router = useRouter() // 路由
const loading = ref(true) // 员工列表加载中
const total = ref(0) // 员工总数
const list = ref<HrmEmployeeRespVO[]>([]) // 员工列表
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  search: undefined as string | undefined,
  deptId: props.deptId,
  statusCategory: HrmEmployeeStatusTab.ACTIVE
})
const queryFormRef = ref<FormInstance>() // 搜索表单 Ref

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getEmployeePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索员工 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置员工搜索 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 打开员工档案详情 */
function openEmployeeDetail(id?: number) {
  if (id === undefined) {
    return
  }
  router.push({ name: 'HrmEmployeeDetail', params: { id } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="员工搜索" prop="search">
        <ElInput
          v-model="queryParams.search"
          clearable
          placeholder="请输入员工姓名、工号或手机号"
          class="!w-280px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn label="员工姓名" align="center" prop="name" min-width="120">
        <template #default="{ row }">
          <ElLink type="primary" underline="never" @click="openEmployeeDetail(row.id)">
            {{ row.name }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="工号" align="center" prop="jobNumber" min-width="120">
        <template #default="{ row }">{{ row.jobNumber }}</template>
      </ElTableColumn>
      <ElTableColumn label="部门" align="center" prop="deptName" min-width="140">
        <template #default="{ row }">{{ row.deptName }}</template>
      </ElTableColumn>
      <ElTableColumn label="岗位" align="center" prop="postName" min-width="140">
        <template #default="{ row }">{{ row.postName }}</template>
      </ElTableColumn>
      <ElTableColumn label="聘用形式" align="center" prop="type" width="110">
        <template #default="{ row }">
          <dict-tag v-if="row.type != null" :type="DICT_TYPE.HRM_EMPLOYEE_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="入职时间"
        align="center"
        prop="entryTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
