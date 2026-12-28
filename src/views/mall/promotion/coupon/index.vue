<!-- 优惠券列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { CouponPageItemRespVO } from '@/api/mall/promotion/coupon/coupon'

import { deleteCoupon, getCouponPage } from '@/api/mall/promotion/coupon/coupon'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { discountFormat } from '@/views/mall/utils'

defineOptions({ name: 'PromotionCoupon' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<CouponPageItemRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  createTime: [],
  status: undefined,
  nickname: undefined
})
const queryFormRef = ref<FormInstance>()

const activeTab = ref('all') // Tab 筛选
const statusTabs = reactive([
  {
    label: '全部',
    value: 'all'
  }
])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCouponPage(queryParams)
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

/** 回收优惠券 */
async function handleDelete(id: number) {
  try {
    await message.confirm(
      '回收将会收回会员领取的待使用的优惠券，已使用的将无法回收，确定要回收所选优惠券吗？'
    )
  } catch {
    return
  }
  // 发起删除
  await deleteCoupon(id)
  message.notifySuccess('回收成功')
  // 刷新列表
  await handleRefresh()
}

/** 切换状态页签 */
function onTabChange(tabName) {
  queryParams.status = tabName === 'all' ? undefined : tabName
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
  // 设置 statuses 过滤
  for (const dict of getIntDictOptions(DICT_TYPE.PROMOTION_COUPON_STATUS)) {
    statusTabs.push({
      label: dict.label,
      value: String(dict.value)
    })
  }
})
</script>

<template>
  <DocAlert title="【营销】优惠劵" url="https://doc.iocoder.cn/mall/promotion-coupon/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="会员昵称" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          class="!w-240px"
          placeholder="请输入会员昵称"
          clearable
          @keyup="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="领取时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"> <Icon icon="ep:search" class="mr-5px" />搜索 </ElButton>
        <ElButton @click="handleReset"> <Icon icon="ep:refresh" class="mr-5px" />重置 </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <!-- Tab 选项：真正的内容在 Lab -->
    <ElTabs v-model="activeTab" type="card" @tab-change="onTabChange">
      <ElTabPane v-for="tab in statusTabs" :key="tab.value" :label="tab.label" :name="tab.value" />
    </ElTabs>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="会员昵称" align="center" min-width="100" prop="nickname" />
      <ElTableColumn label="优惠券名称" align="center" min-width="140" prop="name" />
      <ElTableColumn label="类型" align="center" prop="discountType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="scope.row.productScope" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="优惠" min-width="100" prop="discount">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="scope.row.discountType" />
          {{ discountFormat(scope.row) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="领取方式" align="center" prop="takeType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_COUPON_TAKE_TYPE" :value="scope.row.takeType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_COUPON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="领取时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="使用时间"
        align="center"
        prop="useTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <ElButton
            v-hasPermi="['promotion:coupon:delete']"
            type="danger"
            link
            @click="handleDelete(scope.row.id)"
          >
            回收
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
</template>
