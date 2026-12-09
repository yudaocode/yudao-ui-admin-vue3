<!-- 跟进记录列表：嵌在各业务详情页的跟进记录页签 -->
<script lang="ts" setup>
import type { CrmFollowUpRecordPageReqVO, CrmFollowUpRecordRespVO } from '@/api/crm/followup'

import { deleteFollowUpRecord, getFollowUpRecordPage } from '@/api/crm/followup'
import { BizTypeEnum } from '@/api/crm/permission'
import { DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'

import FollowUpRecordForm from './form.vue'

defineOptions({ name: 'FollowUpRecord' })

const props = defineProps<{
  bizType: number // 业务类型，参见 BizTypeEnum
  bizId: number // 业务编号
}>()

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const list = ref<CrmFollowUpRecordRespVO[]>([])
const total = ref(0)
const queryParams = reactive<CrmFollowUpRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bizType: 0,
  bizId: 0
})
const formRef = ref<InstanceType<typeof FollowUpRecordForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFollowUpRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增跟进记录 */
function handleForm() {
  formRef.value?.open(props.bizType, props.bizId)
}

/** 删除跟进记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteFollowUpRecord(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看联系人详情 */
function handleContactDetail(id: number) {
  push({ name: 'CrmContactDetail', params: { id } })
}

/** 查看商机详情 */
function handleBusinessDetail(id: number) {
  push({ name: 'CrmBusinessDetail', params: { id } })
}

/** 从附件地址中截取文件名 */
function getFileName(url: string) {
  if (!url) {
    return ''
  }
  return url.substring(url.lastIndexOf('/') + 1)
}

/** 业务编号变化时刷新列表 */
watch(
  () => props.bizId,
  () => {
    queryParams.bizType = props.bizType
    queryParams.bizId = props.bizId
    handleRefresh()
  }
)
</script>

<template>
  <!-- 操作栏 -->
  <el-row class="mb-10px" justify="end">
    <el-button @click="handleForm">
      <Icon class="mr-5px" icon="ep:edit" />
      写跟进
    </el-button>
  </el-row>
  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column
        :formatter="dateFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <el-table-column align="center" label="跟进人" prop="creatorName" />
      <el-table-column align="center" label="跟进类型" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_FOLLOW_UP_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="跟进内容" prop="content" />
      <el-table-column label="图片" align="center">
        <template #default="scope">
          <div v-if="scope.row.picUrls && scope.row.picUrls.length > 0" class="flex">
            <el-image
              v-for="(url, index) in scope.row.picUrls"
              :key="index"
              :src="url"
              :preview-src-list="scope.row.picUrls"
              class="w-10 h-10 mr-1"
              :initial-index="Number(index)"
              fit="cover"
              preview-teleported
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="附件" align="center">
        <template #default="scope">
          <div v-if="scope.row.fileUrls && scope.row.fileUrls.length > 0" class="flex flex-col">
            <el-link
              v-for="(url, index) in scope.row.fileUrls"
              :key="index"
              :href="url"
              type="primary"
              target="_blank"
              download
            >
              {{ getFileName(url) }}
            </el-link>
          </div>
        </template>
      </el-table-column>
      <el-table-column
        :formatter="dateFormatter"
        align="center"
        label="下次联系时间"
        prop="nextTime"
        width="180px"
      />
      <el-table-column
        align="center"
        label="关联联系人"
        prop="contactIds"
        v-if="bizType === BizTypeEnum.CRM_CUSTOMER"
      >
        <template #default="scope">
          <el-link
            v-for="contact in scope.row.contacts"
            :key="`key-${contact.id}`"
            :underline="false"
            type="primary"
            @click="handleContactDetail(contact.id)"
            class="ml-5px"
          >
            {{ contact.name }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column
        align="center"
        label="关联商机"
        prop="businessIds"
        v-if="bizType === BizTypeEnum.CRM_CUSTOMER"
      >
        <template #default="scope">
          <el-link
            v-for="business in scope.row.businesses"
            :key="`key-${business.id}`"
            :underline="false"
            type="primary"
            @click="handleBusinessDetail(business.id)"
            class="ml-5px"
          >
            {{ business.name }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column align="center" label="操作">
        <template #default="scope">
          <el-button link type="danger" @click="handleDelete(scope.row.id)"> 删除 </el-button>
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
  </ContentWrap>

  <!-- 表单弹窗 -->
  <FollowUpRecordForm ref="formRef" @success="handleRefresh" />
</template>
