<!-- TMS 货主详情弹窗：基本信息、常用地址、协同账号 -->
<script lang="ts" setup>
import type { TmsCustomerRespVO } from '@/api/tms/md/customer'
import type { TmsCustomerAddressRespVO } from '@/api/tms/md/customer/address'

import { getCustomer } from '@/api/tms/md/customer'
import { deleteCustomerAddress, getCustomerAddressList } from '@/api/tms/md/customer/address'
import { DICT_TYPE, TmsPartyTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { PartyUserPanel } from '@/views/tms/md/party-user/components'

import AddressForm from './address-form.vue'

defineOptions({ name: 'TmsCustomerDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsCustomerRespVO>()
const addressList = ref<TmsCustomerAddressRespVO[]>([])
const addressLoaded = ref(false)
const addressLoading = ref(false)
const creditLimitText = computed(() => {
  const creditLimit = detailData.value?.creditLimit
  return creditLimit == null ? '不控制' : formatFenToYuan(creditLimit)
})
const addressFormRef = ref<InstanceType<typeof AddressForm>>()

/** 打开弹窗，可指定默认页签 */
async function open(id: number, tab = 'basic') {
  dialogVisible.value = true
  activeTab.value = tab === 'account' && !checkPermi(['tms:party-user:query']) ? 'basic' : tab
  detailData.value = undefined
  addressList.value = []
  addressLoaded.value = false
  loading.value = true
  try {
    const data = await getCustomer(id)
    if (!data) {
      message.error('货主不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
    if (activeTab.value === 'address') {
      await loadAddressList()
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加载常用地址 */
async function loadAddressList() {
  addressLoading.value = true
  try {
    addressList.value = await getCustomerAddressList(detailData.value!.id)
    addressLoaded.value = true
  } finally {
    addressLoading.value = false
  }
}

/** 新增或编辑常用地址 */
function handleAddressForm(row?: TmsCustomerAddressRespVO) {
  return addressFormRef.value?.open(row)
}

/** 切到常用地址页签时按需加载 */
watch(activeTab, (tab) => {
  if (tab === 'address' && detailData.value && !addressLoaded.value) {
    loadAddressList()
  }
})

/** 删除常用地址 */
async function handleDeleteAddress(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCustomerAddress(id)
  message.success('删除成功')
  await loadAddressList()
}

/** 供父组件打开货主详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="detailData?.name || '货主详情'" width="960px">
    <div v-loading="loading">
      <ElTabs v-if="detailData" v-model="activeTab">
        <ElTabPane label="基本信息" name="basic">
          <ElDescriptions :column="2" border>
            <ElDescriptionsItem label="货主编码">{{ detailData.code }}</ElDescriptionsItem>
            <ElDescriptionsItem label="简称">{{ detailData.shortName }}</ElDescriptionsItem>
            <ElDescriptionsItem label="税号">{{ detailData.taxNo }}</ElDescriptionsItem>
            <ElDescriptionsItem label="联系人">{{ detailData.contactName }}</ElDescriptionsItem>
            <ElDescriptionsItem label="联系手机">{{ detailData.contactMobile }}</ElDescriptionsItem>
            <ElDescriptionsItem label="业务员">
              {{ detailData.principalUserName }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="结算方式">
              <DictTag
                :type="DICT_TYPE.TMS_SETTLEMENT_METHOD"
                :value="detailData.settlementMethod"
              />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="账期天数">
              {{ detailData.accountPeriodDays ? `${detailData.accountPeriodDays} 天` : '' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="授信额度(元)">
              {{ creditLimitText }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="状态">
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
            </ElDescriptionsItem>
            <ElDescriptionsItem label="创建时间">
              {{ formatDateTime(detailData.createTime) }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
          </ElDescriptions>
        </ElTabPane>
        <ElTabPane
          :label="addressLoaded ? `常用地址（${addressList.length}）` : '常用地址'"
          name="address"
        >
          <div class="mb-12px flex items-center justify-between">
            <span class="text-12px text-gray-500">
              修改或删除地址不影响已创建的订单，订单保存的是下单时的地址快照
            </span>
            <ElButton
              v-hasPermi="['tms:customer:update']"
              plain
              type="primary"
              @click="handleAddressForm()"
            >
              <Icon class="mr-5px" icon="ep:plus" />
              新增地址
            </ElButton>
          </div>
          <ElTable v-loading="addressLoading" :data="addressList" border>
            <ElTableColumn align="center" label="类型" width="130">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_CUSTOMER_ADDRESS_TYPE" :value="row.addressType" />
                <ElTag v-if="row.defaultStatus" class="ml-4px" type="danger">默认</ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="装卸点" prop="siteName" min-width="120" />
            <ElTableColumn align="center" label="联系人" prop="contactName" width="90" />
            <ElTableColumn align="center" label="联系手机" prop="contactMobile" width="130" />
            <ElTableColumn align="center" label="所在地区" prop="areaName" min-width="150" />
            <ElTableColumn align="center" label="详细地址" prop="address" min-width="180" />
            <ElTableColumn align="center" label="操作" width="120">
              <template #default="{ row }">
                <ElButton
                  v-hasPermi="['tms:customer:update']"
                  link
                  type="primary"
                  @click="handleAddressForm(row)"
                >
                  编辑
                </ElButton>
                <ElButton
                  v-hasPermi="['tms:customer:update']"
                  link
                  type="danger"
                  @click="handleDeleteAddress(row.id)"
                >
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
          <!-- 地址表单 -->
          <AddressForm
            ref="addressFormRef"
            :customer-id="detailData.id"
            @success="loadAddressList"
          />
        </ElTabPane>
        <ElTabPane v-if="checkPermi(['tms:party-user:query'])" label="协同账号" name="account">
          <PartyUserPanel
            :party-id="detailData.id"
            :party-type="TmsPartyTypeEnum.CUSTOMER"
            @change="emit('change')"
          />
        </ElTabPane>
      </ElTabs>
    </div>
  </Dialog>
</template>
