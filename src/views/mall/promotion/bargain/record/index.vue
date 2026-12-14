<!-- 砍价记录列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type {
  BargainRecordPageItemRespVO,
  BargainRecordPageReqVO
} from '@/api/mall/promotion/bargain/bargain-record'

import { getBargainRecordPage } from '@/api/mall/promotion/bargain/bargain-record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

import BargainRecordListDialog from './modules/list-dialog.vue'

defineOptions({ name: 'PromotionBargainRecord' })

const loading = ref(true)
const total = ref(0)
const list = ref<BargainRecordPageItemRespVO[]>([])
const queryParams = reactive<BargainRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  status: undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const recordListDialogRef = ref<InstanceType<typeof BargainRecordListDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBargainRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 查看砍价助力列表 */
function openRecordListDialog(id?: number) {
  recordListDialogRef.value?.open(id)
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <DocAlert title="【营销】砍价活动" url="https://doc.iocoder.cn/mall/promotion-bargain/" />

  <ContentWrap>
    <!-- 搜索 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="砍价状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择砍价状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.PROMOTION_BARGAIN_RECORD_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" min-width="50" prop="id" />
      <el-table-column label="发起用户" min-width="120">
        <template #default="scope">
          <el-image
            :src="scope.row.avatar"
            class="h-20px w-20px"
            :preview-src-list="[scope.row.avatar]"
            preview-teleported
          />
          {{ scope.row.nickname }}
        </template>
      </el-table-column>
      <el-table-column
        label="发起时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="砍价活动" min-width="150" prop="activity.name" />
      <el-table-column
        label="最低价"
        min-width="100"
        prop="activity.bargainMinPrice"
        :formatter="fenToYuanFormatter"
      />
      <el-table-column
        label="当前价"
        min-width="100"
        prop="bargainPrice"
        :formatter="fenToYuanFormatter"
      />
      <el-table-column label="总砍价次数" min-width="100" prop="activity.helpMaxCount" />
      <el-table-column label="剩余砍价次数" min-width="100" prop="helpCount" />
      <el-table-column label="砍价状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_BARGAIN_RECORD_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="结束时间"
        align="center"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="订单编号" align="center" prop="orderId" />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openRecordListDialog(scope.row.id)"
            v-hasPermi="['promotion:bargain-help:query']"
          >
            助力
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 助力列表弹窗 -->
  <BargainRecordListDialog ref="recordListDialogRef" />
</template>
