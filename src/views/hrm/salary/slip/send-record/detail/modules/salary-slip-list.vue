<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'
import type { HrmSalarySlipRespVO } from '@/api/hrm/salary/slip'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getSalarySlipPage, updateSalarySlipRemark } from '@/api/hrm/salary/slip'
import { DeptSelect } from '@/views/system/dept/components'
import { useBatchOperation, formatHrmMoney } from '@/views/hrm/utils'

import SalarySlipDetail from './salary-slip-detail.vue'

defineOptions({ name: 'HrmSalarySlipList' })

const props = defineProps<{
  sendRecordId: number
}>()

const message = useMessage()
const { executeBatch } = useBatchOperation()
const loading = ref(false)
const total = ref(0)
const list = ref<HrmSalarySlipRespVO[]>([])
const selectedRows = ref<HrmSalarySlipRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  sendRecordId: props.sendRecordId,
  search: undefined as string | undefined,
  deptId: undefined as number | undefined,
  readStatus: undefined as number | undefined,
  remark: undefined as string | undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>() // 工资条表格
const detailRef = ref<InstanceType<typeof SalarySlipDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSalarySlipPage(queryParams)
    list.value = data.list
    total.value = data.total
    selectedRows.value = []
    tableRef.value?.clearSelection()
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看工资条明细 */
function handleDetail(id?: number) {
  detailRef.value?.open(id)
}

/** 选择工资条 */
function handleSelectionChange(rows: HrmSalarySlipRespVO[]) {
  selectedRows.value = rows
}

/** 批量修改备注 */
async function handleBatchRemark(clear: boolean) {
  let remark = ''
  try {
    if (clear) {
      await message.confirm('确认清除所选工资条的备注？')
    } else {
      const result = await message.prompt('请输入备注', '编辑备注')
      remark = result.value
      if (remark.length > 500) {
        message.warning('备注不能超过 500 个字符')
        return
      }
    }
    const success = await executeBatch(
      selectedRows.value
        .filter((item): item is HrmSalarySlipRespVO & { id: number } => !!item.id)
        .map((item) => updateSalarySlipRemark({ id: item.id, remark }))
    )
    if (success) {
      await handleRefresh()
    }
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="84px"
    >
      <ElFormItem label="员工" prop="search">
        <ElInput
          v-model="queryParams.search"
          class="!w-220px"
          clearable
          placeholder="请输入员工姓名或工号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-220px" />
      </ElFormItem>
      <ElFormItem label="查看状态" prop="readStatus">
        <ElSelect
          v-model="queryParams.readStatus"
          class="!w-160px"
          clearable
          placeholder="请选择查看状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_SALARY_SLIP_READ_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="queryParams.remark"
          class="!w-200px"
          clearable
          placeholder="请输入备注"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 工资条列表 -->
  <ContentWrap>
    <div v-if="selectedRows.length" class="mb-12px flex flex-wrap items-center gap-8px">
      <span class="text-14px text-gray-500">已选择 {{ selectedRows.length }} 项</span>
      <ElButton
        v-hasPermi="['hrm:salary:slip:update']"
        type="primary"
        plain
        @click="handleBatchRemark(false)"
      >
        <Icon icon="ep:edit" class="mr-5px" />编辑备注
      </ElButton>
      <ElButton v-hasPermi="['hrm:salary:slip:update']" plain @click="handleBatchRemark(true)">
        <Icon icon="ep:delete" class="mr-5px" />清除备注
      </ElButton>
    </div>
    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="list"
      row-key="id"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn type="selection" width="45" />
      <ElTableColumn label="员工姓名" prop="employeeName" min-width="130" show-overflow-tooltip />
      <ElTableColumn label="工号" prop="jobNumber" min-width="120" show-overflow-tooltip />
      <ElTableColumn label="部门" prop="deptName" min-width="140" show-overflow-tooltip />
      <ElTableColumn label="岗位" prop="postName" min-width="140" show-overflow-tooltip />
      <ElTableColumn label="手机号" prop="mobile" width="130" />
      <ElTableColumn label="查看状态" align="center" prop="readStatus" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_SALARY_SLIP_READ_STATUS" :value="scope.row.readStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="实发工资" align="right" prop="realPaySalary" width="130">
        <template #default="scope">{{ formatHrmMoney(scope.row.realPaySalary) }}</template>
      </ElTableColumn>
      <ElTableColumn label="备注" prop="remark" min-width="180" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="handleDetail(scope.row.id)">查看明细</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 工资条明细 -->
  <SalarySlipDetail ref="detailRef" />
</template>
