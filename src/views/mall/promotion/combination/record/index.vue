<!-- 拼团记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CombinationRecordPageItemRespVO } from '@/api/mall/promotion/combination/combination-record'

import {
  getCombinationRecordPage,
  getCombinationRecordSummary
} from '@/api/mall/promotion/combination/combination-record'
import { SummaryCard } from '@/components/card'
import { createImageViewer } from '@/components/image-viewer'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, defaultShortcuts } from '@/utils/date'

import CombinationRecordListDialog from './modules/list-dialog.vue'

defineOptions({ name: 'PromotionCombinationRecord' })

const queryParams = ref({
  status: undefined, // 拼团状态
  createTime: undefined, // 创建时间
  pageSize: 10,
  pageNo: 1
})
const queryFormRef = ref<FormInstance>()
const combinationRecordListRef = ref<InstanceType<typeof CombinationRecordListDialog>>()
const loading = ref(true)
const total = ref(0)
const pageList = ref<CombinationRecordPageItemRespVO[]>([])
const recordSummary = ref({
  successCount: 0,
  userCount: 0,
  virtualGroupCount: 0
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCombinationRecordPage(queryParams.value)
    pageList.value = data.list as CombinationRecordPageItemRespVO[]
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.value.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看拼团详情 */
function openRecordListDialog(row: CombinationRecordPageItemRespVO) {
  combinationRecordListRef.value?.open(row.headId || row.id) // 多表达式的原因，团长的 headId 为空，就是自身的情况
}

/** 加载拼团记录统计 */
async function getSummary() {
  recordSummary.value = await getCombinationRecordSummary()
}

/** 预览商品图 */
function imagePreview(imgUrl: string) {
  createImageViewer({
    urlList: [imgUrl]
  })
}

/** 初始化 */
onMounted(async () => {
  await getSummary()
  await handleRefresh()
})
</script>

<template>
  <DocAlert title="【营销】拼团活动" url="https://doc.iocoder.cn/mall/promotion-combination/" />

  <!-- 统计信息展示 -->
  <ElRow :gutter="12" class="mb-15px">
    <ElCol :span="6">
      <SummaryCard
        title="参与人数(个)"
        icon="fa:user-times"
        icon-color="text-[rgb(24_144_255)]"
        icon-bg-color="bg-[rgb(24_144_255/10%)]"
        :value="recordSummary.userCount"
      />
    </ElCol>
    <ElCol :span="6">
      <SummaryCard
        title="成团数量(个)"
        icon="fa:user-plus"
        icon-color="text-[rgb(162_119_255)]"
        icon-bg-color="bg-[rgb(162_119_255/10%)]"
        :value="recordSummary.successCount"
      />
    </ElCol>
    <ElCol :span="6">
      <SummaryCard
        title="虚拟成团(个)"
        icon="fa:user-plus"
        icon-color="text-[rgb(162_119_255)]"
        icon-bg-color="bg-[rgb(162_119_255/10%)]"
        :value="recordSummary.virtualGroupCount"
      />
    </ElCol>
  </ElRow>

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem label="拼团状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="全部">
          <ElOption
            v-for="(dict, index) in getIntDictOptions(
              DICT_TYPE.PROMOTION_COMBINATION_RECORD_STATUS
            )"
            :key="index"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="pageList">
      <ElTableColumn align="center" label="编号" prop="id" min-width="50" />
      <ElTableColumn align="center" label="头像" prop="avatar" min-width="80">
        <template #default="scope">
          <ElAvatar :src="scope.row.avatar" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="昵称" prop="nickname" min-width="100" />
      <ElTableColumn align="center" label="开团团长" prop="headNickname" min-width="100">
        <template #default="{ row }: { row: CombinationRecordPageItemRespVO }">
          {{ row.headNickname }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="开团时间"
        prop="startTime"
        width="180"
      />
      <ElTableColumn
        align="center"
        label="拼团商品"
        prop="type"
        show-overflow-tooltip
        min-width="300"
      >
        <template #default="{ row }">
          <ElImage
            :src="row.picUrl"
            class="mr-5px h-30px w-30px align-middle"
            @click="imagePreview(row.picUrl)"
          />
          <span class="align-middle">{{ row.spuName }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="几人团" prop="userSize" min-width="100" />
      <ElTableColumn align="center" label="参与人数" prop="userCount" min-width="100" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="参团时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="结束时间"
        prop="endTime"
        width="180"
      />
      <ElTableColumn align="center" label="拼团状态" prop="status" min-width="150">
        <template #default="scope">
          <DictTag
            :type="DICT_TYPE.PROMOTION_COMBINATION_RECORD_STATUS"
            :value="scope.row.status"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['promotion:combination-record:query']"
            link
            type="primary"
            @click="openRecordListDialog(scope.row)"
          >
            查看拼团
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

  <!-- 拼团成员弹窗 -->
  <CombinationRecordListDialog ref="combinationRecordListRef" />
</template>
