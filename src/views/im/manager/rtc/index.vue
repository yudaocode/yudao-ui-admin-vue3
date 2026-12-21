<!-- 通话记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImRtcCallManagerPageReqVO, ImRtcCallManagerRespVO } from '@/api/im/manager/rtc'

import { getManagerRtcCallPage } from '@/api/im/manager/rtc'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { resolveCallDuration } from '@/views/im/utils'
import { UserDialogSelect } from '@/views/system/user/components'

import RtcCallDetail from './modules/detail.vue'

defineOptions({ name: 'ImRtcCall' })

const loading = ref(true)
const total = ref(0)
const list = ref<ImRtcCallManagerRespVO[]>([])
const queryParams = reactive<ImRtcCallManagerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  inviterUserId: undefined,
  conversationType: undefined,
  mediaType: undefined,
  status: undefined,
  endReason: undefined,
  startTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof RtcCallDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerRtcCallPage(queryParams)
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
  queryFormRef.value!.resetFields()
  handleQuery()
}

/** 查看通话记录详情 */
function handleDetail(row: ImRtcCallManagerRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="88px"
    >
      <ElFormItem label="发起人" prop="inviterUserId">
        <UserDialogSelect
          v-model="queryParams.inviterUserId"
          placeholder="请选择发起人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="会话类型" prop="conversationType">
        <ElSelect
          v-model="queryParams.conversationType"
          placeholder="请选择会话类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_RTC_CALL_CONVERSATION_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="媒体类型" prop="mediaType">
        <ElSelect
          v-model="queryParams.mediaType"
          placeholder="请选择媒体类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_RTC_CALL_MEDIA_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="通话状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择通话状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_RTC_CALL_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="结束原因" prop="endReason">
        <ElSelect
          v-model="queryParams.endReason"
          placeholder="请选择结束原因"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IM_RTC_CALL_END_REASON)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发起时间" prop="startTime">
        <ElDatePicker
          v-model="queryParams.startTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" width="100" />
      <ElTableColumn label="发起人" align="center" min-width="160">
        <template #default="{ row }">
          <span>{{ row.inviterNickname }}</span>
          <span class="text-gray-400 ml-5px">({{ row.inviterUserId }})</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="会话类型" align="center" prop="conversationType" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_CALL_CONVERSATION_TYPE" :value="row.conversationType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="群" align="center" min-width="160">
        <template #default="{ row }">
          <span v-if="row.groupId">
            {{ row.groupName }}
            <span class="text-gray-400 ml-5px">({{ row.groupId }})</span>
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="媒体类型" align="center" prop="mediaType" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_CALL_MEDIA_TYPE" :value="row.mediaType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="通话状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.IM_RTC_CALL_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="结束原因" align="center" prop="endReason" width="120">
        <template #default="{ row }">
          <DictTag
            v-if="row.endReason"
            :type="DICT_TYPE.IM_RTC_CALL_END_REASON"
            :value="row.endReason"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="通话时长" align="center" width="120">
        <template #default="{ row }">
          {{ resolveCallDuration(row.acceptTime, row.endTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="发起时间"
        align="center"
        prop="startTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            @click="handleDetail(row)"
            v-hasPermi="['im:manager:rtc:query']"
          >
            详情
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情抽屉 -->
  <RtcCallDetail ref="detailRef" />
</template>
