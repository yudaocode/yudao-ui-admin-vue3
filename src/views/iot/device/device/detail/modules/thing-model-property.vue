<!-- 设备属性管理 -->
<script setup lang="ts">
import type { IotDevicePropertyDetailRespVO } from '@/api/iot/device/device'

import { getLatestDeviceProperties } from '@/api/iot/device/device'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'

import DeviceDetailsThingModelPropertyHistory from './thing-model-property-history.vue'

const props = defineProps<{ deviceId: number }>()

const loading = ref(true)
const list = ref<IotDevicePropertyDetailRespVO[]>([]) // 按关键字筛选后展示的数据
const filterList = ref<IotDevicePropertyDetailRespVO[]>([]) // 接口返回的完整数据
const queryParams = reactive({
  keyword: '' as string
})
const autoRefresh = ref(false)
let autoRefreshTimer: any = null
const viewMode = ref<'card' | 'list'>('card') // 展示方式：卡片、列表
const historyRef = ref<InstanceType<typeof DeviceDetailsThingModelPropertyHistory>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    filterList.value = await getLatestDeviceProperties({ deviceId: props.deviceId })
    handleFilter()
  } finally {
    loading.value = false
  }
}

/** 前端筛选数据 */
function handleFilter() {
  if (!queryParams.keyword.trim()) {
    list.value = filterList.value
  } else {
    const keyword = queryParams.keyword.toLowerCase()
    list.value = filterList.value.filter(
      (item) =>
        item.identifier?.toLowerCase().includes(keyword) ||
        item.name?.toLowerCase().includes(keyword)
    )
  }
}

/** 搜索列表 */
function handleQuery() {
  handleFilter()
}

/** 查看属性历史数据 */
function openHistory(deviceId: number, identifier: string, dataType: string) {
  historyRef.value!.open(deviceId, identifier, dataType)
}

/** 格式化属性值和单位 */
function formatValueWithUnit(item: IotDevicePropertyDetailRespVO) {
  if (item.value === null || item.value === undefined || item.value === '') {
    return '-'
  }
  const unitName =
    item.dataSpecs && 'unitName' in item.dataSpecs ? item.dataSpecs.unitName : undefined
  return unitName ? `${item.value} ${unitName}` : item.value
}

watch(autoRefresh, (newValue) => {
  if (newValue) {
    autoRefreshTimer = setInterval(() => {
      handleRefresh()
    }, 5000)
  } else {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
})

/** 卸载 */
onBeforeUnmount(() => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
  }
})

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
      @submit.prevent
    >
      <ElFormItem label="" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          placeholder="请输入属性名称、标志符"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
          @clear="handleQuery"
        />
      </ElFormItem>
      <ElFormItem class="float-right !mr-0 !mb-0">
        <ElButtonGroup>
          <ElButton :type="viewMode === 'card' ? 'primary' : 'default'" @click="viewMode = 'card'">
            <Icon icon="ep:grid" />
          </ElButton>
          <ElButton :type="viewMode === 'list' ? 'primary' : 'default'" @click="viewMode = 'list'">
            <Icon icon="ep:list" />
          </ElButton>
        </ElButtonGroup>
      </ElFormItem>
      <!-- TODO @芋艿：参考阿里云，实时刷新！ -->
      <ElFormItem>
        <ElSwitch
          size="large"
          width="80"
          v-model="autoRefresh"
          class="-ml-15px"
          inline-prompt
          active-text="定时刷新"
          inactive-text="定时刷新"
          :style="{ '--el-switch-on-color': '#13ce66' }"
        />
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <ContentWrap>
    <!-- 卡片视图 -->
    <template v-if="viewMode === 'card'">
      <ElRow :gutter="16" v-loading="loading">
        <ElCol
          v-for="item in list"
          :key="item.identifier"
          :xs="24"
          :sm="12"
          :md="12"
          :lg="6"
          class="mb-4"
        >
          <ElCard
            class="h-full transition-colors relative overflow-hidden"
            :body-style="{ padding: '0' }"
          >
            <!-- 添加渐变背景层 -->
            <div
              class="absolute top-0 left-0 right-0 h-[50px] pointer-events-none bg-gradient-to-b from-[#eefaff] to-transparent"
            >
            </div>
            <div class="p-4 relative">
              <!-- 标题区域 -->
              <div class="flex items-center mb-3">
                <div class="mr-2.5 flex items-center">
                  <Icon icon="ep:cpu" class="text-[18px] text-[#0070ff]" />
                </div>
                <div class="text-[16px] font-600 flex-1">{{ item.name }}</div>
                <!-- 标识符 -->
                <div class="inline-flex items-center mr-2">
                  <ElTag size="small" type="primary">
                    {{ item.identifier }}
                  </ElTag>
                </div>
                <!-- 数据类型标签 -->
                <div class="inline-flex items-center mr-2">
                  <ElTag size="small" type="info">
                    {{ item.dataType }}
                  </ElTag>
                </div>
                <!-- 数据图标 - 可点击 -->
                <div
                  class="cursor-pointer flex items-center justify-center w-8 h-8 rounded-full hover:bg-blue-50 transition-colors"
                  @click="openHistory(props.deviceId, item.identifier, item.dataType)"
                >
                  <Icon icon="ep:data-line" class="text-[18px] text-[#0070ff]" />
                </div>
              </div>

              <!-- 信息区域 -->
              <div class="text-[14px]">
                <div class="mb-2.5 last:mb-0">
                  <span class="text-[#717c8e] mr-2.5">属性值</span>
                  <span class="text-[var(--el-text-color-primary)] font-600">
                    {{ formatValueWithUnit(item) }}
                  </span>
                </div>
                <div class="mb-2.5 last:mb-0">
                  <span class="text-[#717c8e] mr-2.5">更新时间</span>
                  <span class="text-[var(--el-text-color-primary)] text-[12px]">
                    {{ formatDateTime(item.updateTime) }}
                  </span>
                </div>
              </div>
            </div>
          </ElCard>
        </ElCol>
      </ElRow>
    </template>

    <!-- 列表视图 -->
    <ElTable v-else v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="属性标识符" align="center" prop="identifier" />
      <ElTableColumn label="属性名称" align="center" prop="name" />
      <ElTableColumn label="数据类型" align="center" prop="dataType" />
      <ElTableColumn label="属性值" align="center" prop="value">
        <template #default="scope">
          {{ formatValueWithUnit(scope.row) }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openHistory(props.deviceId, scope.row.identifier, scope.row.dataType)"
          >
            查看数据
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 弹窗：属性历史 -->
    <DeviceDetailsThingModelPropertyHistory ref="historyRef" :deviceId="props.deviceId" />
  </ContentWrap>
</template>
