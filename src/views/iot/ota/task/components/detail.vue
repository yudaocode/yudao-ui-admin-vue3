<script setup lang="ts">
import type { TabsPaneContext } from 'element-plus'

import type { IotOtaTaskRespVO } from '@/api/iot/ota/task'
import type { IotOtaTaskRecordPageReqVO, IotOtaTaskRecordRespVO } from '@/api/iot/ota/task/record'

import { computed, reactive, ref } from 'vue'

import { getOtaTask } from '@/api/iot/ota/task'
import {
  cancelOtaTaskRecord,
  getOtaTaskRecordPage,
  getOtaTaskRecordStatusStatistics
} from '@/api/iot/ota/task/record'
import { ContentWrap } from '@/components/ContentWrap'
import { Dialog } from '@/components/Dialog'
import { Pagination } from '@/components/Pagination'
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { IoTOtaTaskRecordStatusEnum } from '@/views/iot/utils/constants'

defineOptions({ name: 'OtaTaskDetail' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const taskId = ref<number>()
const taskLoading = ref(false)
const detailData = ref<IotOtaTaskRespVO>({} as IotOtaTaskRespVO)
const taskStatisticsLoading = ref(false)
const taskStatistics = ref<Record<string, number>>({}) // 升级统计，key 为升级记录状态
const recordLoading = ref(false)
const recordList = ref<IotOtaTaskRecordRespVO[]>([])
const recordTotal = ref(0)
const queryParams = reactive<IotOtaTaskRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  taskId: undefined,
  status: undefined
})
const activeTab = ref('') // 当前标签页，空串表示全部设备

const statusTabs = computed(() => {
  const tabs = [{ key: '', label: '全部设备' }]
  Object.values(IoTOtaTaskRecordStatusEnum).forEach((status) => {
    tabs.push({
      key: status.value.toString(),
      label: status.label
    })
  })
  return tabs
})

/** 打开弹窗 */
function open(id: number) {
  taskId.value = id
  dialogVisible.value = true
  // 重置数据
  activeTab.value = ''
  queryParams.pageNo = 1
  queryParams.status = undefined
  // 加载数据
  getTaskInfo()
  getStatistics()
  getRecordList()
}

/** 加载升级任务详情 */
async function getTaskInfo() {
  if (!taskId.value) {
    return
  }
  taskLoading.value = true
  try {
    detailData.value = await getOtaTask(taskId.value)
  } finally {
    taskLoading.value = false
  }
}

/** 加载升级统计 */
async function getStatistics() {
  if (!taskId.value) {
    return
  }
  taskStatisticsLoading.value = true
  try {
    taskStatistics.value = await getOtaTaskRecordStatusStatistics(undefined, taskId.value)
  } finally {
    taskStatisticsLoading.value = false
  }
}

/** 加载升级记录列表 */
async function getRecordList() {
  if (!taskId.value) {
    return
  }
  recordLoading.value = true
  try {
    queryParams.taskId = taskId.value
    const data = await getOtaTaskRecordPage(queryParams)
    recordList.value = data.list || []
    recordTotal.value = data.total || 0
  } finally {
    recordLoading.value = false
  }
}

/** 切换状态标签 */
function handleTabClick(tab: TabsPaneContext) {
  const tabKey = tab.paneName as string
  activeTab.value = tabKey
  queryParams.pageNo = 1
  queryParams.status = activeTab.value === '' ? undefined : parseInt(tabKey)
  getRecordList()
}

/** 取消设备升级 */
async function handleCancelUpgrade(record: IotOtaTaskRecordRespVO) {
  try {
    await message.confirm('确认要取消该设备的升级任务吗？')
    await cancelOtaTaskRecord(record.id!)
    message.success('取消成功')
    // 刷新数据
    await getRecordList()
    await getStatistics()
    await getTaskInfo()
    // 通知父组件刷新数据
    emit('success')
  } catch (error) {
    console.error('取消升级失败', error)
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="升级任务详情" width="1200px" append-to-body>
    <!-- 任务信息 -->
    <ContentWrap title="任务信息" class="mb-20px">
      <el-descriptions :column="3" v-loading="taskLoading" border>
        <el-descriptions-item label="任务编号">{{ detailData.id }}</el-descriptions-item>
        <el-descriptions-item label="任务名称">{{ detailData.name }}</el-descriptions-item>
        <el-descriptions-item label="升级范围">
          <DictTag :type="DICT_TYPE.IOT_OTA_TASK_DEVICE_SCOPE" :value="detailData.deviceScope!" />
        </el-descriptions-item>
        <el-descriptions-item label="任务状态">
          <DictTag :type="DICT_TYPE.IOT_OTA_TASK_STATUS" :value="detailData.status!" />
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ detailData.createTime ? formatDate(detailData.createTime) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="任务描述" :span="3">
          {{ detailData.description }}
        </el-descriptions-item>
      </el-descriptions>
    </ContentWrap>

    <!-- 任务升级设备统计 -->
    <ContentWrap title="升级设备统计" class="mb-20px">
      <el-row :gutter="20" class="py-20px" v-loading="taskStatisticsLoading">
        <el-col :span="6">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-blue-500">
              {{ Object.values(taskStatistics).reduce((sum, count) => sum + (count || 0), 0) || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级设备总数</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-gray-400">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.PENDING.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">待推送</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-blue-400">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.PUSHED.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">已推送</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-yellow-500">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.UPGRADING.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">正在升级</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-green-500">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.SUCCESS.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级成功</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-red-500">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.FAILURE.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级失败</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-gray-400">
              {{ taskStatistics[IoTOtaTaskRecordStatusEnum.CANCELED.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级取消</div>
          </div>
        </el-col>
      </el-row>
    </ContentWrap>

    <!-- 设备管理 -->
    <ContentWrap title="升级设备记录">
      <!-- Tab 切换 -->
      <el-tabs v-model="activeTab" @tab-click="handleTabClick" class="mb-15px">
        <el-tab-pane v-for="tab in statusTabs" :key="tab.key" :label="tab.label" :name="tab.key" />
      </el-tabs>
      <!-- Tab 内容 -->
      <div v-for="tab in statusTabs" :key="tab.key" v-show="activeTab === tab.key">
        <!-- 设备列表 -->
        <el-table
          v-loading="recordLoading"
          :data="recordList"
          :stripe="true"
          :show-overflow-tooltip="true"
        >
          <el-table-column label="设备名称" align="center" prop="deviceName" />
          <el-table-column label="当前版本" align="center" prop="fromFirmwareVersion" />
          <el-table-column label="升级状态" align="center" prop="status" width="120">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.IOT_OTA_TASK_RECORD_STATUS" :value="scope.row.status" />
            </template>
          </el-table-column>
          <el-table-column label="升级进度" align="center" prop="progress" width="120">
            <template #default="scope"> {{ scope.row.progress }}% </template>
          </el-table-column>
          <el-table-column label="状态描述" align="center" prop="description" />
          <el-table-column label="更新时间" align="center" prop="updateTime" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.updateTime) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="80">
            <template #default="scope">
              <el-button
                v-if="
                  [
                    IoTOtaTaskRecordStatusEnum.PENDING.value,
                    IoTOtaTaskRecordStatusEnum.PUSHED.value,
                    IoTOtaTaskRecordStatusEnum.UPGRADING.value
                  ].includes(scope.row.status)
                "
                link
                type="danger"
                @click="handleCancelUpgrade(scope.row)"
                v-hasPermi="['iot:ota-task-record:cancel']"
              >
                取消
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <!-- 分页 -->
        <Pagination
          :total="recordTotal"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="getRecordList"
        />
      </div>
    </ContentWrap>
  </Dialog>
</template>
