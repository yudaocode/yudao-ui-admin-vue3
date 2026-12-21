<!-- 积分商城活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'
import type {
  PointActivitySaveReqVO,
  PointProductRespVO,
  PointProductSaveReqVO
} from '@/api/mall/promotion/point'
import type { RuleConfig } from '@/views/mall/product/spu/components'
import type { SpuAndSkuListExpose, SpuProperty } from '../../../components'

import { getSpuList } from '@/api/mall/product/spu'
import {
  createPointActivity,
  getPointActivity,
  updatePointActivity
} from '@/api/mall/promotion/point'
import { useValidator } from '@/hooks/web/useValidator'
import { cloneDeep, yuanToFen, fenToYuan } from '@/utils'
import { getPropertyList } from '@/views/mall/utils'

import { SpuAndSkuList, SpuSelect } from '../../../components'

/** 选择的商品 SPU，SKU 带积分商城商品配置 */
interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

/** 带积分商城商品配置的 SKU */
type SkuExtension = ProductSkuRespVO & {
  productConfig: PointProductSaveReqVO
}

defineOptions({ name: 'PromotionPointActivityForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const { required } = useValidator()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}积分商城活动`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const isFormUpdate = ref(false)

const colProps = { xs: 24, sm: 12, md: 12, lg: 12, xl: 12 } // 半宽表单项的栅格：小屏整行，其余半行

/** 表单初始数据：新增与每次打开时重置使用 */
function createFormData(): Recordable {
  return {
    sort: 0,
    spuId: '',
    remark: ''
  }
}
const formData = ref<Recordable>(createFormData())
const rules = reactive<FormRules>({
  spuId: [required()],
  sort: [required()]
})

// ================= 商品选择相关 =================

const spuSelectRef = ref<InstanceType<typeof SpuSelect>>() // 商品和属性选择 Ref
const spuAndSkuListRef = ref<SpuAndSkuListExpose<SkuExtension['productConfig']>>() // SKU 积分商城商品配置组件 Ref
const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.stock',
    rule: (arg) => arg >= 1,
    message: '商品可兑换库存必须大于等于 1 ！！！'
  },
  {
    name: 'productConfig.point',
    rule: (arg) => arg >= 1,
    message: '商品所需兑换积分必须大于等于 1 ！！！'
  },
  {
    name: 'productConfig.count',
    rule: (arg) => arg >= 1,
    message: '商品可兑换次数必须大于等于 1 ！！！'
  }
]
const spuList = ref<SpuExtension[]>([]) // 选择的 spu
const spuPropertyList = ref<SpuProperty<SpuExtension>[]>([])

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
  products?: PointProductRespVO[]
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
    let config: SkuExtension['productConfig'] = {
      skuId: sku.id!,
      stock: 0,
      price: 0,
      point: 0,
      count: 0
    }
    if (typeof products !== 'undefined') {
      const product = products.find((item) => item.skuId === sku.id)
      if (product) {
        product.price = fenToYuan(product.price)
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
      const data = await getPointActivity(id)
      if (!data) {
        message.error('积分商城活动不存在')
        dialogVisible.value = false
        return
      }
      isFormUpdate.value = true
      await getSpuDetails(
        data.spuId!,
        data.products?.map((sku) => sku.skuId),
        data.products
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
    if (!spuAndSkuListRef.value) {
      return
    }
    // 获取积分商城商品配置
    const products = cloneDeep(spuAndSkuListRef.value.getSkuConfigs('productConfig'))
    products.forEach((item: SkuExtension['productConfig']) => {
      item.price = yuanToFen(item.price)
    })
    const data = formData.value as PointActivitySaveReqVO
    data.products = products
    // 提交请求
    if (!formData.value.id) {
      await createPointActivity(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePointActivity(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
async function resetForm() {
  spuList.value = []
  spuPropertyList.value = []
  isFormUpdate.value = false
  // 每次打开使用全新的初始数据，不带上一次编辑对象的字段（如 id）
  formData.value = createFormData()
  await nextTick()
  formRef.value?.resetFields()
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
      label-width="auto"
      @submit.prevent
    >
      <el-row :gutter="20" class="!mx-0">
        <el-col v-bind="colProps">
          <el-form-item label="排序" prop="sort">
            <el-input-number
              v-model="formData.sort"
              class="!w-full"
              :placeholder="t('common.inputText') + '排序'"
            />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="活动商品" prop="spuId">
            <!-- 先选择 -->
            <el-button v-if="!isFormUpdate" :disabled="formLoading" @click="spuSelectRef?.open()">
              选择商品
            </el-button>
            <SpuAndSkuList
              ref="spuAndSkuListRef"
              :rule-config="ruleConfig"
              :spu-list="spuList"
              :spu-property-list-p="spuPropertyList"
            >
              <el-table-column align="center" label="可兑换库存" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number
                    v-model="sku.productConfig.stock"
                    :max="sku.stock"
                    :min="0"
                    class="w-100%"
                  />
                </template>
              </el-table-column>
              <el-table-column align="center" label="可兑换次数" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number v-model="sku.productConfig.count" :min="0" class="w-100%" />
                </template>
              </el-table-column>
              <el-table-column align="center" label="所需积分" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number v-model="sku.productConfig.point" :min="0" class="w-100%" />
                </template>
              </el-table-column>
              <el-table-column align="center" label="所需金额(元)" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number
                    v-model="sku.productConfig.price"
                    :min="0"
                    :precision="2"
                    :step="0.1"
                    class="w-100%"
                  />
                </template>
              </el-table-column>
            </SpuAndSkuList>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input
              v-model="formData.remark"
              :rows="4"
              clearable
              :placeholder="t('common.inputText') + '备注'"
              type="textarea"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <SpuSelect ref="spuSelectRef" :isSelectSku="true" @confirm="selectSpu" />
</template>
