<!-- 商品发布 - 库存价格 -->
<script lang="ts" setup>
import type { PropType } from 'vue'

import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'
import type { PropertyAndValues, RuleConfig } from '@/views/mall/product/spu/components/index'
import type { FormInstance } from 'element-plus'

import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'
import { SkuList } from '@/views/mall/product/spu/components/index'
import { getPropertyList } from '@/views/mall/utils'

import ProductAttributes from './product-attributes.vue'
import ProductPropertyAddForm from './product-property-add-form.vue'

defineOptions({ name: 'ProductSpuSkuForm' })

const props = defineProps({
  propFormData: {
    type: Object as PropType<Partial<ProductSpuSaveReqVO>>,
    default: () => {}
  },
  isDetail: { type: Boolean, default: false } // 是否作为详情组件
})
const emit = defineEmits<{ 'update:activeName': [value: string] }>()

const message = useMessage()

const ruleConfig: RuleConfig[] = [
  {
    name: 'stock',
    rule: (arg) => arg >= 0,
    message: '商品库存必须大于等于 1 ！！！'
  },
  {
    name: 'price',
    rule: (arg) => arg >= 0.01,
    message: '商品销售价格必须大于等于 0.01 元！！！'
  },
  {
    name: 'marketPrice',
    rule: (arg) => arg >= 0.01,
    message: '商品市场价格必须大于等于 0.01 元！！！'
  },
  {
    name: 'costPrice',
    rule: (arg) => arg >= 0.01,
    message: '商品成本价格必须大于等于 0.00 元！！！'
  }
] // sku 相关属性校验规则
const formLoading = ref(false)
const attributesAddFormRef = ref<InstanceType<typeof ProductPropertyAddForm>>() // 添加商品属性表单
const formRef = ref<FormInstance>()
const propertyList = ref<PropertyAndValues[]>([])
const skuListRef = ref<InstanceType<typeof SkuList>>()
const formData = reactive<Partial<ProductSpuSaveReqVO>>({
  specType: false, // 商品规格
  subCommissionType: false, // 分销类型
  skus: []
})
const { required } = useValidator()
const rules = reactive({
  specType: [required()],
  subCommissionType: [required()]
})

/** 表单校验 */
async function validate() {
  try {
    // 校验 sku
    if (!skuListRef.value) {
      throw new Error('SKU 列表未加载')
    }
    skuListRef.value.validateSku()
  } catch (e) {
    message.error('【库存价格】不完善，请填写相关信息')
    emit('update:activeName', 'sku')
    throw e // 目的截断之后的校验
  }
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    message.error('【库存价格】不完善，请填写相关信息')
    emit('update:activeName', 'sku')
    return false
  }
  // 校验通过更新数据
  Object.assign(props.propFormData, formData)
  return true
}

/** 切换分销类型 */
function changeSubCommissionType() {
  // 默认为零，类型切换后也要重置为零
  for (const item of formData.skus!) {
    item.firstBrokeragePrice = 0
    item.secondBrokeragePrice = 0
  }
}

/** 切换商品规格 */
function onChangeSpec() {
  // 重置商品属性列表
  propertyList.value = []
  // 重置sku列表
  formData.skus = [
    {
      name: '', // SKU 名称，提交时会自动使用 SPU 名称
      price: 0,
      marketPrice: 0,
      costPrice: 0,
      barCode: '',
      picUrl: '',
      stock: 0,
      weight: 0,
      volume: 0,
      firstBrokeragePrice: 0,
      secondBrokeragePrice: 0
    }
  ]
}

/** 按属性列表生成 SKU */
function generateSkus(propertyList: any[]) {
  skuListRef.value?.generateTableData(propertyList)
}

watch(
  () => props.propFormData,
  (data) => {
    if (!data) {
      return
    }
    assignExistingKeys(formData, data)
    // 将 SKU 的属性，整理成 PropertyAndValues 数组
    propertyList.value = getPropertyList(data)
  },
  {
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <el-form
    ref="formRef"
    v-loading="formLoading"
    :disabled="isDetail"
    :model="formData"
    :rules="rules"
    label-width="120px"
  >
    <el-form-item label="分销类型" prop="subCommissionType">
      <el-radio-group
        v-model="formData.subCommissionType"
        class="w-80"
        @change="changeSubCommissionType"
      >
        <el-radio :value="false">默认设置</el-radio>
        <el-radio :value="true" class="radio">单独设置</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="商品规格" prop="specType">
      <el-radio-group v-model="formData.specType" class="w-80" @change="onChangeSpec">
        <el-radio :value="false" class="radio">单规格</el-radio>
        <el-radio :value="true">多规格</el-radio>
      </el-radio-group>
    </el-form-item>
    <!-- 多规格添加-->
    <el-form-item v-if="!formData.specType">
      <SkuList
        ref="skuListRef"
        :prop-form-data="formData"
        :property-list="propertyList"
        :rule-config="ruleConfig"
      />
    </el-form-item>
    <el-form-item v-if="formData.specType" label="商品属性">
      <el-button class="mb-10px mr-15px" @click="attributesAddFormRef?.open()">添加属性</el-button>
      <ProductAttributes
        :is-detail="isDetail"
        :property-list="propertyList"
        @success="generateSkus"
      />
    </el-form-item>
    <template v-if="formData.specType && propertyList.length > 0">
      <el-form-item v-if="!isDetail" label="批量设置">
        <SkuList :is-batch="true" :prop-form-data="formData" :property-list="propertyList" />
      </el-form-item>
      <el-form-item label="规格列表">
        <SkuList
          ref="skuListRef"
          :is-detail="isDetail"
          :prop-form-data="formData"
          :property-list="propertyList"
          :rule-config="ruleConfig"
        />
      </el-form-item>
    </template>
  </el-form>

  <!-- 商品属性添加 Form 表单 -->
  <ProductPropertyAddForm ref="attributesAddFormRef" :propertyList="propertyList" />
</template>
