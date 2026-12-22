<!-- 社保表列表页 -->
<script lang="ts" setup>
import type { HrmInsuranceMonthRecordRespVO } from '@/api/hrm/insurance/month-record'
import {
  createNextInsuranceMonthRecord,
  deleteInsuranceMonthRecord,
  getInsuranceMonthRecordList,
  getLastInsuranceMonthRecord
} from '@/api/hrm/insurance/month-record'
import { HrmInsuranceMonthStatus } from '@/utils/constants'
import { formatHrmMoney } from '@/views/hrm/utils'

import InsuranceFirstMonthForm from './modules/insurance-first-month-form.vue'

defineOptions({ name: 'HrmInsuranceMonthRecord' })

const message = useMessage() // 消息弹窗
const { t } = useI18n()
const { push } = useRouter() // 路由操作

const loading = ref(true) // 列表的加载中
const createLoading = ref(false) // 新建次月社保表的加载中
const queryYear = ref(String(new Date().getFullYear())) // 查询年份
const list = ref<HrmInsuranceMonthRecordRespVO[]>([]) // 月度社保表列表
const latestRecord = ref<HrmInsuranceMonthRecordRespVO>() // 最近月度社保表
const firstMonthFormRef = ref<InstanceType<typeof InsuranceFirstMonthForm>>() // 首月社保表单 Ref

/** 刷新列表 */
async function handleRefresh(useLatestYear = false) {
  loading.value = true
  try {
    latestRecord.value = await getLastInsuranceMonthRecord()
    if (useLatestYear && latestRecord.value?.year) {
      queryYear.value = String(latestRecord.value.year)
    }
    list.value = await getInsuranceMonthRecordList(Number(queryYear.value))
  } finally {
    loading.value = false
  }
}

/** 查看月度社保表详情 */
function handleDetail(id?: number) {
  if (!id) {
    return
  }
  push({
    name: 'HrmInsuranceMonthRecordDetail',
    params: {
      id
    }
  })
}

/** 新建月度社保表 */
function handleCreate() {
  if (!latestRecord.value) {
    firstMonthFormRef.value?.open()
    return
  }
  return handleCreateNext()
}

/** 首月社保表创建成功 */
function handleCreateFirstSuccess(year: number) {
  queryYear.value = String(year)
  handleRefresh()
}

/** 新建次月社保表 */
async function handleCreateNext() {
  try {
    await message.confirm('新建次月社保后，本月数据将不可修改。请确认要新建次月社保吗？')
  } catch {
    return
  }
  createLoading.value = true
  try {
    const id = await createNextInsuranceMonthRecord()
    message.success('新建成功')
    handleDetail(id)
  } finally {
    createLoading.value = false
  }
}

/** 删除最新月度社保表 */
async function handleDelete(row: HrmInsuranceMonthRecordRespVO) {
  if (!row.id) {
    return
  }
  try {
    await message.delConfirm(`确认删除“${row.title}”吗？`)
  } catch {
    return
  }
  // 发起删除
  await deleteInsuranceMonthRecord(row.id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 是否为可删除的最近社保表 */
function isLatestEditableRecord(row: HrmInsuranceMonthRecordRespVO) {
  return row.id === latestRecord.value?.id && row.status === HrmInsuranceMonthStatus.UNARCHIVED
}

/** 初始化 */
onMounted(() => {
  handleRefresh(true)
})
</script>

<template>
  <DocAlert title="【社保】社保管理" url="https://doc.iocoder.cn/hrm/insurance/" />

  <ContentWrap>
    <div class="mb-16px flex items-center justify-between">
      <ElDatePicker
        v-model="queryYear"
        :clearable="false"
        class="!w-140px"
        format="YYYY 年"
        type="year"
        value-format="YYYY"
        @change="handleRefresh()"
      />
      <ElButton
        v-hasPermi="['hrm:insurance:month-record:create']"
        :loading="createLoading"
        plain
        type="primary"
        @click="handleCreate"
      >
        <Icon icon="ep:plus" class="mr-5px" />
        {{ latestRecord ? '新建次月社保表' : '新建首月社保表' }}
      </ElButton>
    </div>

    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn fixed="left" label="社保表" min-width="190" prop="title">
        <template #default="scope">
          <ElLink :underline="false" type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.title }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="参保人数" prop="insuredEmployeeCount" width="100" />
      <ElTableColumn align="center" label="停保人数" prop="stoppedEmployeeCount" width="100" />
      <ElTableColumn align="right" label="个人社保" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.personalInsuranceAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="公司社保" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.corporateInsuranceAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="个人公积金" width="130">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.personalProvidentFundAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="公司公积金" width="130">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.corporateProvidentFundAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="80">
        <template #default="scope">
          <ElButton
            v-if="isLatestEditableRecord(scope.row)"
            v-hasPermi="['hrm:insurance:month-record:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <InsuranceFirstMonthForm ref="firstMonthFormRef" @success="handleCreateFirstSuccess" />
</template>
