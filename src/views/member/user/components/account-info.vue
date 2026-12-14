<script lang="ts" setup>
import type { MemberUserRespVO } from '@/api/member/user'
import type { PayWalletRespVO } from '@/api/pay/wallet/balance'

import { DescriptionsItemLabel } from '@/components/descriptions'
import { formatFenToYuan } from '@/utils'

withDefaults(defineProps<{ user: MemberUserRespVO; wallet: PayWalletRespVO; column?: number }>(), {
  column: 2
})
</script>

<template>
  <el-descriptions :class="{ 'kefu-descriptions': column === 1 }" :column="column">
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="svg-icon:member_level" label=" 等级 " />
      </template>
      {{ user.levelName || '无' }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="ep:suitcase" label=" 成长值 " />
      </template>
      {{ user.experience || 0 }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="ep:coin" label=" 当前积分 " />
      </template>
      {{ user.point || 0 }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="ep:coin" label=" 总积分 " />
      </template>
      {{ user.totalPoint || 0 }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="svg-icon:member_balance" label=" 当前余额 " />
      </template>
      {{ formatFenToYuan(wallet.balance || 0) }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="svg-icon:member_expenditure_balance" label=" 支出金额 " />
      </template>
      {{ formatFenToYuan(wallet.totalExpense || 0) }}
    </el-descriptions-item>
    <el-descriptions-item>
      <template #label>
        <DescriptionsItemLabel icon="svg-icon:member_recharge_balance" label=" 充值金额 " />
      </template>
      {{ formatFenToYuan(wallet.totalRecharge || 0) }}
    </el-descriptions-item>
  </el-descriptions>
</template>

<style lang="scss" scoped>
.cell-item {
  display: inline;
}

.cell-item::after {
  content: ':';
}

.kefu-descriptions {
  ::v-deep(.el-descriptions__cell) {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .el-descriptions__label {
      display: block;
      width: 120px;
      text-align: left;
    }

    .el-descriptions__content {
      flex: 1;
      text-align: end;
    }
  }
}
</style>
