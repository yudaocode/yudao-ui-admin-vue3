<!-- 会员详情页 -->
<script lang="ts" setup>
import type { MemberUserRespVO } from '@/api/member/user'
import type { PayWalletRespVO } from '@/api/pay/wallet/balance'

import { ElMessage } from 'element-plus'

import { getUser } from '@/api/member/user'
import { getWallet } from '@/api/pay/wallet/balance'
import { CardTitle } from '@/components/card'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'

import { UserAccountInfo, UserBasicInfo, UserForm } from '../components'
import UserAddressList from './modules/address-list.vue'
import UserAfterSaleList from './modules/after-sale-list.vue'
import UserBalanceList from './modules/balance-list.vue'
import UserBrokerageList from './modules/brokerage-list.vue'
import UserCouponList from './modules/coupon-list.vue'
import UserExperienceRecordList from './modules/experience-record-list.vue'
import UserFavoriteList from './modules/favorite-list.vue'
import UserOrderList from './modules/order-list.vue'
import UserPointList from './modules/point-list.vue'
import UserSignList from './modules/sign-list.vue'

defineOptions({ name: 'MemberUserDetail' })

const { currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const route = useRoute()
const id = parseId(route.params.id) as number

const WALLET_INIT_DATA = {
  balance: 0,
  totalExpense: 0,
  totalRecharge: 0
} as PayWalletRespVO

const loading = ref(true)
const detailData = ref<MemberUserRespVO>({} as MemberUserRespVO)
const wallet = ref<PayWalletRespVO>(WALLET_INIT_DATA)
const formRef = ref<InstanceType<typeof UserForm>>()

/** 加载会员详情 */
async function getDetail() {
  loading.value = true
  try {
    const data = await getUser(id)
    if (!data) {
      ElMessage.warning('会员用户不存在')
      delView(unref(currentRoute))
      return
    }
    detailData.value = data
  } finally {
    loading.value = false
  }
}

/** 加载会员钱包 */
async function getUserWallet() {
  if (!id) {
    wallet.value = WALLET_INIT_DATA
    return
  }
  wallet.value = (await getWallet({ userId: id })) || WALLET_INIT_DATA
}

/** 编辑会员 */
function handleForm() {
  return formRef.value?.open(id)
}

/** 初始化 */
onMounted(() => {
  if (!id) {
    ElMessage.warning('参数错误，会员编号不能为空！')
    delView(unref(currentRoute))
    return
  }
  getDetail()
  getUserWallet()
})
</script>

<template>
  <div v-loading="loading">
    <el-row :gutter="10">
      <!-- 左上角：基本信息 -->
      <el-col :span="14" class="detail-info-item">
        <UserBasicInfo :user="detailData">
          <template #header>
            <div class="card-header">
              <CardTitle title="基本信息" />
              <el-button size="small" text type="primary" @click="handleForm()">编辑</el-button>
            </div>
          </template>
        </UserBasicInfo>
      </el-col>
      <!-- 右上角：账户信息 -->
      <el-col :span="10" class="detail-info-item">
        <el-card class="h-full" shadow="never">
          <template #header>
            <CardTitle title="账户信息" />
          </template>
          <UserAccountInfo :user="detailData" :wallet="wallet" />
        </el-card>
      </el-col>
      <!-- 下边：账户明细 -->
      <!-- TODO 芋艿：【订单管理】【售后管理】【收藏记录】-->
      <el-card header="账户明细" shadow="never" style="width: 100%; margin-top: 20px">
        <template #header>
          <CardTitle title="账户明细" />
        </template>
        <el-tabs>
          <el-tab-pane label="积分">
            <UserPointList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="签到" lazy>
            <UserSignList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="成长值" lazy>
            <UserExperienceRecordList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="余额" lazy>
            <UserBalanceList v-if="wallet.id" :wallet-id="wallet.id" />
          </el-tab-pane>
          <el-tab-pane label="收货地址" lazy>
            <UserAddressList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="订单管理" lazy>
            <UserOrderList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="售后管理" lazy>
            <UserAfterSaleList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="收藏记录" lazy>
            <UserFavoriteList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="优惠劵" lazy>
            <UserCouponList :user-id="id" />
          </el-tab-pane>
          <el-tab-pane label="推广用户" lazy>
            <UserBrokerageList :bind-user-id="id" />
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </el-row>
  </div>

  <!-- 表单弹窗 -->
  <UserForm ref="formRef" @success="getDetail" />
</template>

<style lang="css" scoped>
.detail-info-item:first-child {
  padding-left: 0 !important;
}

/* first-child 不生效有没有大佬给看下q.q */
.detail-info-item:nth-child(2) {
  padding-right: 0 !important;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
