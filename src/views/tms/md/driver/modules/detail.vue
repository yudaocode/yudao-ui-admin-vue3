<!-- TMS 司机详情弹窗：可派结论、基本信息、证照、登录账号 -->
<script lang="ts" setup>
import type { TmsDriverRespVO } from '@/api/tms/md/driver'

import { getDriver } from '@/api/tms/md/driver'
import { DICT_TYPE, TmsCertOwnerTypeEnum, TmsPartyTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CertPanel } from '@/views/tms/md/cert/components'
import { PartyUserPanel } from '@/views/tms/md/party-user/components'

defineOptions({ name: 'TmsDriverDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsDriverRespVO>()

/** 打开弹窗，可指定默认页签 */
async function open(id: number, tab = 'basic') {
  dialogVisible.value = true
  activeTab.value = tab
  detailData.value = undefined
  loading.value = true
  try {
    await loadDetail(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加载司机 */
async function loadDetail(id: number) {
  const data = await getDriver(id)
  if (!data) {
    message.error('司机不存在')
    dialogVisible.value = false
    return
  }
  detailData.value = data
}

/** 证照或账号变更后刷新 */
async function handleChange() {
  await loadDetail(detailData.value!.id)
  emit('change')
}

/** 供父组件打开司机详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="detailData?.name || '司机详情'" width="960px">
    <div v-loading="loading">
      <template v-if="detailData">
        <ElAlert
          :closable="false"
          :description="detailData.reasons?.join('；')"
          :title="detailData.dispatchable ? '当前可派' : '当前禁派'"
          :type="
            !detailData.dispatchable ? 'error' : detailData.reasons?.length ? 'warning' : 'success'
          "
          class="!mb-12px"
          show-icon
        />
        <ElTabs v-model="activeTab">
          <ElTabPane label="基本信息" name="basic">
            <ElDescriptions :column="2" border>
              <ElDescriptionsItem label="姓名">{{ detailData.name }}</ElDescriptionsItem>
              <ElDescriptionsItem label="手机号">{{ detailData.mobile }}</ElDescriptionsItem>
              <ElDescriptionsItem label="身份证号">{{ detailData.idCardNo }}</ElDescriptionsItem>
              <ElDescriptionsItem label="准驾车型">{{ detailData.licenseType }}</ElDescriptionsItem>
              <ElDescriptionsItem label="归属">
                <DictTag :type="DICT_TYPE.TMS_OWNERSHIP_TYPE" :value="detailData.ownershipType" />
              </ElDescriptionsItem>
              <ElDescriptionsItem label="承运商">{{ detailData.carrierName }}</ElDescriptionsItem>
              <ElDescriptionsItem label="默认车辆">
                {{ detailData.defaultVehiclePlateNo }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="绑定账号">
                {{ detailData.accountUserName || '未开通' }}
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
          <ElTabPane v-if="checkPermi(['tms:cert:query'])" label="证照" name="cert">
            <CertPanel
              :owner-id="detailData.id"
              :owner-type="TmsCertOwnerTypeEnum.DRIVER"
              @change="handleChange"
            />
          </ElTabPane>
          <ElTabPane v-if="checkPermi(['tms:party-user:query'])" label="登录账号" name="account">
            <PartyUserPanel
              :party-id="detailData.id"
              :party-type="TmsPartyTypeEnum.DRIVER"
              @change="handleChange"
            />
          </ElTabPane>
        </ElTabs>
      </template>
    </div>
  </Dialog>
</template>
