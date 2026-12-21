<!-- 设备消息列表 -->
<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

import { getDeviceMessagePage } from '@/api/iot/device/device'
import { DICT_TYPE, IotDeviceMessageMethodEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { base64ToHex } from '@/views/iot/utils'

const props = defineProps<{
  deviceId: number
}>()

const message = useMessage()
const { t } = useI18n()

const queryParams = reactive({
  deviceId: props.deviceId,
  method: undefined,
  upstream: undefined,
  raw: undefined as boolean | undefined,
  pageNo: 1,
  pageSize: 10
})
const rawFilter = ref<'all' | 'withRaw' | 'withoutRaw'>('all') // 原始帧筛选：全部、有原始帧、无原始帧
const loading = ref(false)
const total = ref(0)
const list = ref<any[]>([])
const autoRefresh = ref(false)
let autoRefreshTimer: any = null

const methodOptions = computed(() =>
  Object.values(IotDeviceMessageMethodEnum).map((item) => ({
    label: item.name,
    value: item.method
  }))
)

/** 查询消息列表 */
async function getMessageList() {
  if (!props.deviceId) {
    return
  }
  loading.value = true
  try {
    queryParams.raw = rawFilter.value === 'all' ? undefined : rawFilter.value === 'withRaw'
    const data = await getDeviceMessagePage(queryParams)
    total.value = data.total
    list.value = data.list
  } finally {
    loading.value = false
  }
}

/** 搜索消息列表 */
function handleQuery() {
  queryParams.pageNo = 1
  getMessageList()
}

/** 刷新消息列表，可延迟执行 */
function refresh(delay = 0) {
  if (delay > 0) {
    setTimeout(() => {
      handleQuery()
    }, delay)
  } else {
    handleQuery()
  }
}

/** 原始帧（Base64）转为 HEX 展示；无法解析时原样展示 */
function formatRaw(raw: string) {
  return base64ToHex(raw) ?? raw
}

/** 复制原始帧的 HEX */
async function copyRaw(raw: string) {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: formatRaw(raw) })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

watch(autoRefresh, (newValue) => {
  if (newValue) {
    autoRefreshTimer = setInterval(() => {
      getMessageList()
    }, 5000)
  } else {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
})

watch(
  () => props.deviceId,
  (newValue) => {
    if (newValue) {
      handleQuery()
    }
  }
)

/** 卸载 */
onBeforeUnmount(() => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
})

/** 初始化 */
onMounted(() => {
  if (props.deviceId) {
    getMessageList()
  }
})

defineExpose({ refresh })
</script>

<template>
  <ContentWrap>
    <!-- 搜索区域 -->
    <ElForm :model="queryParams" inline>
      <ElFormItem>
        <ElSelect v-model="queryParams.method" placeholder="所有方法" class="!w-160px" clearable>
          <ElOption
            v-for="item in methodOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElSelect v-model="queryParams.upstream" placeholder="上行/下行" class="!w-160px" clearable>
          <ElOption label="上行" value="true" />
          <ElOption label="下行" value="false" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElRadioGroup v-model="rawFilter" @change="handleQuery">
          <ElRadioButton value="all">全部</ElRadioButton>
          <ElRadioButton value="withRaw">有原始帧</ElRadioButton>
          <ElRadioButton value="withoutRaw">无原始帧</ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem>
        <ElButton type="primary" @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" /> 搜索
        </ElButton>
        <ElSwitch
          size="large"
          width="80"
          v-model="autoRefresh"
          class="ml-20px"
          inline-prompt
          active-text="定时刷新"
          inactive-text="定时刷新"
          :style="{ '--el-switch-on-color': '#13ce66' }"
        />
      </ElFormItem>
    </ElForm>

    <!-- 消息列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" class="whitespace-nowrap">
      <ElTableColumn label="时间" align="center" prop="ts" width="180">
        <template #default="scope">
          {{ formatDateTime(scope.row.ts) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="上行/下行" align="center" prop="upstream" width="140">
        <template #default="scope">
          <ElTag :type="scope.row.upstream ? 'primary' : 'success'">
            {{ scope.row.upstream ? '上行' : '下行' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否回复" align="center" prop="reply" width="140">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.reply" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="请求编号" align="center" prop="requestId" width="300" />
      <ElTableColumn label="请求方法" align="center" prop="method" width="140">
        <template #default="scope">
          {{ methodOptions.find((item) => item.value === scope.row.method)?.label }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="请求/响应数据"
        align="center"
        prop="params"
        :show-overflow-tooltip="true"
      >
        <template #default="scope">
          <span v-if="scope.row.reply">
            {{ `{"code":${scope.row.code},"msg":"${scope.row.msg}","data":${scope.row.data}\}` }}
          </span>
          <span v-else>{{ scope.row.params }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="原始帧（HEX）" align="center" prop="raw" width="260">
        <template #default="scope">
          <!-- 与设备实际收发的原始字节；没有原始帧时不展示 -->
          <div v-if="scope.row.raw" class="flex items-center justify-center">
            <span class="font-mono truncate" :title="formatRaw(scope.row.raw)">
              {{ formatRaw(scope.row.raw) }}
            </span>
            <ElButton link type="primary" class="ml-1" @click="copyRaw(scope.row.raw)">
              <Icon icon="ep:document-copy" />
            </ElButton>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 分页 -->
    <div class="mt-10px flex justify-end">
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="getMessageList"
      />
    </div>
  </ContentWrap>
</template>
