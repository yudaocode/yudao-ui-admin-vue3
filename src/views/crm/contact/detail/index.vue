<!-- 联系人详情页 -->
<script lang="ts" setup>
import type { CrmContactRespVO } from '@/api/crm/contact'
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'

import { getContact } from '@/api/crm/contact'
import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { BusinessList } from '@/views/crm/business/components'
import { FollowUpList } from '@/views/crm/followup/components'
import { CrmTransferForm, PermissionList } from '@/views/crm/permission/components'

import { ContactForm } from '../components'
import ContactDetailsHeader from './modules/header.vue'
import ContactDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmContactDetail' })

const message = useMessage()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()
const { params } = useRoute()

const contactId = ref(0)
const loading = ref(true)
const detailData = ref<CrmContactRespVO>({} as CrmContactRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>()
const formRef = ref<InstanceType<typeof ContactForm>>()
const transferFormRef = ref<InstanceType<typeof CrmTransferForm>>()

/** 加载联系人详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getContact(contactId.value)
    await getOperateLog(contactId.value)
  } finally {
    loading.value = false
  }
}

/** 加载操作日志 */
async function getOperateLog(contactId: number) {
  if (!contactId) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_CONTACT,
    bizId: contactId
  })
  logList.value = data.list
}

/** 编辑联系人 */
function handleEdit() {
  formRef.value?.open(detailData.value.id)
}

/** 转移联系人 */
function handleTransfer() {
  transferFormRef.value?.open(detailData.value.id)
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(async () => {
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，联系人不能为空！')
    handleClose()
    return
  }
  contactId.value = id
  await getDetail()
})
</script>

<template>
  <ContactDetailsHeader v-loading="loading" :contact="detailData">
    <ElButton
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:contact:update']"
      @click="handleEdit"
    >
      编辑
    </ElButton>
    <ElButton
      v-if="permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:contact:update']"
      type="primary"
      @click="handleTransfer"
    >
      转移
    </ElButton>
  </ContactDetailsHeader>
  <ElCol>
    <ElTabs>
      <ElTabPane label="跟进记录">
        <FollowUpList :biz-id="contactId" :biz-type="BizTypeEnum.CRM_CONTACT" />
      </ElTabPane>
      <ElTabPane label="详细资料">
        <ContactDetailsInfo :contact="detailData" />
      </ElTabPane>
      <ElTabPane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </ElTabPane>
      <ElTabPane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CONTACT"
          :show-action="true"
          @quit-team="handleClose"
        />
      </ElTabPane>
      <ElTabPane label="商机" lazy>
        <BusinessList
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CONTACT"
          :contact-id="detailData.id"
          :customer-id="detailData.customerId"
        />
      </ElTabPane>
    </ElTabs>
  </ElCol>
  <!-- 表单弹窗 -->
  <ContactForm ref="formRef" @success="getDetail" />
  <CrmTransferForm
    ref="transferFormRef"
    :biz-type="BizTypeEnum.CRM_CONTACT"
    @success="handleClose"
  />
</template>
