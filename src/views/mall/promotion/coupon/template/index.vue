<!-- 优惠券模板列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  CouponTemplatePageReqVO,
  CouponTemplateRespVO
} from '@/api/mall/promotion/coupon/coupon-template'

import {
  deleteCouponTemplate,
  getCouponTemplatePage,
  updateCouponTemplateStatus
} from '@/api/mall/promotion/coupon/coupon-template'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import {
  discountFormat,
  remainedCountFormat,
  takeLimitCountFormat,
  totalCountFormat,
  validityTypeFormat
} from '@/views/mall/utils'

import CouponTemplateForm from './modules/form.vue'

defineOptions({ name: 'PromotionCouponTemplate' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CouponTemplateRespVO[]>([])
const queryParams = reactive<CouponTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  discountType: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CouponTemplateForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCouponTemplatePage(queryParams)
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
  queryFormRef?.value?.resetFields()
  handleQuery()
}

/** 新增或编辑优惠券模板 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除优惠券模板 */
async function handleDelete(id: number) {
  try {
    await message.confirm('是否确认删除优惠劵编号为"' + id + '"的数据项?')
  } catch {
    return
  }
  // 发起删除
  await deleteCouponTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 更新优惠券模板状态 */
async function handleStatusChange(row: any) {
  // 此时，row 已经变成目标状态了，所以可以直接提交请求和提示
  let text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'

  try {
    await message.confirm('确认要"' + text + '""' + row.name + '"优惠劵吗?')
    await updateCouponTemplateStatus(row.id, row.status)
  } catch {
    // 异常时，需要将 row.status 状态重置回之前的
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  message.success(text + '成功')
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【营销】优惠劵" url="https://doc.iocoder.cn/mall/promotion-coupon/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="82px"
    >
      <ElFormItem label="优惠券名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入优惠劵名"
          @keyup="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="优惠类型" prop="discountType">
        <ElSelect
          v-model="queryParams.discountType"
          class="!w-240px"
          clearable
          placeholder="请选择优惠券类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.PROMOTION_DISCOUNT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="优惠券状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择优惠券状态"
        >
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
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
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
          v-hasPermi="['promotion:coupon-template:create']"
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
      <ElTableColumn label="优惠券名称" min-width="140" prop="name" />
      <ElTableColumn label="类型" min-width="130" prop="productScope">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="scope.row.productScope" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="优惠" min-width="110" prop="discount">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="scope.row.discountType" />
          <div>{{ discountFormat(scope.row) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="领取方式" min-width="100" prop="takeType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PROMOTION_COUPON_TAKE_TYPE" :value="scope.row.takeType" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="validityTypeFormat"
        align="center"
        label="使用时间"
        prop="validityType"
        width="185"
      />
      <ElTableColumn
        :formatter="totalCountFormat"
        align="center"
        label="发放数量"
        prop="totalCount"
      />
      <ElTableColumn
        :formatter="remainedCountFormat"
        align="center"
        label="剩余数量"
        prop="totalCount"
      />
      <ElTableColumn
        :formatter="takeLimitCountFormat"
        align="center"
        label="领取上限"
        prop="takeLimitCount"
      />
      <ElTableColumn align="center" label="状态" prop="status">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn
        align="center"
        class-name="small-padding fixed-width"
        fixed="right"
        label="操作"
        width="120"
      >
        <template #default="scope">
          <ElButton
            v-hasPermi="['promotion:coupon-template:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['promotion:coupon-template:delete']"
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
  <CouponTemplateForm ref="formRef" @success="handleRefresh" />
</template>
