<!-- 砍价活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'
import type { BargainActivityRespVO } from '@/api/mall/promotion/bargain/bargain-activity'
import type { RuleConfig } from '@/views/mall/product/spu/components'
import type { SpuAndSkuListExpose, SpuProperty } from '@/views/mall/promotion/components'

import { getSpuList } from '@/api/mall/product/spu'
import {
  createBargainActivity,
  getBargainActivity,
  updateBargainActivity
} from '@/api/mall/promotion/bargain/bargain-activity'
import { useValidator } from '@/hooks/web/useValidator'
import { cloneDeep, yuanToFen, fenToYuan } from '@/utils'
import { SpuAndSkuList, SpuSelect } from '@/views/mall/promotion/components'
import { getPropertyList } from '@/views/mall/utils'

/** 砍价商品配置：按 SKU 编辑时金额为元，提交前转分并展开到砍价活动 */
interface BargainProduct {
  spuId: number // 商品 SPU 编号
  skuId: number // 商品 SKU 编号
  bargainFirstPrice: number // 砍价起始价格
  bargainMinPrice: number // 砍价底价
  stock: number // 活动库存
}

/** 选择的商品 SPU，SKU 带砍价商品配置 */
interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

/** 带砍价商品配置的 SKU */
type SkuExtension = ProductSkuRespVO & {
  productConfig: BargainProduct
}

defineOptions({ name: 'PromotionBargainActivityForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const { required } = useValidator()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}砍价活动`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()

const colProps = { xs: 24, sm: 12, md: 12, lg: 12, xl: 12 } // 半宽表单项的栅格：小屏整行，其余半行

/** 表单初始数据：新增与每次打开时重置使用 */
function createFormData(): Recordable {
  return {
    name: '',
    startTime: '',
    endTime: '',
    helpMaxCount: 2,
    bargainCount: 2,
    totalLimitCount: 0,
    randomMinPrice: 0,
    randomMaxPrice: 0,
    spuId: ''
  }
}
const formData = ref<Recordable>(createFormData())
const rules = reactive<FormRules>({
  name: [required()],
  startTime: [required()],
  endTime: [required()],
  helpMaxCount: [required()],
  bargainCount: [required()],
  totalLimitCount: [required()],
  randomMinPrice: [required()],
  randomMaxPrice: [required()]
})

// ================= 商品选择相关 =================

const spuSelectRef = ref<InstanceType<typeof SpuSelect>>() // 商品和属性选择 Ref
const spuAndSkuListRef = ref<SpuAndSkuListExpose<SkuExtension['productConfig']>>() // SKU 砍价配置组件 Ref
const spuList = ref<SpuExtension[]>([]) // 选择的 spu
const spuPropertyList = ref<SpuProperty<SpuExtension>[]>([])
const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.bargainFirstPrice',
    rule: (arg) => arg > 0,
    message: '商品砍价起始价格不能小于 0 ！！！'
  },
  {
    name: 'productConfig.bargainMinPrice',
    rule: (arg) => arg >= 0,
    message: '商品砍价底价不能小于 0 ！！！'
  },
  {
    name: 'productConfig.stock',
    rule: (arg) => arg >= 1,
    message: '商品活动库存不能小于 1 ！！！'
  }
]
/** 选择商品 */
async function selectSpu(spuId: number, skuIds: number[]) {
  // 加载或保存期间不处理新的选择；商品详情加载完成前保持加载，不可提交
  if (formLoading.value) {
    return
  }
  formLoading.value = true
  try {
    await getSpuDetails(spuId, skuIds)
  } finally {
    formLoading.value = false
  }
}

/** 加载商品详情 */
async function getSpuDetails(
  spuId: number,
  skuIds: number[] | undefined,
  products?: BargainProduct[]
) {
  const spuProperties: SpuProperty<SpuExtension>[] = []
  const res = (await getSpuList([spuId])) as SpuExtension[]
  if (res.length == 0) {
    return
  }
  // 商品编号与商品详情一起写入，保持一致
  formData.value.spuId = spuId
  spuList.value = []
  // 因为只能选择一个
  const spu = res[0]
  const selectSkus =
    typeof skuIds === 'undefined' ? spu?.skus : spu?.skus?.filter((sku) => skuIds.includes(sku.id!))
  selectSkus?.forEach((sku) => {
    let config: BargainProduct = {
      spuId: spu.id!,
      skuId: sku.id!,
      bargainFirstPrice: 1,
      bargainMinPrice: 1,
      stock: 1
    }
    if (typeof products !== 'undefined') {
      const product = products.find((item) => item.skuId === sku.id)
      if (product) {
        product.bargainFirstPrice = fenToYuan(product.bargainFirstPrice)
        product.bargainMinPrice = fenToYuan(product.bargainMinPrice)
      }
      config = product || config
    }
    sku.productConfig = config
  })
  spu.skus = selectSkus as SkuExtension[]
  spuProperties.push({
    spuId: spu.id!,
    spuDetail: spu,
    propertyList: getPropertyList(spu)
  })
  spuList.value.push(spu)
  spuPropertyList.value = spuProperties
}

// ================= end =================

/** 打开表单 */
async function open(id?: number) {
  // 上一次的加载或保存未结束时不重新打开，避免旧请求的结果写入新表单
  if (formLoading.value) {
    return
  }
  dialogVisible.value = true
  await resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = (await getBargainActivity(id)) as BargainActivityRespVO
      // 用户每次砍价金额分转元, 分转元
      data.randomMinPrice = fenToYuan(data.randomMinPrice)
      data.randomMaxPrice = fenToYuan(data.randomMaxPrice)
      // 对齐活动商品处理结构
      await getSpuDetails(
        data.spuId!,
        [data.skuId],
        [
          {
            spuId: data.spuId!,
            skuId: data.skuId,
            bargainFirstPrice: data.bargainFirstPrice, // 砍价起始价格，单位分
            bargainMinPrice: data.bargainMinPrice, // 砍价底价
            stock: data.stock // 活动库存
          }
        ]
      )
      // 合并接口返回的全部字段（与原表单 setValues 一致：隔离接口对象）
      Object.assign(formData.value, cloneDeep(data))
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 重置表单 */
async function resetForm() {
  spuList.value = []
  spuPropertyList.value = []
  // 每次打开使用全新的初始数据，不带上一次编辑对象的字段（如 id）
  formData.value = createFormData()
  await nextTick()
  formRef.value?.resetFields()
}

/** 提交表单 */
async function submitForm() {
  if (formLoading.value) {
    return
  }
  // 校验与提交期间保持加载，不可重复提交、选择商品或重新打开
  formLoading.value = true
  try {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
    // 校验期间已关闭弹窗：不再提交
    if (!dialogVisible.value) {
      return
    }
    if (spuList.value.length === 0) {
      message.warning('请选择商品')
      return
    }
    if (!spuAndSkuListRef.value) {
      return
    }
    const data = cloneDeep(formData.value) as BargainActivityRespVO
    const products = cloneDeep(spuAndSkuListRef.value.getSkuConfigs('productConfig'))
    products.forEach((item: BargainProduct) => {
      // 砍价价格元转分
      item.bargainFirstPrice = yuanToFen(item.bargainFirstPrice)
      item.bargainMinPrice = yuanToFen(item.bargainMinPrice)
    })
    // 用户每次砍价金额分转元, 元转分
    data.randomMinPrice = yuanToFen(data.randomMinPrice)
    data.randomMaxPrice = yuanToFen(data.randomMaxPrice)
    const payload = { ...data, ...products[0] }
    // 提交请求
    if (!formData.value.id) {
      await createBargainActivity(payload)
      message.success(t('common.createSuccess'))
    } else {
      await updateBargainActivity(payload)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="65%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="rules"
      class="mt-10px"
      label-width="auto"
      @submit.prevent
    >
      <el-row :gutter="20" class="!mx-0">
        <el-col :span="24">
          <el-form-item label="砍价活动名称" prop="name">
            <el-input
              v-model="formData.name"
              clearable
              :placeholder="t('common.inputText') + '砍价活动名称'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item label="活动开始时间" prop="startTime">
            <el-date-picker
              v-model="formData.startTime"
              class="!w-full"
              clearable
              :placeholder="t('common.selectText') + '活动开始时间'"
              type="date"
              value-format="x"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item label="活动结束时间" prop="endTime">
            <el-date-picker
              v-model="formData.endTime"
              class="!w-full"
              clearable
              :placeholder="t('common.selectText') + '活动结束时间'"
              type="date"
              value-format="x"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="helpMaxCount">
            <template #label>
              <span>砍价人数</span>
              <el-tooltip content="参与人数不能少于两人" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.helpMaxCount"
              class="!w-full"
              :placeholder="t('common.inputText') + '砍价人数'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="bargainCount">
            <template #label>
              <span>最大帮砍次数</span>
              <el-tooltip content="参与人数不能少于两人" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.bargainCount"
              class="!w-full"
              :placeholder="t('common.inputText') + '最大帮砍次数'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="totalLimitCount">
            <template #label>
              <span>总限购数量</span>
              <el-tooltip content="用户最大能发起砍价的次数" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.totalLimitCount"
              class="!w-full"
              :placeholder="t('common.inputText') + '总限购数量'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="randomMinPrice">
            <template #label>
              <span>砍价的最小金额</span>
              <el-tooltip content="用户每次砍价的最小金额" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.randomMinPrice"
              :min="0"
              :precision="2"
              :step="0.1"
              class="!w-full"
              :placeholder="t('common.inputText') + '砍价的最小金额'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="randomMaxPrice">
            <template #label>
              <span>砍价的最大金额</span>
              <el-tooltip content="用户每次砍价的最大金额" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.randomMaxPrice"
              :min="0"
              :precision="2"
              :step="0.1"
              class="!w-full"
              :placeholder="t('common.inputText') + '砍价的最大金额'"
            />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="砍价商品" prop="spuId">
            <el-button :disabled="formLoading" @click="spuSelectRef?.open()">选择商品</el-button>
            <SpuAndSkuList
              ref="spuAndSkuListRef"
              :rule-config="ruleConfig"
              :spu-list="spuList"
              :spu-property-list-p="spuPropertyList"
            >
              <el-table-column align="center" label="砍价起始价格(元)" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number
                    v-model="sku.productConfig.bargainFirstPrice"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="w-100%"
                  />
                </template>
              </el-table-column>
              <el-table-column align="center" label="砍价底价(元)" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number
                    v-model="sku.productConfig.bargainMinPrice"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="w-100%"
                  />
                </template>
              </el-table-column>
              <el-table-column align="center" label="活动库存" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number v-model="sku.productConfig.stock" class="w-100%" />
                </template>
              </el-table-column>
            </SpuAndSkuList>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <SpuSelect ref="spuSelectRef" :isSelectSku="true" :radio="true" @confirm="selectSpu" />
</template>
