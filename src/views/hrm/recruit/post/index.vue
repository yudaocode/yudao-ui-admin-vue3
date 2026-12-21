<!-- 招聘职位列表页 -->
<script lang="ts" setup>
import type { FormInstance, TabsPaneContext } from 'element-plus'
import type { HrmRecruitPostStatusValue } from '@/utils/constants'
import type { HrmRecruitPostRespVO, HrmRecruitStatusCountRespVO } from '@/api/hrm/recruit/post'

import { ElMessageBox } from 'element-plus'

import { formatDate } from '@/utils/date'
import { DICT_TYPE, HrmEmployeeEntryStatus, HrmRecruitPostStatus } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  getRecruitPostPage,
  getRecruitPostStatusCount,
  updateRecruitPostStatus
} from '@/api/hrm/recruit/post'
import { AreaCascader } from '@/views/system/area/components'
import { DeptSelect } from '@/views/system/dept/components'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'
import {
  formatRecruitPostAge,
  formatRecruitPostSalary,
  formatRecruitPostSchedule
} from '@/views/hrm/utils'

import RecruitPostForm from './recruit-post-form.vue'

defineOptions({ name: 'HrmRecruitPost' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<HrmRecruitPostRespVO[]>([])
const statusCounts = ref<HrmRecruitStatusCountRespVO[]>([])
const activeStatus = ref(String(HrmRecruitPostStatus.RECRUITING))
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  postName: '',
  jobNature: undefined as number | undefined,
  areaId: undefined as number | undefined,
  deptId: undefined as number | undefined,
  ownerEmployeeId: undefined as number | undefined,
  status: HrmRecruitPostStatus.RECRUITING as HrmRecruitPostStatusValue
})
const queryFormRef = ref<FormInstance>()

const statusTabOptions = computed(() => {
  const countMap = Object.fromEntries(statusCounts.value.map((item) => [item.status, item.count]))
  return getIntDictOptions(DICT_TYPE.HRM_RECRUIT_POST_STATUS).map((item) => ({
    label: item.label,
    value: String(item.value),
    count: countMap[Number(item.value)] ?? 0
  }))
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRecruitPostPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查询招聘职位状态统计 */
async function getStatusCounts() {
  statusCounts.value = await getRecruitPostStatusCount(queryParams)
}

/** 刷新列表和状态统计 */
async function refreshList() {
  await Promise.all([handleRefresh(), getStatusCounts()])
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  refreshList()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  activeStatus.value = String(HrmRecruitPostStatus.RECRUITING)
  queryParams.status = HrmRecruitPostStatus.RECRUITING
  handleQuery()
}

/** tab 切换 */
function handleStatusTabClick(tab: TabsPaneContext) {
  if (tab.paneName === undefined) {
    return
  }
  queryParams.status = Number(tab.paneName) as HrmRecruitPostStatusValue
  handleQuery()
}

const formRef = ref<InstanceType<typeof RecruitPostForm>>()

/** 新增或编辑招聘职位 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const { push } = useRouter()

/** 查看招聘职位详情 */
function handleDetail(id: number) {
  push({ name: 'HrmRecruitPostDetail', params: { id } })
}

/** 是否正在招聘 */
function isRecruiting(post: HrmRecruitPostRespVO) {
  return post.status === HrmRecruitPostStatus.RECRUITING
}

/** 修改招聘职位状态 */
async function handleStatus(row: HrmRecruitPostRespVO) {
  if (!row.id) {
    return
  }
  if (isRecruiting(row)) {
    let stopReason: string
    try {
      const { value } = await ElMessageBox.prompt('请输入停止原因', '停止招聘', {
        inputPlaceholder: '例如：岗位暂停',
        confirmButtonText: '确 定',
        cancelButtonText: '取 消',
        inputValidator: (inputValue) => {
          const reason = String(inputValue ?? '').trim()
          if (!reason) {
            return '停止原因不能为空'
          }
          if (reason.length > 255) {
            return '停止原因不能超过 255 个字符'
          }
          return true
        }
      })
      stopReason = value.trim()
    } catch {
      return
    }
    await updateRecruitPostStatus({
      id: row.id,
      status: HrmRecruitPostStatus.STOPPED,
      stopReason
    })
  } else {
    await updateRecruitPostStatus({
      id: row.id,
      status: HrmRecruitPostStatus.RECRUITING
    })
  }
  message.success(t('common.updateSuccess'))
  await refreshList()
}

/** 初始化 */
onMounted(refreshList)
</script>

<template>
  <doc-alert title="【招聘】招聘管理" url="https://doc.iocoder.cn/hrm/recruit/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="72px"
    >
      <ElFormItem label="职位名称" prop="postName">
        <ElInput
          v-model="queryParams.postName"
          class="!w-240px"
          clearable
          placeholder="请输入职位名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="工作性质" prop="jobNature">
        <ElSelect
          v-model="queryParams.jobNature"
          class="!w-240px"
          clearable
          placeholder="请选择工作性质"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_JOB_NATURE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="工作城市" prop="areaId">
        <AreaCascader v-model="queryParams.areaId" class="!w-240px" placeholder="请选择工作城市" />
      </ElFormItem>
      <ElFormItem label="用人部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" placeholder="请选择用人部门" />
      </ElFormItem>
      <ElFormItem label="招聘负责人" prop="ownerEmployeeId">
        <HrmEmployeeSelect
          v-model="queryParams.ownerEmployeeId"
          class="!w-240px"
          :entry-status="HrmEmployeeEntryStatus.ACTIVE"
          placeholder="请选择招聘负责人"
          title="选择招聘负责人"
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
          v-hasPermi="['hrm:recruit:post:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-click="handleStatusTabClick">
      <ElTabPane v-for="item in statusTabOptions" :key="item.value" :name="item.value">
        <template #label>
          {{ item.label }}
          <span class="text-[var(--el-text-color-secondary)]">（{{ item.count }}）</span>
        </template>
      </ElTabPane>
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" fixed="left" label="职位名称" prop="postName" width="180">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.postName }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="用人部门" prop="deptName" width="120" />
      <ElTableColumn align="center" label="工作性质" prop="jobNature" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_RECRUIT_JOB_NATURE" :value="scope.row.jobNature" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="工作城市" prop="areaName" width="200">
        <template #default="scope">{{ scope.row.areaName }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="招聘人数" prop="recruitNum" width="100" />
      <ElTableColumn align="center" label="已入职人数" prop="hasEntryNum" width="110">
        <template #default="scope">{{ scope.row.hasEntryNum ?? 0 }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="招聘进度" prop="recruitSchedule" width="100">
        <template #default="scope">{{ formatRecruitPostSchedule(scope.row) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="工作经验" prop="workTime" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_RECRUIT_WORK_TIME" :value="scope.row.workTime" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="学历要求" prop="educationRequire" width="120">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.HRM_RECRUIT_POST_EDUCATION"
            :value="scope.row.educationRequire"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="薪资范围" prop="minSalary" width="180">
        <template #default="scope">{{ formatRecruitPostSalary(scope.row) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="年龄要求" prop="minAge" width="110">
        <template #default="scope">{{ formatRecruitPostAge(scope.row) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="紧急程度" prop="emergencyLevel" width="100">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.HRM_RECRUIT_EMERGENCY_LEVEL"
            :value="scope.row.emergencyLevel"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="最迟到岗时间" prop="latestEntryTime" width="120">
        <template #default="scope">
          {{ formatDate(scope.row.latestEntryTime, 'YYYY-MM-DD') }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="招聘负责人" prop="ownerEmployeeName" width="120" />
      <ElTableColumn align="center" label="职位类型" prop="postTypeName" width="120" />
      <ElTableColumn align="center" label="面试官" prop="interviewEmployeeNames" width="160">
        <template #default="scope">{{ scope.row.interviewEmployeeNames?.join('、') }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_RECRUIT_POST_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="160">
        <template #default="scope">
          <ElButton
            v-hasPermi="['hrm:recruit:post:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['hrm:recruit:post:update']"
            link
            :type="isRecruiting(scope.row) ? 'warning' : 'success'"
            @click="handleStatus(scope.row)"
          >
            {{ isRecruiting(scope.row) ? '停止招聘' : '重新招聘' }}
          </ElButton>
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

  <!-- 表单弹窗：添加/修改 -->
  <RecruitPostForm ref="formRef" @success="refreshList" />
</template>
