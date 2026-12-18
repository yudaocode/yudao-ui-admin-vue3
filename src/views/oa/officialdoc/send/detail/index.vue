<!-- 公文发文详情页 -->
<script setup lang="ts">
import type { OaOfficialDocSendRespVO } from '@/api/oa/officialdoc/send'
import type { OaOfficialDocTemplateRespVO } from '@/api/oa/officialdoc/template'

import { parseId } from '@/utils'
import { useUserStore } from '@/store/modules/user'
import { getSend } from '@/api/oa/officialdoc/send'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getTemplate } from '@/api/oa/officialdoc/template'

import OaOfficialDocSendForm from '../oa-official-doc-send-form.vue'
import { OaOfficialDocPreview } from '../../components'

defineOptions({ name: 'OaOfficialDocSendBusinessDetail' })

const props = defineProps<{ id?: number | string }>()
const userStore = useUserStore()
const formRef = ref<InstanceType<typeof OaOfficialDocSendForm>>()
const route = useRoute()
const loading = ref(false)
const detail = ref<OaOfficialDocSendRespVO>({})
const template = ref<OaOfficialDocTemplateRespVO>() // 套红模板

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.query.id)
  if (!id) {
    return
  }
  loading.value = true
  try {
    detail.value = await getSend(id)
    template.value = detail.value.templateId
      ? await getTemplate(detail.value.templateId)
      : undefined
  } finally {
    loading.value = false
  }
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
    <el-button
      v-if="
        detail.status === BpmProcessInstanceStatus.NOT_START &&
        detail.creator === String(userStore.getUser.id)
      "
      v-hasPermi="['oa:officialdoc-send:update']"
      class="mb-16px"
      type="primary"
      @click="formRef?.open(detail.id)"
    >
      编辑公文
    </el-button>
    <el-descriptions :column="2" border>
      <el-descriptions-item label="公文标题">{{ detail.title }}</el-descriptions-item>
      <el-descriptions-item label="字号">{{ detail.noPrefix }}</el-descriptions-item>
      <el-descriptions-item label="年份">{{ detail.year }}</el-descriptions-item>
      <el-descriptions-item label="第几号文">{{ detail.sequence }}</el-descriptions-item>
      <el-descriptions-item label="密级">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_SECRET_LEVEL"
          :value="detail.secrecyLevel ?? ''"
        />
      </el-descriptions-item>
      <el-descriptions-item label="紧急程度">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_URGENCY_LEVEL"
          :value="detail.urgencyLevel ?? ''"
        />
      </el-descriptions-item>
      <el-descriptions-item label="公开类别">
        <DictTag
          :type="DICT_TYPE.OA_OFFICIAL_DOC_PUBLIC_CATEGORY"
          :value="detail.disclosureType ?? ''"
        />
      </el-descriptions-item>
      <el-descriptions-item label="发文日期">
        {{ detail.issueTime ? formatDateTime(detail.issueTime) : '' }}
      </el-descriptions-item>
      <el-descriptions-item label="附注">{{ detail.remark }}</el-descriptions-item>
      <el-descriptions-item label="单据编号">{{ detail.no }}</el-descriptions-item>
      <el-descriptions-item label="公文文号">{{ detail.documentNo }}</el-descriptions-item>
      <el-descriptions-item label="签发人">{{ detail.signerName }}</el-descriptions-item>
      <el-descriptions-item label="发文部门">{{ detail.sendDeptName }}</el-descriptions-item>
      <el-descriptions-item label="主送部门">
        {{ detail.mainDeptNames?.join('、') }}
      </el-descriptions-item>
      <el-descriptions-item label="抄送部门">
        {{ detail.copyDeptNames?.join('、') }}
      </el-descriptions-item>
      <el-descriptions-item label="审批状态">
        <el-tag v-if="detail.status === BpmProcessInstanceStatus.NOT_START" type="info">
          未提交
        </el-tag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detail.status ?? ''"
        />
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ detail.createTime ? formatDateTime(detail.createTime) : '' }}
      </el-descriptions-item>
      <el-descriptions-item label="附件" :span="2">
        <FileUpload :model-value="detail.fileUrls || []" disabled :show-description="false" />
      </el-descriptions-item>
      <el-descriptions-item label="正式公文" :span="2">
        <FileUpload :model-value="detail.formalFileUrl || ''" disabled :show-description="false" />
      </el-descriptions-item>
    </el-descriptions>
    <OaOfficialDocPreview v-if="detail.id" :document="detail" :template="template" />
  </div>
  <OaOfficialDocSendForm ref="formRef" @success="getInfo" />
</template>
