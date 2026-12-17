<script setup lang="ts">
import type { OaScheduleRespVO } from '@/api/oa/schedule'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteSchedule, getSchedulePage } from '@/api/oa/schedule'
import { dateTimeColumnFormatter } from '@/utils/date'
import { useUserStoreWithOut } from '@/store/modules/user'
import { OaScheduleForm, OaScheduleDetail } from './components'

defineOptions({ name: 'OaScheduleList' })

const message = useMessage()
const { t } = useI18n()
const userStore = useUserStoreWithOut()

const loading = ref(true)
const list = ref<OaScheduleRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  includeMine: true,
  includeReceived: true,
  pageNo: 1,
  pageSize: 10,
  title: undefined,
  type: undefined,
  priority: undefined,
  startTime: []
})
const queryFormRef = ref<FormInstance>()

/** 查询日程列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getSchedulePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
function resetQuery() {
  queryFormRef.value?.resetFields()
  queryParams.includeMine = true
  queryParams.includeReceived = true
  handleQuery()
}

const formRef = ref<InstanceType<typeof OaScheduleForm>>()
/** 添加/修改操作 */
function openForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteSchedule(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

const detailRef = ref<InstanceType<typeof OaScheduleDetail>>()
/** 查看日程详情 */
function openDetail(id: number) {
  detailRef.value?.open(id)
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <doc-alert
    title="【协作】日程、任务、计划与汇报"
    url="https://doc.iocoder.cn/oa/collaboration/work/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="日程范围">
        <el-checkbox v-model="queryParams.includeMine" label="我的日程" @change="handleQuery" />
        <el-checkbox v-model="queryParams.includeReceived" label="共享给我" @change="handleQuery" />
      </el-form-item>
      <el-form-item label="标题" prop="title">
        <el-input
          v-model="queryParams.title"
          clearable
          placeholder="请输入日程标题"
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="日程类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择日程类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.OA_SCHEDULE_TYPE)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="优先级" prop="priority">
        <el-select
          v-model="queryParams.priority"
          placeholder="请选择优先级"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.OA_PRIORITY)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="开始时间" prop="startTime">
        <el-date-picker
          v-model="queryParams.startTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始时间"
          end-placeholder="结束时间"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          v-hasPermi="['oa:schedule:create']"
          @click="openForm('create')"
        >
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 日程列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="标题" prop="title" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <el-link type="primary" :underline="false" @click="openDetail(row.id)">
            {{ row.title }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_SCHEDULE_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </el-table-column>
      <el-table-column label="优先级" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PRIORITY" :value="scope.row.priority" />
        </template>
      </el-table-column>
      <el-table-column
        label="开始时间"
        prop="startTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column
        label="结束时间"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="参与人" min-width="150" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.participantUserNames?.join('、') }}</template>
      </el-table-column>
      <el-table-column label="发布人" prop="creatorName" min-width="100" />
      <el-table-column label="部门" prop="creatorDeptName" min-width="120" show-overflow-tooltip />
      <el-table-column
        label="发布时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="提醒" width="70">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.remind" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <el-button
            v-if="scope.row.creator === String(userStore.getUser.id)"
            type="primary"
            link
            v-hasPermi="['oa:schedule:update']"
            @click="openForm('update', scope.row.id)"
          >
            修改
          </el-button>
          <el-button
            v-if="scope.row.creator === String(userStore.getUser.id)"
            type="danger"
            link
            v-hasPermi="['oa:schedule:delete']"
            @click="handleDelete(scope.row.id)"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 添加或修改日程对话框 -->
  <OaScheduleForm ref="formRef" @success="getList" />
  <!-- 日程详情对话框 -->
  <OaScheduleDetail ref="detailRef" @edit="openForm('update', $event)" />
</template>
