<!-- 领用申请列表页 -->
<script setup lang="ts">
import type { OaSupplyApplyRespVO } from '@/api/oa/supply/apply'
import type { FormInstance } from 'element-plus'
import {
  cancelSupplyApply,
  deleteSupplyApply,
  getSupplyApplyPage,
  submitSupplyApply
} from '@/api/oa/supply/apply'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DeptSelect } from '@/views/system/dept/components'

import OaSupplyApplyForm from './modules/oa-supply-apply-form.vue'
import OaSupplyApplyDetail from './modules/oa-supply-apply-detail.vue'

defineOptions({ name: 'OaSupplyApply' })

const message = useMessage()
const router = useRouter()
const loading = ref(true)
const list = ref<OaSupplyApplyRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: undefined,
  deptId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaSupplyApplyForm>>()
const detailRef = ref<InstanceType<typeof OaSupplyApplyDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSupplyApplyPage(queryParams)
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

/** 新增或编辑领用申请 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 查看领用申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除领用申请 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    await deleteSupplyApply(id)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    await message.confirm('确定提交该领用申请吗？')
    await submitSupplyApply(id)
    message.success('提交成功')
    await handleRefresh()
  } catch {}
}

/** 取消按钮操作 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确定取消该领用申请吗？')
    await cancelSupplyApply(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 查看审批进度 */
function handleProcessDetail(id: string) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】办公用品、用印管理"
    url="https://doc.iocoder.cn/oa/administration/supply-seal/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="80px"
      class="-mb-15px"
    >
      <el-form-item label="单据编号" prop="no">
        <el-input
          v-model="queryParams.no"
          placeholder="请输入单据编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="单据状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option label="未提交" :value="-1" />
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" placeholder="请选择申请部门" class="!w-240px" />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          range-separator="至"
          value-format="YYYY-MM-DD HH:mm:ss"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button
          v-hasPermi="['oa:supply-apply:create']"
          type="primary"
          plain
          @click="handleForm('create')"
        >
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="单据编号" min-width="210">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleDetail(row.id)">{{ row.no }}</el-button>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" width="120">
        <template #default="{ row }">
          <el-tag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </el-tag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column label="申请事由" prop="reason" min-width="200" show-overflow-tooltip />
      <el-table-column label="申请人" prop="creatorName" min-width="100" />
      <el-table-column label="申请部门" prop="deptName" min-width="120" />
      <el-table-column
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" fixed="right" width="175">
        <template #default="{ row }">
          <template v-if="[-1, 3, 4].includes(row.status)">
            <el-button
              v-hasPermi="['oa:supply-apply:update']"
              link
              type="primary"
              @click="handleForm('update', row.id)"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['oa:supply-apply:create']"
              link
              type="primary"
              @click="handleSubmit(row.id)"
            >
              提交
            </el-button>
            <el-button
              v-hasPermi="['oa:supply-apply:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </el-button>
          </template>
          <el-button
            v-if="row.processInstanceId"
            link
            type="primary"
            @click="handleProcessDetail(row.processInstanceId)"
          >
            进度
          </el-button>
          <el-button
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:supply-apply:update']"
            link
            type="danger"
            @click="handleCancel(row.id)"
          >
            取消
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 表单与详情 -->
  <OaSupplyApplyForm ref="formRef" @success="handleRefresh" />
  <OaSupplyApplyDetail ref="detailRef" />
</template>
