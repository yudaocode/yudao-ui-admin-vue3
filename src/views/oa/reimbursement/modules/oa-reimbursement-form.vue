<script setup lang="ts">
import type { OaReimbursementRespVO } from '@/api/oa/reimbursement'
import type { FormInstance, FormRules } from 'element-plus'
import { createReimbursement, getReimbursement, updateReimbursement } from '@/api/oa/reimbursement'
import { UserSelect } from '@/views/system/user/components'
import { formatFenToYuan, yuanToFen } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'OaReimbursementForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaReimbursementRespVO>({ items: [], fileUrls: [] })
const formRules = reactive<FormRules>({
  customerName: [{ required: true, message: '相关客户不能为空', trigger: 'blur' }],
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  urgency: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
  witnessUserId: [{ required: true, message: '证明人不能为空', trigger: 'change' }],
  paymentMethod: [{ required: true, message: '报销方式不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '申请原因不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const totalPrice = computed(() => {
  const totalFen = (formData.value.items || []).reduce(
    (total, item) => total + yuanToFen(item.price ?? 0),
    0
  )
  return formatFenToYuan(totalFen)
})
const invoiceCount = computed(() =>
  (formData.value.items || []).reduce((total, item) => total + (item.invoiceCount || 0), 0)
)

/** 新增费用明细 */
function addItem() {
  formData.value.items!.push({ invoiceCount: 0, price: 0 })
}

/** 删除费用明细 */
function deleteItem(index: number) {
  formData.value.items!.splice(index, 1)
}

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getReimbursement(id)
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
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.items?.length) {
    message.warning('报销明细不能为空')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createReimbursement(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateReimbursement(formData.value)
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
function resetForm() {
  formData.value = { items: [], fileUrls: [] }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1100px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-form-item label="标题" prop="title">
        <el-input v-model="formData.title" placeholder="请输入标题" maxlength="255" />
      </el-form-item>
      <el-form-item label="紧急程度" prop="urgency">
        <el-select v-model="formData.urgency" placeholder="请选择紧急程度" class="!w-full">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_APPLY_URGENCY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="证明人" prop="witnessUserId">
        <UserSelect v-model="formData.witnessUserId" placeholder="请选择证明人" />
      </el-form-item>
      <el-form-item label="相关客户" prop="customerName">
        <el-input v-model="formData.customerName" placeholder="请输入相关客户" maxlength="255" />
      </el-form-item>
      <el-form-item label="报销方式" prop="paymentMethod">
        <el-select v-model="formData.paymentMethod" placeholder="请选择报销方式" class="!w-full">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_REIMBURSEMENT_PAYMENT_METHOD)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="申请原因" prop="reason">
        <el-input
          v-model="formData.reason"
          maxlength="5000"
          placeholder="请输入申请原因"
          type="textarea"
          :rows="3"
        />
      </el-form-item>
      <el-form-item label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" :show-description="false" />
      </el-form-item>
      <!-- 报销费用明细 -->
      <div class="mb-12px flex items-center justify-between">
        <span class="font-bold">报销明细</span>
        <el-button type="primary" plain @click="addItem">新增明细</el-button>
      </div>
      <el-table :data="formData.items" border>
        <el-table-column type="index" label="序号" width="60" />
        <el-table-column label="费用发生时间" min-width="210">
          <template #default="{ row, $index }">
            <el-form-item
              :prop="`items.${$index}.expenseTime`"
              :label-width="0"
              :rules="[{ required: true, message: '费用发生时间不能为空', trigger: 'change' }]"
              class="!mb-0"
            >
              <el-date-picker
                v-model="row.expenseTime"
                type="datetime"
                value-format="x"
                placeholder="请选择费用时间"
                class="!w-full"
              />
            </el-form-item>
          </template>
        </el-table-column>
        <el-table-column label="费用类型" min-width="160">
          <template #default="{ row, $index }">
            <el-form-item
              :prop="`items.${$index}.expenseType`"
              :label-width="0"
              :rules="[{ required: true, message: '费用类型不能为空', trigger: 'change' }]"
              class="!mb-0"
            >
              <el-select v-model="row.expenseType" placeholder="请选择费用类型">
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.OA_EXPENSE_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
          </template>
        </el-table-column>
        <el-table-column label="费用说明" min-width="160">
          <template #default="{ row, $index }">
            <el-form-item
              :prop="`items.${$index}.description`"
              :label-width="0"
              :rules="[
                { required: true, whitespace: true, message: '费用说明不能为空', trigger: 'blur' }
              ]"
              class="!mb-0"
            >
              <el-input v-model="row.description" placeholder="请输入费用说明" />
            </el-form-item>
          </template>
        </el-table-column>
        <el-table-column label="票据张数" min-width="160">
          <template #default="{ row, $index }">
            <el-form-item
              :prop="`items.${$index}.invoiceCount`"
              :label-width="0"
              :rules="[
                { required: true, message: '票据张数不能为空', trigger: 'blur' },
                { pattern: /^\d+$/, message: '票据张数必须是非负整数', trigger: 'blur' }
              ]"
              class="!mb-0"
            >
              <el-input-number
                v-model="row.invoiceCount"
                :min="0"
                :precision="0"
                :max="2147483647"
                controls-position="right"
                class="!w-full"
              />
            </el-form-item>
          </template>
        </el-table-column>
        <el-table-column label="报销金额" min-width="160">
          <template #default="{ row, $index }">
            <el-form-item
              :prop="`items.${$index}.price`"
              :label-width="0"
              :rules="[
                { required: true, message: '报销金额不能为空', trigger: 'blur' },
                {
                  pattern: /^\d+(?:\.\d{1,2})?$/,
                  message: '报销金额不能小于 0，且最多 2 位小数',
                  trigger: 'blur'
                }
              ]"
              class="!mb-0"
            >
              <el-input-number
                v-model="row.price"
                :min="0"
                :precision="2"
                :max="9999999999999999.99"
                controls-position="right"
                class="!w-full"
              />
            </el-form-item>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="75">
          <template #default="{ $index }">
            <el-button link type="danger" @click="deleteItem($index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="my-12px text-right">
        票据合计：{{ invoiceCount }} 张；金额合计：{{ totalPrice }} 元
      </div>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保 存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
