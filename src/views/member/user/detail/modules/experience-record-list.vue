<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MemberExperienceRecordPageReqVO,
  MemberExperienceRecordRespVO
} from '@/api/member/experience-record'

import { getExperienceRecordPage } from '@/api/member/experience-record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'UserExperienceRecordList' })

const { userId } = defineProps<{ userId: number }>()

const loading = ref(true)
const total = ref(0)
const list = ref<MemberExperienceRecordRespVO[]>([])
const queryParams = reactive<MemberExperienceRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  bizId: undefined,
  bizType: undefined,
  title: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getExperienceRecordPage(queryParams)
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
onMounted(() => {
  queryParams.userId = userId
  handleRefresh()
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="业务类型" prop="bizType">
        <ElSelect
          v-model="queryParams.bizType"
          placeholder="请选择业务类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MEMBER_EXPERIENCE_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入标题"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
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
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" width="150px" />
      <ElTableColumn
        label="获得时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="经验" align="center" prop="experience" width="150px">
        <template #default="scope">
          <ElTag v-if="scope.row.experience > 0" class="ml-2" type="success" effect="dark">
            +{{ scope.row.experience }}
          </ElTag>
          <ElTag v-else class="ml-2" type="danger" effect="dark">
            {{ scope.row.experience }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="总经验" align="center" prop="totalExperience" width="150px">
        <template #default="scope">
          <ElTag class="ml-2" effect="dark">
            {{ scope.row.totalExperience }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="标题" align="center" prop="title" width="150px" />
      <ElTableColumn label="描述" align="center" prop="description" />
      <ElTableColumn label="业务编号" align="center" prop="bizId" width="150px" />
      <ElTableColumn label="业务类型" align="center" prop="bizType" width="150px">
        <!--   TODO 芋艿：此处应创建对应的字典 -->
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MEMBER_EXPERIENCE_BIZ_TYPE" :value="scope.row.bizType" />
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
</template>
