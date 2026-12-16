<script lang="ts" setup>
import type { CouponTemplatePageReqVO } from '@/api/mall/promotion/coupon/coupon-template'
import type { FormInstance } from 'element-plus'

import { sendCoupon } from '@/api/mall/promotion/coupon/coupon'
import { getCouponTemplatePage } from '@/api/mall/promotion/coupon/coupon-template'
import { CouponTemplateTakeTypeEnum } from '@/utils/constants'
import {
  discountFormat,
  remainedCountFormat,
  usePriceFormat,
  validityTypeFormat
} from '@/views/mall/utils'

defineOptions({ name: 'PromotionCouponSendForm' })

const message = useMessage()

const total = ref(0)
const list = ref<any[]>([])
const loading = ref(false)
const sendLoading = ref(false)
const dialogVisible = ref(false)
const queryParams = ref<CouponTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  canTakeTypes: [CouponTemplateTakeTypeEnum.ADMIN.type]
})
const queryFormRef = ref<FormInstance>()
let userIds: number[] = [] // 领取人的编号列表

/** 打开弹窗 */
function open(ids: number[]) {
  userIds = ids
  // 打开时重置查询，防止发送列表剩余数量未更新的问题
  handleReset()

  dialogVisible.value = true
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCouponTemplatePage(queryParams.value)
    list.value = data.list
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

/** 发送优惠券 */
async function handleSendCoupon(templateId: number) {
  try {
    sendLoading.value = true
    await sendCoupon({ templateId, userIds })
    // 提示
    message.success('发送成功')
    dialogVisible.value = false
  } finally {
    sendLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :appendToBody="true" title="发送优惠券" width="70%">
    <!-- 搜索 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="82px"
    >
      <el-form-item label="优惠券名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          placeholder="请输入优惠劵名"
          clearable
          @keyup="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" show-overflow-tooltip>
      <el-table-column align="center" label="优惠券名称" prop="name" min-width="60" />
      <el-table-column
        label="优惠金额 / 折扣"
        align="center"
        prop="discount"
        :formatter="discountFormat"
        min-width="60"
      />
      <el-table-column
        align="center"
        label="最低消费"
        prop="usePrice"
        min-width="60"
        :formatter="usePriceFormat"
      />
      <el-table-column
        align="center"
        label="有效期限"
        prop="validityType"
        min-width="140"
        :formatter="validityTypeFormat"
      />
      <el-table-column
        align="center"
        label="剩余数量"
        min-width="60"
        :formatter="remainedCountFormat"
      />
      <el-table-column label="操作" align="center" min-width="60px" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            :disabled="sendLoading"
            :loading="sendLoading"
            @click="handleSendCoupon(scope.row.id)"
            v-hasPermi="['promotion:coupon:send']"
          >
            发送
          </el-button>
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
    <div class="clear-both"></div>
  </Dialog>
</template>
