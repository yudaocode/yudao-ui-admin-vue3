<!-- TMS 价格协议新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsPriceAgreementItemSaveReqVO,
  TmsPriceAgreementSaveReqVO
} from '@/api/tms/order/price-agreement'

import {
  createPriceAgreement,
  getPriceAgreement,
  updatePriceAgreement
} from '@/api/tms/order/price-agreement'
import { cloneDeep } from '@/utils'
import { DICT_TYPE, TmsFeeDirectionEnum, TmsPriceTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { AreaCascader } from '@/views/system/area/components'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { CustomerSelect } from '@/views/tms/md/customer/components'

defineOptions({ name: 'TmsPriceAgreementForm' })

const LONG_TERM_DATE = '2099-12-31' // 长期有效的结束日期

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}价格协议`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultItem: Partial<TmsPriceAgreementItemSaveReqVO> = {
  priceType: TmsPriceTypeEnum.WEIGHT,
  measureMin: 0
}
const defaultData: Omit<Partial<TmsPriceAgreementSaveReqVO>, 'items'> & {
  items: Partial<TmsPriceAgreementItemSaveReqVO>[]
} = {
  items: [defaultItem]
}
const formData = ref<typeof defaultData>(cloneDeep(defaultData)) // 单价以元为单位
const formRules = reactive<FormRules>({
  direction: [{ required: true, message: '协议方向不能为空', trigger: 'change' }],
  partnerId: [{ required: true, message: '往来对象不能为空', trigger: 'change' }],
  name: [{ required: true, message: '协议名称不能为空', trigger: 'blur' }],
  effectiveStartDate: [{ required: true, message: '开始日期不能为空', trigger: 'change' }],
  effectiveEndDate: [{ required: true, message: '结束日期不能为空', trigger: 'change' }]
})
const isReceivable = computed(() => formData.value.direction === TmsFeeDirectionEnum.RECEIVABLE)

/** 打开表单 */
async function open(direction: number, id?: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.direction = direction
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getPriceAgreement(id)
    if (!data) {
      message.error('价格协议不存在')
      dialogVisible.value = false
      return
    }
    formData.value = {
      ...data,
      items: (data.items || []).map((item) => ({
        ...item,
        unitPrice: fenToYuan(item.unitPrice)
      }))
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 添加线路 */
function handleAddLine() {
  formData.value.items.push({ ...defaultItem })
}

/** 在当前行后添加阶梯：同一线路，下限默认取当前行的上限 */
function handleAddTier(index: number) {
  const item = formData.value.items[index]
  formData.value.items.splice(index + 1, 0, {
    ...item,
    id: undefined,
    measureMin: item.measureMax ?? item.measureMin,
    measureMax: undefined,
    unitPrice: undefined
  })
}

/** 复制行 */
function handleCopy(index: number) {
  formData.value.items.splice(index + 1, 0, { ...formData.value.items[index], id: undefined })
}

/** 移除行 */
function handleRemove(index: number) {
  formData.value.items.splice(index, 1)
}

/** 一口价不允许阶梯 */
function handlePriceTypeChange(item: Partial<TmsPriceAgreementItemSaveReqVO>) {
  if (item.priceType === TmsPriceTypeEnum.FIXED) {
    item.measureMin = 0
    item.measureMax = undefined
  }
}

/** 单价的单位 */
function getUnit(priceType?: number) {
  if (priceType === TmsPriceTypeEnum.WEIGHT) {
    return '元/吨'
  }
  if (priceType === TmsPriceTypeEnum.VOLUME) {
    return '元/方'
  }
  return priceType === TmsPriceTypeEnum.COUNT ? '元/件' : '元/车'
}

/** 切换方向时清空往来对象 */
function handleDirectionChange() {
  formData.value.partnerId = undefined
}

/** 提交表单，enable 为 true 时保存后立即启用 */
async function submitForm(enable: boolean) {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      enable,
      items: formData.value.items.map((item, index) => ({
        ...item,
        sort: index,
        unitPrice: yuanToFen(item.unitPrice!)
      }))
    } as TmsPriceAgreementSaveReqVO
    if (data.id) {
      await updatePriceAgreement(data)
    } else {
      await createPriceAgreement(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1200px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="协议方向" prop="direction">
            <ElRadioGroup
              v-model="formData.direction"
              :disabled="!!formData.id"
              @change="handleDirectionChange"
            >
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_FEE_DIRECTION)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="isReceivable ? '货主' : '承运商'" prop="partnerId">
            <CustomerSelect
              v-if="isReceivable"
              v-model="formData.partnerId"
              :disabled="!!formData.id"
            />
            <CarrierSelect v-else v-model="formData.partnerId" :disabled="!!formData.id" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="协议名称" prop="name">
            <ElInput v-model="formData.name" maxlength="128" placeholder="请输入协议名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="开始日期" prop="effectiveStartDate">
            <ElDatePicker
              v-model="formData.effectiveStartDate"
              class="!w-1/1"
              placeholder="请选择开始日期"
              type="date"
              value-format="YYYY-MM-DD"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结束日期" prop="effectiveEndDate">
            <div class="w-1/1 flex gap-8px">
              <ElDatePicker
                v-model="formData.effectiveEndDate"
                class="flex-1"
                placeholder="请选择结束日期"
                type="date"
                value-format="YYYY-MM-DD"
              />
              <ElButton @click="formData.effectiveEndDate = LONG_TERM_DATE">长期</ElButton>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" maxlength="500" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <div class="mb-8px flex items-center justify-between">
            <span>
              <Tooltip
                message="同一线路、货类和车型只能用一种计价方式；阶梯不能重叠，含下限不含上限，按命中档全量计价"
                title="线路价格"
              />
            </span>
            <ElButton plain type="primary" @click="handleAddLine">
              <Icon class="mr-5px" icon="ep:plus" />
              添加线路
            </ElButton>
          </div>
          <ElTable :data="formData.items" border>
            <ElTableColumn label="始发地" min-width="150">
              <template #default="{ row }">
                <AreaCascader
                  v-model="row.startAreaId"
                  :selectable-levels="[2, 3, 4]"
                  check-strictly
                  placeholder="不限"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="目的地" min-width="150">
              <template #default="{ row }">
                <AreaCascader
                  v-model="row.endAreaId"
                  :selectable-levels="[2, 3, 4]"
                  check-strictly
                  placeholder="不限"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="货物类型" width="110">
              <template #default="{ row }">
                <ElSelect v-model="row.goodsType" clearable placeholder="不限">
                  <ElOption
                    v-for="dict in getIntDictOptions(DICT_TYPE.TMS_GOODS_TYPE)"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </ElSelect>
              </template>
            </ElTableColumn>
            <ElTableColumn label="车型" width="110">
              <template #default="{ row }">
                <ElSelect v-model="row.vehicleType" clearable placeholder="不限">
                  <ElOption
                    v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_TYPE)"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </ElSelect>
              </template>
            </ElTableColumn>
            <ElTableColumn label="计价方式" width="105">
              <template #default="{ row }">
                <ElSelect v-model="row.priceType" @change="handlePriceTypeChange(row)">
                  <ElOption
                    v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PRICE_TYPE)"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </ElSelect>
              </template>
            </ElTableColumn>
            <ElTableColumn label="下限(含)" width="100">
              <template #default="{ row }">
                <ElInputNumber
                  v-model="row.measureMin"
                  :controls="false"
                  :disabled="row.priceType === TmsPriceTypeEnum.FIXED"
                  :min="0"
                  :precision="3"
                  class="!w-1/1"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="上限(不含)" width="100">
              <template #default="{ row }">
                <ElInputNumber
                  v-model="row.measureMax"
                  :controls="false"
                  :disabled="row.priceType === TmsPriceTypeEnum.FIXED"
                  :min="0"
                  :precision="3"
                  class="!w-1/1"
                  placeholder="无上限"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="单价" width="150">
              <template #default="{ row, $index }">
                <ElFormItem
                  :prop="`items.${$index}.unitPrice`"
                  :rules="[{ required: true, message: '单价不能为空', trigger: 'blur' }]"
                  class="!mb-0"
                  label-width="0"
                >
                  <div class="w-1/1 flex items-center gap-4px">
                    <ElInputNumber
                      v-model="row.unitPrice"
                      :controls="false"
                      :min="0"
                      :precision="2"
                      class="flex-1 !w-80px"
                    />
                    <span class="whitespace-nowrap text-12px">{{ getUnit(row.priceType) }}</span>
                  </div>
                </ElFormItem>
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" fixed="right" label="操作" width="160">
              <template #default="{ row, $index }">
                <ElButton
                  v-if="row.priceType !== TmsPriceTypeEnum.FIXED"
                  link
                  type="primary"
                  @click="handleAddTier($index)"
                >
                  加阶梯
                </ElButton>
                <ElButton link type="primary" @click="handleCopy($index)">复制</ElButton>
                <ElButton
                  :disabled="formData.items.length === 1"
                  link
                  type="danger"
                  @click="handleRemove($index)"
                >
                  移除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm(false)">
        仅保存（停用）
      </ElButton>
      <ElButton
        v-if="!formData.id"
        v-hasPermi="['tms:price-agreement:update-status']"
        :disabled="formLoading"
        type="success"
        @click="submitForm(true)"
      >
        保存并启用
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
