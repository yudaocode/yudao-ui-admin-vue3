<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="65%">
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
            <el-button v-if="!isFormUpdate" :disabled="formLoading" @click="spuSelectRef.open()">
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
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { SpuProperty } from '../../../components'
import { SpuAndSkuList, SpuSelect } from '../../../components'
import { cloneDeep } from 'lodash-es'
import type {
  PointActivityRespVO,
  PointActivitySaveReqVO,
  PointProductRespVO
} from '@/api/mall/promotion/point'
import {
  createPointActivity,
  getPointActivity,
  SkuExtension,
  SpuExtension,
  updatePointActivity
} from '@/api/mall/promotion/point'
import { getSpuList } from '@/api/mall/product/spu'
import type { RuleConfig } from '@/views/mall/product/spu/components'
import { getPropertyList } from '@/views/mall/product/spu/components'
import { convertToInteger, formatToFraction } from '@/utils'

defineOptions({ name: 'PromotionSeckillActivityForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formRef = ref<FormInstance>() // 表单 Ref
const isFormUpdate = ref(false) // 是否更新表单

// 半宽表单项的栅格：小屏整行，其余半行
const colProps = { xs: 24, sm: 12, md: 12, lg: 12, xl: 12 }

/** 表单初始数据：新增与每次打开时重置使用 */
const createFormData = (): Recordable => ({
  sort: 0,
  spuId: '',
  remark: ''
})
const formData = ref<Recordable>(createFormData())
// 表单校验
const rules = reactive<FormRules>({
  spuId: [required],
  sort: [required]
})

// ================= 商品选择相关 =================

const spuSelectRef = ref() // 商品和属性选择 Ref
const spuAndSkuListRef = ref() // sku 积分商城商品配置组件Ref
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
const selectSpu = async (spuId: number, skuIds: number[]) => {
  // 加载或保存期间不处理新的选择；商品详情加载完成前保持加载，不可提交
  if (formLoading.value) return
  formLoading.value = true
  try {
    await getSpuDetails(spuId, skuIds)
  } finally {
    formLoading.value = false
  }
}
/**
 * 获取 SPU 详情
 */
const getSpuDetails = async (
  spuId: number,
  skuIds: number[] | undefined,
  products?: PointProductRespVO[]
) => {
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
        product.price = formatToFraction(product.price) as any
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

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  // 上一次的加载或保存未结束时不重新打开，避免旧请求的结果写入新表单
  if (formLoading.value) return
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  await resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = (await getPointActivity(id)) as PointActivityRespVO
      isFormUpdate.value = true
      await getSpuDetails(
        data.spuId!,
        data.products?.map((sku) => sku.skuId),
        data.products
      )
      // 合并接口返回的全部字段（与原表单 setValues 一致：隔离接口对象）
      Object.assign(formData.value, cloneDeep(data))
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  if (!formRef.value || formLoading.value) return
  // 校验与提交期间保持加载，不可重复提交、选择商品或重新打开
  formLoading.value = true
  try {
    // 校验表单
    const valid = await formRef.value.validate()
    // 校验期间已关闭弹窗：不再提交
    if (!valid || !dialogVisible.value) return
    // 获取秒杀商品配置
    const products = cloneDeep(spuAndSkuListRef.value.getSkuConfigs('productConfig'))
    products.forEach((item: SkuExtension['productConfig']) => {
      item.price = convertToInteger(item.price)
    })
    const data = formData.value as PointActivitySaveReqVO
    data.products = products
    // 真正提交
    if (formType.value === 'create') {
      await createPointActivity(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePointActivity(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = async () => {
  spuList.value = []
  spuPropertyList.value = []
  isFormUpdate.value = false
  // 每次打开使用全新的初始数据，不带上一次编辑对象的字段（如 id）
  formData.value = createFormData()
  await nextTick()
  formRef.value?.resetFields()
}
</script>
