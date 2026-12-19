<script setup lang="ts">
import type { OaSupplyApplyRespVO, OaSupplyApplySaveReqVO } from '@/api/oa/supply/apply'
import type { OaSupplyItemRespVO } from '@/api/oa/supply/item'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDate } from '@/utils/date'
import { createSupplyApply, getSupplyApply, updateSupplyApply } from '@/api/oa/supply/apply'
import { OaSupplyItemSelect } from '@/views/oa/supply/item/components'

defineOptions({ name: 'OaSupplyApplyForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaSupplyApplyRespVO>({ items: [], fileUrls: [] })
const formRules = reactive({
  applyTime: [{ required: true, message: '领用日期不能为空', trigger: 'change' }],
  useType: [{ required: true, message: '使用类型不能为空', trigger: 'change' }],
  pickupMethod: [{ required: true, message: '领取方式不能为空', trigger: 'change' }],
  reason: [{ required: true, whitespace: true, message: '申请事由不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const itemSelectRef = ref<InstanceType<typeof OaSupplyItemSelect>>()

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getSupplyApply(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 选择领用物品 */
function handleSelectItem(item: OaSupplyItemRespVO) {
  if (formData.value.items!.some((row) => row.itemId === item.id)) {
    message.warning('该物品已添加')
    return
  }
  formData.value.items!.push({
    itemId: item.id,
    itemName: item.name,
    model: item.model,
    unit: item.unit,
    manageType: item.manageType,
    applyQuantity: 1
  })
}

/** 保存申请，草稿仅表示尚未提交审批 */
async function submitForm() {
  // 1. 校验表单和领用数量
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.items?.length) {
    return message.warning('请添加领用明细')
  }
  const items: NonNullable<OaSupplyApplySaveReqVO['items']> = []
  for (const item of formData.value.items) {
    if (item.itemId === undefined) {
      return message.warning('办公用品不能为空')
    }
    if (!item.applyQuantity || item.applyQuantity < 1) {
      return message.warning('请填写每行领用数量，数量不能小于 1')
    }
    items.push({ itemId: item.itemId, applyQuantity: item.applyQuantity })
  }

  // 2. 保存申请
  formLoading.value = true
  try {
    const data: OaSupplyApplySaveReqVO = {
      id: formData.value.id,
      applyTime: formData.value.applyTime,
      useType: formData.value.useType,
      pickupMethod: formData.value.pickupMethod,
      reason: formData.value.reason,
      fileUrls: formData.value.fileUrls,
      remark: formData.value.remark,
      items
    }
    if (formData.value.id) {
      await updateSupplyApply(data)
    } else {
      formData.value.id = await createSupplyApply(data)
    }
    message.success('保存成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    applyTime: formatDate(new Date(), 'YYYY-MM-DD 00:00:00'),
    useType: 1,
    pickupMethod: 1,
    items: [],
    fileUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1000px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="单据编号">
        <el-input v-model="formData.no" placeholder="保存后自动生成" disabled />
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="领用日期" prop="applyTime">
            <el-date-picker
              v-model="formData.applyTime"
              type="date"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择领用日期"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="使用类型" prop="useType">
            <el-select v-model="formData.useType" placeholder="请选择使用类型" class="!w-full">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_USE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="领取方式" prop="pickupMethod">
            <el-select v-model="formData.pickupMethod" placeholder="请选择领取方式" class="!w-full">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_SUPPLY_PICKUP_METHOD)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="申请事由" prop="reason">
        <el-input
          v-model="formData.reason"
          type="textarea"
          placeholder="请输入申请事由"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          placeholder="请输入备注"
          maxlength="500"
        />
      </el-form-item>
      <el-form-item label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="10" :max-size="20" />
      </el-form-item>
      <!-- 领用明细 -->
      <div class="mb-3 flex items-center justify-between">
        <span class="font-bold">领用明细</span>
        <el-button type="primary" plain @click="itemSelectRef?.open()">
          <Icon icon="ep:plus" /> 添加办公用品
        </el-button>
      </div>
      <el-table :data="formData.items" border show-overflow-tooltip>
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column label="物品名称" prop="itemName" min-width="160" />
        <el-table-column label="规格型号" prop="model" min-width="120" />
        <el-table-column label="计量单位" prop="unit" width="90" align="center" />
        <el-table-column label="管理类型" width="110" align="center">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.OA_SUPPLY_MANAGE_TYPE" :value="row.manageType" />
          </template>
        </el-table-column>
        <el-table-column label="领用数量" width="140">
          <template #default="{ row }">
            <el-input-number
              v-model="row.applyQuantity"
              :min="1"
              :precision="0"
              size="small"
              class="!w-full"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ $index }">
            <el-button link type="danger" @click="formData.items!.splice($index, 1)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保 存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <OaSupplyItemSelect ref="itemSelectRef" @select="handleSelectItem" />
</template>
