<!-- 拼团活动新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductSkuRespVO, ProductSpuRespVO } from '@/api/mall/product/spu'
import type {
  CombinationActivityRespVO,
  CombinationActivitySaveReqVO,
  CombinationProductSaveReqVO
} from '@/api/mall/promotion/combination/combination-activity'
import type { RuleConfig } from '@/views/mall/product/spu/components'
import type { SpuAndSkuListExpose, SpuProperty } from '@/views/mall/promotion/components'

import { getSpuList } from '@/api/mall/product/spu'
import {
  createCombinationActivity,
  getCombinationActivity,
  updateCombinationActivity
} from '@/api/mall/promotion/combination/combination-activity'
import { useValidator } from '@/hooks/web/useValidator'
import { cloneDeep, yuanToFen, fenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions } from '@/utils/dict'
import { SpuAndSkuList, SpuSelect } from '@/views/mall/promotion/components'
import { getPropertyList } from '@/views/mall/utils'

/** 选择的商品 SPU，SKU 带拼团商品配置 */
interface SpuExtension extends ProductSpuRespVO {
  skus: SkuExtension[] // 重写类型
}

/** 带拼团商品配置的 SKU */
type SkuExtension = ProductSkuRespVO & {
  productConfig: CombinationProductSaveReqVO
}

defineOptions({ name: 'PromotionCombinationActivityForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const { required } = useValidator()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}拼团活动`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()

const colProps = { xs: 24, sm: 12, md: 12, lg: 12, xl: 12 } // 半宽表单项的栅格：小屏整行，其余半行

/** 表单初始数据：新增与每次打开时重置使用 */
function createFormData(): Recordable {
  return {
    name: '',
    startTime: '',
    endTime: '',
    userSize: 2,
    limitDuration: 0,
    totalLimitCount: 0,
    singleLimitCount: 0,
    virtualGroup: false,
    spuId: ''
  }
}
const formData = ref<Recordable>(createFormData())
const rules = reactive<FormRules>({
  name: [required()],
  totalLimitCount: [required()],
  singleLimitCount: [required()],
  startTime: [required()],
  endTime: [required()],
  userSize: [required()],
  limitDuration: [required()],
  virtualGroup: [required()]
})

// ================= 商品选择相关 =================

const spuSelectRef = ref<InstanceType<typeof SpuSelect>>() // 商品和属性选择 Ref
const spuAndSkuListRef = ref<SpuAndSkuListExpose<SkuExtension['productConfig']>>() // SKU 拼团配置组件 Ref
const spuList = ref<SpuExtension[]>([]) // 选择的 spu
const spuPropertyList = ref<SpuProperty<SpuExtension>[]>([])
const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.combinationPrice',
    rule: (arg) => arg >= 0.01,
    message: '商品拼团价格不能小于0.01 ！！！'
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
  products?: CombinationProductSaveReqVO[]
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
    let config: CombinationProductSaveReqVO = {
      spuId: spu.id!,
      skuId: sku.id!,
      combinationPrice: 0
    }
    if (typeof products !== 'undefined') {
      const product = products.find((item) => item.skuId === sku.id)
      if (product) {
        product.combinationPrice = fenToYuan(product.combinationPrice)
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
      const data = (await getCombinationActivity(id)) as CombinationActivityRespVO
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
    // 获得拼团商品配置
    const products = cloneDeep(spuAndSkuListRef.value.getSkuConfigs('productConfig'))
    products.forEach((item: CombinationProductSaveReqVO) => {
      item.combinationPrice = yuanToFen(item.combinationPrice)
    })
    const data = cloneDeep(formData.value) as CombinationActivitySaveReqVO
    data.products = products
    // 真正提交
    if (!formData.value.id) {
      await createCombinationActivity(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateCombinationActivity(data)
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
          <el-form-item label="拼团名称" prop="name">
            <el-input
              v-model="formData.name"
              clearable
              :placeholder="t('common.inputText') + '拼团名称'"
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
          <el-form-item prop="userSize">
            <template #label>
              <span>参与人数</span>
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
              v-model="formData.userSize"
              class="!w-full"
              :placeholder="t('common.inputText') + '参与人数'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item prop="limitDuration">
            <template #label>
              <span>限制时长</span>
              <el-tooltip content="限制时长(小时)" placement="right">
                <Icon
                  :size="16"
                  class="relative top-1px ml-2px"
                  color="var(--el-color-primary)"
                  icon="ep:warning"
                />
              </el-tooltip>
            </template>
            <el-input-number
              v-model="formData.limitDuration"
              class="!w-full"
              placeholder="请输入限制时长(小时)"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item label="总限购数量" prop="totalLimitCount">
            <el-input-number
              v-model="formData.totalLimitCount"
              class="!w-full"
              :placeholder="t('common.inputText') + '总限购数量'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item label="单次限购数量" prop="singleLimitCount">
            <el-input-number
              v-model="formData.singleLimitCount"
              class="!w-full"
              :placeholder="t('common.inputText') + '单次限购数量'"
            />
          </el-form-item>
        </el-col>
        <el-col v-bind="colProps">
          <el-form-item label="虚拟成团" prop="virtualGroup">
            <el-radio-group v-model="formData.virtualGroup">
              <el-radio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="拼团商品" prop="spuId">
            <el-button :disabled="formLoading" @click="spuSelectRef?.open()">选择商品</el-button>
            <SpuAndSkuList
              ref="spuAndSkuListRef"
              :rule-config="ruleConfig"
              :spu-list="spuList"
              :spu-property-list-p="spuPropertyList"
            >
              <el-table-column align="center" label="拼团价格(元)" min-width="168">
                <template #default="{ row: sku }">
                  <el-input-number
                    v-model="sku.productConfig.combinationPrice"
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
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <SpuSelect ref="spuSelectRef" :isSelectSku="true" @confirm="selectSpu" />
</template>
