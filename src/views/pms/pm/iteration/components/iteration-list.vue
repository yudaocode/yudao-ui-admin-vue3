<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PmsIterationPageReqVO, PmsIterationRespVO } from '@/api/pms/pm/iteration'

import { completeIteration, deleteIteration, getIterationPage } from '@/api/pms/pm/iteration'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, PmsIterationStatus } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { getIterationStatusTagType } from '@/views/pms/pm/utils'

import IterationForm from './iteration-form.vue'
import IterationStartForm from './iteration-start-form.vue'

defineOptions({ name: 'PmsIterationList' })

const props = defineProps<{
  active?: boolean
  projectId: number
  editable: boolean
}>()

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const iterationList = ref<PmsIterationRespVO[]>([])
const showFilterPopover = ref(false)
const queryParams = reactive<PmsIterationPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  projectId: props.projectId,
  name: '',
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof IterationForm>>()
const startFormRef = ref<InstanceType<typeof IterationStartForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getIterationPage(queryParams)
    iterationList.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 确认高级筛选 */
async function handleAdvancedQuery() {
  showFilterPopover.value = false
  await handleQuery()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  showFilterPopover.value = false
  await handleQuery()
}

/** 查看迭代详情 */
function handleDetail(iteration: PmsIterationRespVO) {
  push({
    name: 'PmsIterationDetail',
    params: {
      id: iteration.id
    }
  })
}

/** 点击迭代行查看详情 */
function handleRowClick(iteration: PmsIterationRespVO) {
  handleDetail(iteration)
}

/** 处理迭代操作 */
function handleIterationCommand(command: string, iteration: PmsIterationRespVO) {
  if (command === 'start') {
    handleStartForm(iteration)
  } else if (command === 'complete') {
    handleComplete(iteration)
  } else if (command === 'edit') {
    handleForm('update', iteration.id)
  } else if (command === 'delete') {
    handleDelete(iteration)
  }
}

/** 新增或编辑迭代 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, props.projectId, id)
}

/** 开始迭代 */
function handleStartForm(iteration: PmsIterationRespVO) {
  startFormRef.value?.open(iteration)
}

/** 完成迭代 */
async function handleComplete(iteration: PmsIterationRespVO) {
  try {
    await message.confirm(`确认完成迭代“${iteration.name}”吗？`)
    // 发起完成
    await completeIteration(iteration.id!)
    message.success('迭代已完成')
    await handleRefresh()
  } catch {}
}

/** 删除迭代 */
async function handleDelete(iteration: PmsIterationRespVO) {
  try {
    await message.delConfirm(`确认删除迭代“${iteration.name}”吗？`)
    // 发起删除
    await deleteIteration(iteration.id!)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

/** 离开当前页签时收起高级筛选 */
watch(
  () => props.active,
  (active) => {
    if (active === false) {
      showFilterPopover.value = false
    }
  }
)

/** 离开缓存页面时收起高级筛选 */
onDeactivated(() => {
  showFilterPopover.value = false
})

/** 初始化 */
onMounted(handleRefresh)

defineExpose({ refresh: handleRefresh })
</script>

<template>
  <DocAlert title="【PMS】项目详情与迭代" url="https://doc.iocoder.cn/pms/pm/project/detail/" />

  <!-- 搜索 -->
  <div class="mb-16px flex flex-wrap items-center justify-between gap-12px">
    <el-form ref="queryFormRef" :inline="true" :model="queryParams" class="-mb-15px">
      <el-form-item prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="搜索迭代"
          @clear="handleQuery"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-popover
          :visible="showFilterPopover"
          :show-arrow="false"
          :width="360"
          persistent
          placement="bottom-start"
        >
          <template #reference>
            <el-button @click="showFilterPopover = !showFilterPopover">
              <Icon class="mr-5px" icon="ep:plus" />高级筛选
            </el-button>
          </template>
          <el-form-item class="font-bold" label="迭代状态" label-position="top" prop="status">
            <el-select
              v-model="queryParams.status"
              class="!w-full"
              clearable
              placeholder="全部状态"
            >
              <el-option label="未开始" :value="PmsIterationStatus.PLANNED" />
              <el-option label="进行中" :value="PmsIterationStatus.ACTIVE" />
              <el-option label="已完成" :value="PmsIterationStatus.COMPLETED" />
            </el-select>
          </el-form-item>
          <div class="flex justify-end">
            <el-button @click="handleReset">清空</el-button>
            <el-button @click="showFilterPopover = false">取消</el-button>
            <el-button type="primary" @click="handleAdvancedQuery">确认</el-button>
          </div>
        </el-popover>
      </el-form-item>
    </el-form>
    <el-button
      v-if="editable"
      v-hasPermi="['pms:pm:iteration:create']"
      type="primary"
      @click="handleForm('create')"
    >
      新建迭代
    </el-button>
  </div>

  <!-- 列表 -->
  <el-table
    v-loading="loading"
    :data="iterationList"
    :show-overflow-tooltip="true"
    class="[&_.el-table__row]:cursor-pointer"
    @row-click="handleRowClick"
  >
    <el-table-column label="引用 ID" width="90">
      <template #default="scope">#{{ scope.row.id }}</template>
    </el-table-column>
    <el-table-column label="迭代名称" min-width="200">
      <template #default="scope">
        <el-button link type="primary" @click.stop="handleDetail(scope.row)">
          {{ scope.row.name }}
        </el-button>
      </template>
    </el-table-column>
    <el-table-column
      :formatter="dateTimeColumnFormatter"
      label="开始时间"
      prop="startTime"
      width="180"
    />
    <el-table-column
      :formatter="dateTimeColumnFormatter"
      label="结束时间"
      prop="endTime"
      width="180"
    />
    <el-table-column align="center" label="状态" width="100">
      <template #default="scope">
        <el-tag :type="getIterationStatusTagType(scope.row.status)">
          {{ getDictLabel(DICT_TYPE.PMS_ITERATION_STATUS, scope.row.status) }}
        </el-tag>
      </template>
    </el-table-column>
    <el-table-column align="center" label="进度" width="160">
      <template #default="scope">
        <el-progress :percentage="scope.row.progress" />
      </template>
    </el-table-column>
    <el-table-column label="负责人" min-width="110" prop="ownerUserName" />
    <el-table-column v-if="editable" align="center" fixed="right" label="操作" width="90">
      <template #default="scope">
        <el-dropdown trigger="click" @command="handleIterationCommand($event, scope.row)">
          <el-button link type="primary" @click.stop>更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-if="
                  scope.row.status === PmsIterationStatus.PLANNED &&
                  checkPermi(['pms:pm:iteration:update'])
                "
                command="start"
              >
                开始迭代
              </el-dropdown-item>
              <el-dropdown-item
                v-if="
                  scope.row.status === PmsIterationStatus.ACTIVE &&
                  checkPermi(['pms:pm:iteration:update'])
                "
                command="complete"
              >
                完成迭代
              </el-dropdown-item>
              <el-dropdown-item v-if="checkPermi(['pms:pm:iteration:update'])" command="edit">
                编辑迭代
              </el-dropdown-item>
              <el-dropdown-item
                v-if="checkPermi(['pms:pm:iteration:delete'])"
                command="delete"
                divided
              >
                删除迭代
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </template>
    </el-table-column>
  </el-table>
  <!-- 分页 -->
  <Pagination
    v-model:limit="queryParams.pageSize"
    v-model:page="queryParams.pageNo"
    :total="total"
    @pagination="handleRefresh"
  />

  <!-- 表单弹窗 -->
  <IterationForm ref="formRef" @success="handleRefresh" />
  <IterationStartForm ref="startFormRef" @success="handleRefresh" />
</template>
