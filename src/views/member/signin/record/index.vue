<!-- 签到记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MemberSignInRecordPageReqVO,
  MemberSignInRecordRespVO
} from '@/api/member/signin/record'

import { getSignInRecordPage } from '@/api/member/signin/record'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'SignInRecord' })

const loading = ref(true)
const total = ref(0)
const list = ref<MemberSignInRecordRespVO[]>([])
const queryParams = reactive<MemberSignInRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  day: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSignInRecordPage(queryParams)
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

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="会员等级、积分、签到" url="https://doc.iocoder.cn/member/level/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="签到用户" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          placeholder="请输入签到用户"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="签到天数" prop="day">
        <ElInput
          v-model="queryParams.day"
          placeholder="请输入签到天数"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="签到时间" prop="createTime">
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
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="签到用户" align="center" prop="nickname" />
      <ElTableColumn
        label="签到天数"
        align="center"
        prop="day"
        :formatter="(_, __, cellValue) => ['第', cellValue, '天'].join(' ')"
      />
      <ElTableColumn label="获得积分" align="center" prop="point" width="100">
        <template #default="scope">
          <ElTag v-if="scope.row.point > 0" class="ml-2" type="success" effect="dark">
            +{{ scope.row.point }}
          </ElTag>
          <ElTag v-else class="ml-2" type="danger" effect="dark"> {{ scope.row.point }} </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="签到时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
      />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
