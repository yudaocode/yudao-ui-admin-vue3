<script lang="ts" setup>
import type {
  CouponTemplatePageReqVO,
  CouponTemplateRespVO
} from '@/api/mall/promotion/coupon/coupon-template'
import type { FormInstance } from 'element-plus'

import { getCouponTemplatePage } from '@/api/mall/promotion/coupon/coupon-template'
import { CommonStatusEnum, CouponTemplateTakeTypeEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  discountFormat,
  remainedCountFormat,
  takeLimitCountFormat,
  validityTypeFormat
} from '@/views/mall/utils'

defineOptions({ name: 'CouponSelect' })

const props = defineProps<{
  multipleSelection?: CouponTemplateRespVO[]
  takeType: number // 领取方式
}>()
const emit = defineEmits<{
  (e: 'update:multipleSelection', v: CouponTemplateRespVO[]): void
  (e: 'change', v: CouponTemplateRespVO[]): void
}>()

const dialogVisible = ref(false)
const dialogTitle = ref('选择优惠劵')
const formLoading = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<CouponTemplateRespVO[]>([])
const queryParams = reactive<CouponTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  discountType: undefined,
  status: CommonStatusEnum.ENABLE, // 只查询启用的优惠券模板
  canTakeTypes: [CouponTemplateTakeTypeEnum.USER.type] // 只获得直接领取的券
})
const queryFormRef = ref<FormInstance>()
const selectedCouponList = ref<CouponTemplateRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.canTakeTypes = [props.takeType] as any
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
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  handleReset()
}

/** 选中优惠券：多选模式直接回写 v-model，否则暂存到确定时回调 */
function handleSelectionChange(val: CouponTemplateRespVO[]) {
  if (props.multipleSelection) {
    emit('update:multipleSelection', val)
    return
  }
  selectedCouponList.value = val
}

/** 确认选择 */
function submitForm() {
  dialogVisible.value = false
  emit('change', selectedCouponList.value)
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="65%">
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
        <ElFormItem>
          <ElButton @click="handleQuery">
            <Icon class="mr-5px" icon="ep:search" />
            搜索
          </ElButton>
          <ElButton @click="handleReset">
            <Icon class="mr-5px" icon="ep:refresh" />
            重置
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap>
      <ElTable v-loading="loading" :data="list" @selection-change="handleSelectionChange">
        <ElTableColumn type="selection" width="55" />
        <ElTableColumn label="优惠券名称" min-width="140" prop="name" />
        <ElTableColumn label="类型" min-width="80" prop="productScope">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="scope.row.productScope" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="优惠" min-width="100" prop="discount">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="scope.row.discountType" />
            {{ discountFormat(scope.row) }}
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
        <ElTableColumn align="center" label="发放数量" prop="totalCount" />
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
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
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
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
