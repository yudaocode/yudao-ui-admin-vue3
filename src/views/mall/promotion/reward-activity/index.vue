<!-- 满减送活动列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  RewardActivityPageReqVO,
  RewardActivityRespVO
} from '@/api/mall/promotion/reward/reward-activity'

import {
  closeRewardActivity,
  deleteRewardActivity,
  getRewardActivityPage
} from '@/api/mall/promotion/reward/reward-activity'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import RewardForm from './modules/form.vue'

defineOptions({ name: 'PromotionRewardActivity' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<RewardActivityRespVO[]>([])
const queryParams = reactive<RewardActivityPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof RewardForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRewardActivityPage(queryParams)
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
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑满减送活动 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 关闭满减送活动 */
async function handleClose(id: number) {
  try {
    await message.confirm('确认关闭该满减活动吗？')
  } catch {
    return
  }
  // 发起关闭
  await closeRewardActivity(id)
  message.success('关闭成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除满减送活动 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteRewardActivity(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【营销】满减送" url="https://doc.iocoder.cn/mall/promotion-record/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="活动名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入活动名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="活动状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择活动状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['promotion:reward-activity:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" default-expand-all row-key="id">
      <ElTableColumn label="活动名称" prop="name" />
      <ElTableColumn label="活动范围" prop="productScope">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="scope.row.productScope" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="活动开始时间"
        prop="startTime"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="活动结束时间"
        prop="endTime"
      />
      <ElTableColumn align="center" label="状态" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['promotion:reward-activity:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="scope.row.status === 0"
            v-hasPermi="['promotion:reward-activity:close']"
            link
            type="danger"
            @click="handleClose(scope.row.id)"
          >
            关闭
          </ElButton>
          <ElButton
            v-hasPermi="['promotion:reward-activity:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <RewardForm ref="formRef" @success="handleRefresh" />
</template>
