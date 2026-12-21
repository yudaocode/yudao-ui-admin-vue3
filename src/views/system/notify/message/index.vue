<!-- 站内信列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { NotifyMessagePageReqVO, NotifyMessageRespVO } from '@/api/system/notify/message'

import { getNotifyMessagePage } from '@/api/system/notify/message'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import NotifyMessageDetail from './modules/detail.vue'

defineOptions({ name: 'SystemNotifyMessage' })

const loading = ref(true)
const total = ref(0)
const list = ref<NotifyMessageRespVO[]>([])
const queryParams = reactive<NotifyMessagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userType: undefined,
  userId: undefined,
  templateCode: undefined,
  templateType: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof NotifyMessageDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getNotifyMessagePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 查看站内信详情 */
function handleDetail(row: NotifyMessageRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="站内信配置" url="https://doc.iocoder.cn/notify/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElInput
          v-model="queryParams.userId"
          placeholder="请输入用户编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="用户类型" prop="userType">
        <ElSelect
          v-model="queryParams.userType"
          placeholder="请选择用户类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.USER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="模板编码" prop="templateCode">
        <ElInput
          v-model="queryParams.templateCode"
          placeholder="请输入模板编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="模版类型" prop="templateType">
        <ElSelect
          v-model="queryParams.templateType"
          placeholder="请选择模版类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="用户类型" align="center" prop="userType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.USER_TYPE" :value="scope.row.userType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="用户编号" align="center" prop="userId" width="80" />
      <ElTableColumn label="模板编码" align="center" prop="templateCode" width="80" />
      <ElTableColumn label="发送人名称" align="center" prop="templateNickname" width="180" />
      <ElTableColumn
        label="模版内容"
        align="center"
        prop="templateContent"
        width="200"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="模版参数"
        align="center"
        prop="templateParams"
        width="180"
        show-overflow-tooltip
      >
        <template #default="scope"> {{ scope.row.templateParams }}</template>
      </ElTableColumn>
      <ElTableColumn label="模版类型" align="center" prop="templateType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.SYSTEM_NOTIFY_TEMPLATE_TYPE" :value="scope.row.templateType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否已读" align="center" prop="readStatus" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.readStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="阅读时间"
        align="center"
        prop="readTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['system:notify-message:query']"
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

  <!-- 详情弹窗 -->
  <NotifyMessageDetail ref="detailRef" />
</template>
