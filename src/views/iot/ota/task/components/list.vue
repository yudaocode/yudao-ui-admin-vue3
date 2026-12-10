<script setup lang="ts">
import type { IotOtaTaskPageReqVO, IotOtaTaskRespVO } from '@/api/iot/ota/task'

import { cancelOtaTask, getOtaTaskPage } from '@/api/iot/ota/task'
import { DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { IoTOtaTaskStatusEnum } from '@/views/iot/utils/constants'

import OtaTaskDetail from './detail.vue'
import OtaTaskForm from './form.vue'

defineOptions({ name: 'OtaTaskList' })

const props = defineProps<{
  firmwareId: number
  productId: number
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const taskLoading = ref(false)
const taskList = ref<IotOtaTaskRespVO[]>([])
const taskTotal = ref(0)
const queryParams = reactive<IotOtaTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  firmwareId: props.firmwareId
})
const taskFormRef = ref<InstanceType<typeof OtaTaskForm>>()
const taskDetailRef = ref<InstanceType<typeof OtaTaskDetail>>()

/** 加载升级任务列表 */
async function getTaskList() {
  taskLoading.value = true
  try {
    const data = await getOtaTaskPage(queryParams)
    taskList.value = data.list
    taskTotal.value = data.total
  } finally {
    taskLoading.value = false
  }
}

/** 搜索升级任务 */
function handleQuery() {
  queryParams.pageNo = 1
  getTaskList()
}

/** 新增升级任务 */
function handleForm() {
  taskFormRef.value?.open()
}

/** 升级任务创建成功后，刷新列表并通知父组件 */
function handleTaskCreateSuccess() {
  getTaskList()
  emit('success')
}

/** 查看升级任务详情 */
function handleTaskDetail(id: number) {
  taskDetailRef.value?.open(id)
}

/** 取消升级任务 */
async function handleCancelTask(id: number) {
  try {
    await message.confirm('确认要取消该升级任务吗？')
    await cancelOtaTask(id)
    message.success('取消成功')
    // 刷新数据
    await refresh()
  } catch (error) {
    console.error('取消任务失败', error)
  }
}

/** 刷新升级任务列表，并通知父组件 */
async function refresh() {
  await getTaskList()
  emit('success')
}

/** 初始化 */
onMounted(() => {
  getTaskList()
})
</script>

<template>
  <ContentWrap title="升级任务管理" class="mb-20px">
    <!-- 搜索栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
      @submit.prevent
    >
      <el-form-item>
        <el-button type="primary" @click="handleForm" v-hasPermi="['iot:ota-task:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
      <el-form-item class="float-right">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入任务名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
    </el-form>

    <!-- 任务列表 -->
    <el-table
      v-loading="taskLoading"
      :data="taskList"
      :stripe="true"
      :show-overflow-tooltip="true"
      class="mt-15px"
    >
      <el-table-column label="任务编号" align="center" prop="id" width="80" />
      <el-table-column label="任务名称" align="center" prop="name" />
      <el-table-column label="升级范围" align="center" prop="deviceScope">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_OTA_TASK_DEVICE_SCOPE" :value="scope.row.deviceScope" />
        </template>
      </el-table-column>
      <el-table-column label="升级进度" align="center">
        <template #default="scope">
          {{ scope.row.deviceSuccessCount }}/{{ scope.row.deviceTotalCount }}
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
      />
      <el-table-column label="任务描述" align="center" prop="description" show-overflow-tooltip />
      <el-table-column label="任务状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_OTA_TASK_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="120">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleTaskDetail(scope.row.id)"
            v-hasPermi="['iot:ota-task:query']"
          >
            详情
          </el-button>
          <el-button
            v-if="scope.row.status === IoTOtaTaskStatusEnum.IN_PROGRESS.value"
            link
            type="danger"
            @click="handleCancelTask(scope.row.id)"
            v-hasPermi="['iot:ota-task:cancel']"
          >
            取消
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <Pagination
      :total="taskTotal"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getTaskList"
    />

    <!-- 新增任务弹窗 -->
    <OtaTaskForm
      ref="taskFormRef"
      :firmware-id="firmwareId"
      :product-id="productId"
      @success="handleTaskCreateSuccess"
    />

    <!-- 任务详情弹窗 -->
    <OtaTaskDetail ref="taskDetailRef" @success="refresh" />
  </ContentWrap>
</template>
