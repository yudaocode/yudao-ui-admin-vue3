<!-- 待办事项页 -->
<script lang="ts" setup>
import { getFollowClueCount } from '@/api/crm/clue'
import { getAuditContractCount, getRemindContractCount } from '@/api/crm/contract'
import {
  getFollowCustomerCount,
  getPutPoolRemindCustomerCount,
  getTodayContactCustomerCount
} from '@/api/crm/customer'
import { getAuditReceivableCount } from '@/api/crm/receivable'
import { getReceivablePlanRemindCount } from '@/api/crm/receivable/plan'

import ClueFollowList from './modules/clue-follow-list.vue'
import ContractAuditList from './modules/contract-audit-list.vue'
import ContractRemindList from './modules/contract-remind-list.vue'
import CustomerFollowList from './modules/customer-follow-list.vue'
import CustomerPutPoolRemindList from './modules/customer-put-pool-remind-list.vue'
import CustomerTodayContactList from './modules/customer-today-contact-list.vue'
import ReceivableAuditList from './modules/receivable-audit-list.vue'
import ReceivablePlanRemindList from './modules/receivable-plan-remind-list.vue'

defineOptions({ name: 'CrmBacklog' })

const leftMenu = ref('customerTodayContact') // 当前选中的待办菜单

const clueFollowCount = ref(0)
const customerFollowCount = ref(0)
const customerPutPoolRemindCount = ref(0)
const customerTodayContactCount = ref(0)
const contractAuditCount = ref(0)
const contractRemindCount = ref(0)
const receivableAuditCount = ref(0)
const receivablePlanRemindCount = ref(0)

const leftSides = ref([
  {
    name: '今日需联系客户',
    menu: 'customerTodayContact',
    count: customerTodayContactCount
  },
  {
    name: '分配给我的线索',
    menu: 'clueFollow',
    count: clueFollowCount
  },
  {
    name: '分配给我的客户',
    menu: 'customerFollow',
    count: customerFollowCount
  },
  {
    name: '待进入公海的客户',
    menu: 'customerPutPoolRemind',
    count: customerPutPoolRemindCount
  },
  {
    name: '待审核合同',
    menu: 'contractAudit',
    count: contractAuditCount
  },
  {
    name: '待审核回款',
    menu: 'receivableAudit',
    count: receivableAuditCount
  },
  {
    name: '待回款提醒',
    menu: 'receivablePlanRemind',
    count: receivablePlanRemindCount
  },
  {
    name: '即将到期的合同',
    menu: 'contractRemind',
    count: contractRemindCount
  }
])

/** 切换待办菜单 */
function handleSideClick(item: { menu: string }) {
  leftMenu.value = item.menu
}

/** 加载各类待办数量 */
function getCount() {
  getTodayContactCustomerCount().then((count) => (customerTodayContactCount.value = count))
  getPutPoolRemindCustomerCount().then((count) => (customerPutPoolRemindCount.value = count))
  getFollowCustomerCount().then((count) => (customerFollowCount.value = count))
  getFollowClueCount().then((count) => (clueFollowCount.value = count))
  getAuditContractCount().then((count) => (contractAuditCount.value = count))
  getRemindContractCount().then((count) => (contractRemindCount.value = count))
  getAuditReceivableCount().then((count) => (receivableAuditCount.value = count))
  getReceivablePlanRemindCount().then((count) => (receivablePlanRemindCount.value = count))
}

/** 激活 */
onActivated(async () => {
  getCount()
})

/** 初始化 */
onMounted(async () => {
  getCount()
})
</script>

<template>
  <DocAlert title="【通用】跟进记录、待办事项" url="https://doc.iocoder.cn/crm/follow-up/" />

  <el-row :gutter="20">
    <el-col :span="4" class="min-w-[200px]">
      <div class="side-item-list">
        <div
          v-for="(item, index) in leftSides"
          :key="index"
          :class="leftMenu == item.menu ? 'side-item-select' : 'side-item-default'"
          class="side-item"
          @click="handleSideClick(item)"
        >
          {{ item.name }}
          <el-badge v-if="item.count > 0" :max="99" :value="item.count" />
        </div>
      </div>
    </el-col>
    <el-col :span="20" :xs="24">
      <CustomerTodayContactList v-if="leftMenu === 'customerTodayContact'" />
      <ClueFollowList v-if="leftMenu === 'clueFollow'" />
      <ContractAuditList v-if="leftMenu === 'contractAudit'" />
      <ReceivableAuditList v-if="leftMenu === 'receivableAudit'" />
      <ContractRemindList v-if="leftMenu === 'contractRemind'" />
      <CustomerFollowList v-if="leftMenu === 'customerFollow'" />
      <CustomerPutPoolRemindList v-if="leftMenu === 'customerPutPoolRemind'" />
      <ReceivablePlanRemindList v-if="leftMenu === 'receivablePlanRemind'" />
    </el-col>
  </el-row>
</template>

<style lang="scss" scoped>
.side-item-list {
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  font-size: 14px;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 5px;

  .side-item {
    position: relative;
    height: 50px;
    padding: 0 20px;
    line-height: 50px;
    cursor: pointer;
  }
}

.side-item-default {
  color: var(--el-text-color-primary);
  border-right: 2px solid transparent;
}

.side-item-select {
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
  border-right: 2px solid var(--el-color-primary);
}

.el-badge :deep(.el-badge__content) {
  top: 0;
  border: none;
}

.el-badge {
  position: absolute;
  top: 0;
  right: 15px;
}
</style>
