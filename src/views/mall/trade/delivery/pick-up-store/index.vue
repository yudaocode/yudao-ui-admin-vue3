<!-- 自提门店列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  DeliveryPickUpStorePageReqVO,
  DeliveryPickUpStoreRespVO
} from '@/api/mall/trade/delivery/pick-up-store'

import {
  deleteDeliveryPickUpStore,
  getDeliveryPickUpStorePage
} from '@/api/mall/trade/delivery/pick-up-store'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import DeliveryPickUpStoreBindForm from './modules/bind-form.vue'
import DeliveryPickUpStoreForm from './modules/form.vue'

defineOptions({ name: 'PickUpStore' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<DeliveryPickUpStoreRespVO[]>([])
const queryParams = reactive<DeliveryPickUpStorePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  status: undefined,
  phone: undefined,
  name: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DeliveryPickUpStoreForm>>()
const formBindRef = ref<InstanceType<typeof DeliveryPickUpStoreBindForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDeliveryPickUpStorePage(queryParams)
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

/** 新增或编辑自提门店 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 绑定自提门店店员 */
function openFormBind(id: number) {
  formBindRef.value!.open(id)
}

/** 删除自提门店 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDeliveryPickUpStore(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【交易】快递发货" url="https://doc.iocoder.cn/mall/trade-delivery-express/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" class="-mb-15px">
      <ElFormItem label="门店手机" prop="phone">
        <ElInput
          v-model="queryParams.phone"
          class="!w-240px"
          clearable
          placeholder="请输门店手机"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="门店名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输门店名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="门店状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="门店状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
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
          v-hasPermi="['trade:delivery:pick-up-store:create']"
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
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" min-width="80" prop="id" />
      <ElTableColumn label="门店 logo" min-width="100" prop="logo">
        <template #default="scope">
          <img v-if="scope.row.logo" :src="scope.row.logo" alt="门店 logo" class="h-50px" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="门店名称" min-width="150" prop="name" />
      <ElTableColumn label="门店手机" min-width="100" prop="phone" />
      <ElTableColumn label="地址" min-width="100" prop="detailAddress" />
      <ElTableColumn label="营业时间" min-width="180">
        <template #default="scope">
          {{ scope.row.openingTime }} ~ {{ scope.row.closingTime }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="开启状态" min-width="100" prop="status">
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
      <ElTableColumn align="center" label="操作" min-width="110">
        <template #default="scope">
          <ElButton
            v-hasPermi="['trade:delivery:pick-up-store:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['trade:delivery:pick-up-store:update']"
            link
            type="primary"
            @click="openFormBind(scope.row.id)"
          >
            绑定店员
          </ElButton>
          <ElButton
            v-hasPermi="['trade:delivery:pick-up-store:delete']"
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
  <DeliveryPickUpStoreForm ref="formRef" @success="handleRefresh" />
  <!-- 绑定店员弹窗 -->
  <DeliveryPickUpStoreBindForm ref="formBindRef" />
</template>
