<!-- TMS 首页：运营待办、经营趋势、证照预警 -->
<script lang="ts" setup>
import type { TmsHomeLicenseRespVO, TmsHomeSummaryRespVO } from '@/api/tms/home'

import { getHomeSummary } from '@/api/tms/home'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { formatRemainDays } from '@/views/tms/utils'

import { FinancePanel } from './components'

defineOptions({ name: 'TmsHome' })

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const summary = ref<TmsHomeSummaryRespVO>()
const financeVisible = checkPermi(['tms:home:finance']) // 是否可见经营数据
const cards = computed(() => [
  {
    label: '今日接单',
    value: summary.value?.todayOrderCount,
    icon: 'ep:box',
    routeName: 'TmsOrder',
    tip: '查看运输订单'
  },
  {
    label: '待调度订单',
    value: summary.value?.pendingDispatchCount,
    icon: 'ep:guide',
    routeName: 'TmsDispatchWorkbench',
    tip: '去调度配载台'
  },
  {
    label: '在途车次',
    value: summary.value?.inTransitTripCount,
    icon: 'ep:van',
    routeName: 'TmsTrackEvent',
    tip: '查看在途跟踪'
  },
  {
    label: '待核收回单',
    value: summary.value?.pendingPodCount,
    icon: 'ep:document-checked',
    routeName: 'TmsReceipt',
    tip: '核收后才能对账'
  },
  {
    label: '未闭环异常',
    value: summary.value?.openExceptionCount,
    icon: 'ep:warning',
    routeName: 'TmsException',
    tip: '去异常理赔处理'
  }
])

/** 加载待办统计和证照预警 */
async function loadData() {
  loading.value = true
  try {
    summary.value = await getHomeSummary()
  } finally {
    loading.value = false
  }
}

/** 证照归属说明，例如说：车辆：沪A60002 */
function formatCertOwner(row: TmsHomeLicenseRespVO) {
  return `${getDictLabel(DICT_TYPE.TMS_CERT_OWNER_TYPE, row.ownerType)}：${row.ownerName}`
}

/** 跳转到业务页面，没有菜单权限时提示 */
function handleJump(name: string) {
  if (!router.hasRoute(name)) {
    message.warning('没有该页面的访问权限')
    return
  }
  router.push({ name })
}

/** 初始化 */
onMounted(loadData)
</script>

<template>
  <div v-loading="loading">
    <div class="mb-16px flex items-center justify-between">
      <span class="text-18px font-bold">运营待办</span>
      <span class="text-12px text-gray-500">统计截至 {{ formatDateTime(summary?.statTime) }}</span>
    </div>
    <!-- 待办卡片 -->
    <ElRow :gutter="16">
      <ElCol v-for="card in cards" :key="card.label" :lg="4" :sm="8" class="mb-16px">
        <ElCard class="cursor-pointer" shadow="hover" @click="handleJump(card.routeName)">
          <div class="flex items-center justify-between text-gray-500">
            <span>{{ card.label }}</span>
            <Icon :icon="card.icon" :size="20" />
          </div>
          <div class="my-8px text-28px font-bold">{{ card.value }}</div>
          <div class="text-12px text-gray-500">{{ card.tip }}</div>
        </ElCard>
      </ElCol>
      <ElCol :lg="4" :sm="8" class="mb-16px">
        <ElCard shadow="hover">
          <div class="flex items-center justify-between text-gray-500">
            <span>证照过期 / 临期</span>
            <Icon :size="20" icon="ep:postcard" />
          </div>
          <div class="my-8px text-28px font-bold">
            <span class="text-[var(--el-color-danger)]">
              {{ summary?.licenseExpiredCount }}
            </span>
            /
            <span class="text-[var(--el-color-warning)]">
              {{ summary?.licenseExpiringCount }}
            </span>
          </div>
          <div class="text-12px text-gray-500">过期禁派，30 天内到期预警</div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="16">
      <!-- 经营趋势 -->
      <ElCol v-if="financeVisible" :lg="15" class="mb-16px">
        <FinancePanel />
      </ElCol>
      <!-- 证照预警 -->
      <ElCol :lg="financeVisible ? 9 : 24" class="mb-16px">
        <ElCard shadow="never">
          <template #header>证照到期预警 Top 10</template>
          <ElTable :data="summary?.licenseWarnings || []" empty-text="没有即将到期的证照">
            <ElTableColumn label="归属" min-width="110">
              <template #default="{ row }">
                {{ formatCertOwner(row) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="证照" min-width="95">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_CERT_TYPE" :value="row.licenseType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="到期日期" prop="expireDate" width="110" />
            <ElTableColumn align="center" label="状态" width="130">
              <template #default="{ row }">
                <ElTag :type="row.remainDays < 0 ? 'danger' : 'warning'">
                  {{ formatRemainDays(row.remainDays) }}
                </ElTag>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>
