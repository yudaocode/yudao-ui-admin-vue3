<!-- 公文收文详情页 -->
<script setup lang="ts">
import type { OaOfficialDocReceiveRespVO } from '@/api/oa/officialdoc/receive'

import { parseId } from '@/utils'

import { getOfficialDocReceive } from '@/api/oa/officialdoc/receive'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { FilePreview } from '@/components/file-preview'

import OaOfficialDocSendDetail from '../../send/oa-official-doc-send-detail.vue'

defineOptions({ name: 'OaOfficialDocReceiveBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const route = useRoute() // 路由参数
const loading = ref(false) // 详情加载状态
const detail = ref<Partial<OaOfficialDocReceiveRespVO>>({}) // 公文详情

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.query.id)
  if (!id) {
    return
  }
  loading.value = true
  try {
    detail.value = await getOfficialDocReceive(id)
  } finally {
    loading.value = false
  }
}

const sendDetailRef = ref<InstanceType<typeof OaOfficialDocSendDetail>>() // 关联发文详情 Ref
/** 查看关联发文 */
function openSendDetail() {
  if (!detail.value.sendId) {
    return
  }
  sendDetailRef.value?.open(detail.value.sendId)
}

watch(
  () => props.id || route.query.id,
  () => {
    getInfo()
  },
  { immediate: true }
)
</script>

<template>
  <div v-loading="loading">
    <!-- 公文信息 -->
    <ElDescriptions :column="2" border>
      <ElDescriptionsItem label="收文类型">
        <DictTag :type="DICT_TYPE.OA_OFFICIAL_DOC_RECEIVE_TYPE" :value="detail.receiveType ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="收文时间">
        {{ detail.receiveTime ? formatDateTime(detail.receiveTime) : '' }}
      </ElDescriptionsItem>
      <!-- 关联发文信息 -->
      <template v-if="detail.sendId">
        <ElDescriptionsItem label="发文单位">{{ detail.sendDeptName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="发文日期">
          {{ detail.issueTime ? formatDate(detail.issueTime, 'YYYY-MM-DD') : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="签发人">{{ detail.signerName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="公开类别">
          <DictTag
            :type="DICT_TYPE.OA_OFFICIAL_DOC_PUBLIC_CATEGORY"
            :value="detail.disclosureType ?? ''"
          />
        </ElDescriptionsItem>
      </template>
      <ElDescriptionsItem label="领导批示">{{ detail.instruction }}</ElDescriptionsItem>
      <ElDescriptionsItem label="办理结果">{{ detail.result }}</ElDescriptionsItem>
      <ElDescriptionsItem label="办理期限">
        {{ detail.deadlineTime ? formatDateTime(detail.deadlineTime) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="内容摘要">{{ detail.summary }}</ElDescriptionsItem>
      <ElDescriptionsItem label="备注">{{ detail.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="单据编号">{{ detail.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="公文标题">{{ detail.title }}</ElDescriptionsItem>
      <ElDescriptionsItem label="来文字号">{{ detail.documentNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="密级">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_SECRET_LEVEL"
          :value="detail.secrecyLevel ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="紧急程度">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_URGENCY_LEVEL"
          :value="detail.urgencyLevel ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="收文部门">{{ detail.receiveDeptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="主办人">{{ detail.handlerName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="审批状态">
        <ElTag v-if="detail.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </ElTag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detail.status ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="办理状态">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_HANDLE_STATUS"
          :value="detail.handleStatus ?? ''"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ detail.createTime ? formatDateTime(detail.createTime) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="附件" :span="2">
        <FileUpload :model-value="detail.fileUrls || []" disabled :show-description="false" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="正式公文" :span="2">
        <FileUpload :model-value="detail.formalFileUrl || ''" disabled :show-description="false" />
      </ElDescriptionsItem>
      <ElDescriptionsItem v-if="detail.sendId" label="关联发文" :span="2">
        <ElButton type="primary" link @click="openSendDetail">查看关联发文</ElButton>
      </ElDescriptionsItem>
    </ElDescriptions>

    <!-- 正式公文预览 -->
    <FilePreview
      v-if="detail.formalFileUrl"
      class="mt-16px"
      :url="detail.formalFileUrl"
      downloadable
    />
    <!-- 关联发文详情弹窗 -->
    <OaOfficialDocSendDetail ref="sendDetailRef" />
  </div>
</template>
