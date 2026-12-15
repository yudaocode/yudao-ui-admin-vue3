<!-- OTA 固件详情页 -->
<script setup lang="ts">
import type { IotOtaFirmwareRespVO } from '@/api/iot/ota/firmware'

import { getOtaFirmware } from '@/api/iot/ota/firmware'
import { getOtaTaskRecordStatusStatistics } from '@/api/iot/ota/task/record'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils'
import { IoTOtaTaskRecordStatusEnum } from '@/utils/constants'

import { OtaTaskList } from '../../task/components'

defineOptions({ name: 'IoTOtaFirmwareDetail' })

const route = useRoute()

const firmwareId = ref(parseId(route.params.id) as number)
const firmwareLoading = ref(false)
const detailData = ref<Partial<IotOtaFirmwareRespVO>>({})
const firmwareStatisticsLoading = ref(false)
const firmwareStatistics = ref<Record<string, number>>({}) // 升级统计，key 为升级记录状态

/** 加载固件详情 */
async function getDetail() {
  firmwareLoading.value = true
  try {
    detailData.value = await getOtaFirmware(firmwareId.value)
  } finally {
    firmwareLoading.value = false
  }
}

/** 加载升级统计 */
async function getStatistics() {
  firmwareStatisticsLoading.value = true
  try {
    firmwareStatistics.value = await getOtaTaskRecordStatusStatistics(firmwareId.value)
  } finally {
    firmwareStatisticsLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  if (!firmwareId.value) return
  getDetail()
  getStatistics()
})
</script>

<template>
  <div class="app-container">
    <!-- 固件信息 -->
    <ContentWrap title="固件信息" class="mb-20px">
      <el-descriptions :column="3" v-loading="firmwareLoading" border>
        <el-descriptions-item label="固件名称">
          {{ detailData?.name }}
        </el-descriptions-item>
        <el-descriptions-item label="所属产品">
          {{ detailData?.productName }}
        </el-descriptions-item>
        <el-descriptions-item label="固件版本">
          {{ detailData?.version }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ detailData?.createTime ? formatDateTime(detailData.createTime) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="固件描述" :span="2">
          {{ detailData?.description }}
        </el-descriptions-item>
      </el-descriptions>
    </ContentWrap>

    <!-- 升级设备统计 -->
    <ContentWrap title="升级设备统计" class="mb-20px">
      <el-row :gutter="20" class="py-20px" v-loading="firmwareStatisticsLoading">
        <el-col :span="6">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-blue-500">
              {{
                Object.values(firmwareStatistics).reduce((sum, count) => sum + (count || 0), 0) || 0
              }}
            </div>
            <div class="text-14px text-gray-600">升级设备总数</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-gray-400">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.PENDING.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">待推送</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-blue-400">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.PUSHED.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">已推送</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-yellow-500">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.UPGRADING.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">正在升级</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-green-500">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.SUCCESS.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级成功</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-red-500">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.FAILURE.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级失败</div>
          </div>
        </el-col>
        <el-col :span="3">
          <div class="text-center p-20px border border-solid border-gray-200 rounded bg-gray-50">
            <div class="text-32px font-bold mb-8px text-gray-400">
              {{ firmwareStatistics[IoTOtaTaskRecordStatusEnum.CANCELED.value] || 0 }}
            </div>
            <div class="text-14px text-gray-600">升级取消</div>
          </div>
        </el-col>
      </el-row>
    </ContentWrap>

    <!-- 任务管理 -->
    <OtaTaskList
      v-if="firmwareId && detailData?.productId"
      :firmware-id="firmwareId"
      :product-id="detailData.productId"
      @success="getStatistics"
    />
  </div>
</template>
