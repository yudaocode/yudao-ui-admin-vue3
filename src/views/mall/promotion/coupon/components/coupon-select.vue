<script lang="ts" setup>
import type {
  CouponTemplatePageReqVO,
  CouponTemplateRespVO
} from '@/api/mall/promotion/coupon/coupon-template'
import type { FormInstance } from 'element-plus'

import { getCouponTemplatePage } from '@/api/mall/promotion/coupon/coupon-template'
import { DICT_TYPE, CouponTemplateTakeTypeEnum } from '@/utils/constants'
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
      <el-form
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="82px"
      >
        <el-form-item label="优惠券名称" prop="name">
          <el-input
            v-model="queryParams.name"
            class="!w-240px"
            clearable
            placeholder="请输入优惠劵名"
            @keyup="handleQuery"
          />
        </el-form-item>
        <el-form-item label="优惠类型" prop="discountType">
          <el-select
            v-model="queryParams.discountType"
            class="!w-240px"
            clearable
            placeholder="请选择优惠券类型"
          >
            <el-option
              v-for="dict in getIntDictOptions(DICT_TYPE.PROMOTION_DISCOUNT_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery">
            <Icon class="mr-5px" icon="ep:search" />
            搜索
          </el-button>
          <el-button @click="handleReset">
            <Icon class="mr-5px" icon="ep:refresh" />
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap>
      <el-table v-loading="loading" :data="list" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column label="优惠券名称" min-width="140" prop="name" />
        <el-table-column label="类型" min-width="80" prop="productScope">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="scope.row.productScope" />
          </template>
        </el-table-column>
        <el-table-column label="优惠" min-width="100" prop="discount">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="scope.row.discountType" />
            {{ discountFormat(scope.row) }}
          </template>
        </el-table-column>
        <el-table-column label="领取方式" min-width="100" prop="takeType">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.PROMOTION_COUPON_TAKE_TYPE" :value="scope.row.takeType" />
          </template>
        </el-table-column>
        <el-table-column
          :formatter="validityTypeFormat"
          align="center"
          label="使用时间"
          prop="validityType"
          width="185"
        />
        <el-table-column align="center" label="发放数量" prop="totalCount" />
        <el-table-column
          :formatter="remainedCountFormat"
          align="center"
          label="剩余数量"
          prop="totalCount"
        />
        <el-table-column
          :formatter="takeLimitCountFormat"
          align="center"
          label="领取上限"
          prop="takeLimitCount"
        />
        <el-table-column align="center" label="状态" prop="status">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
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
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
