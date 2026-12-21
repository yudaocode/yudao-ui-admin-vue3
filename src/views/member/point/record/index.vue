<!-- 积分记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MemberPointRecordPageReqVO, MemberPointRecordRespVO } from '@/api/member/point/record'

import { getPointRecordPage } from '@/api/member/point/record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'PointRecord' })

const loading = ref(true)
const total = ref(0)
const list = ref<MemberPointRecordRespVO[]>([])
const queryParams = reactive<MemberPointRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  bizType: undefined,
  title: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPointRecordPage(queryParams)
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
      <ElFormItem label="用户" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          placeholder="请输入用户昵称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="业务类型" prop="bizType">
        <ElSelect
          v-model="queryParams.bizType"
          placeholder="请选择业务类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MEMBER_POINT_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="积分标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入积分标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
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
      <ElTableColumn label="编号" align="center" prop="id" width="180" />
      <ElTableColumn
        label="获得时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="用户" align="center" prop="nickname" width="200" />
      <ElTableColumn label="获得积分" align="center" prop="point" width="100">
        <template #default="scope">
          <ElTag v-if="scope.row.point > 0" class="ml-2" type="success" effect="dark">
            +{{ scope.row.point }}
          </ElTag>
          <ElTag v-else class="ml-2" type="danger" effect="dark"> {{ scope.row.point }} </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="总积分" align="center" prop="totalPoint" width="100" />
      <ElTableColumn label="标题" align="center" prop="title" />
      <ElTableColumn label="描述" align="center" prop="description" />
      <ElTableColumn label="业务编码" align="center" prop="bizId" />
      <ElTableColumn label="业务类型" align="center" prop="bizType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MEMBER_POINT_BIZ_TYPE" :value="scope.row.bizType" />
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <RecordForm ref="formRef" @success="handleRefresh" />
</template>
