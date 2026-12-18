<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'
import type { OaVehicleRespVO } from '@/api/oa/vehicle'
import { createVehicleApply, getVehicleApply, updateVehicleApply } from '@/api/oa/vehicle/apply'
import { OaVehicleSelect } from '@/views/oa/vehicle/components'

defineOptions({ name: 'OaVehicleApplyForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaVehicleApplyRespVO>({ fileUrls: [] })
const formRules = reactive<FormRules>({
  vehicleId: [{ required: true, message: '车辆不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '预计出车时间不能为空', trigger: 'change' }],
  endTime: [{ required: true, message: '预计回车时间不能为空', trigger: 'change' }],
  startLocation: [{ required: true, message: '出车地点不能为空', trigger: 'blur' }],
  endLocation: [{ required: true, message: '预计回车地点不能为空', trigger: 'blur' }],
  reason: [{ required: true, message: '用车事由不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  formLoading.value = true
  try {
    // 修改时加载原单据及附件
    if (id) {
      formData.value.id = id
      formData.value = await getVehicleApply(id)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 回填选中的车牌号 */
function handleVehicleSelected(vehicle?: OaVehicleRespVO) {
  formData.value.vehicleNo = vehicle?.no
}

/** 提交表单 */
async function submitForm() {
  // 1.1 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }
  // 1.2 校验预计回车时间晚于出车时间
  if (formData.value.startTime! >= formData.value.endTime!) {
    message.warning('预计回车时间必须晚于预计出车时间')
    return
  }
  // 2. 保存草稿，提交审批由列表单独操作
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createVehicleApply(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateVehicleApply(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    fileUrls: [],
    id: undefined,
    no: '',
    vehicleId: undefined,
    vehicleNo: undefined,
    startTime: undefined,
    endTime: undefined,
    startLocation: '',
    endLocation: '',
    passenger: '',
    reason: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-form-item label="申请单号">
        <el-input v-model="formData.no" placeholder="保存后自动生成" disabled />
      </el-form-item>
      <el-form-item label="车辆" prop="vehicleId">
        <OaVehicleSelect
          v-model="formData.vehicleId"
          :selected-vehicle="{ id: formData.vehicleId, no: formData.vehicleNo }"
          @change="handleVehicleSelected"
        />
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="预计出车时间" prop="startTime">
            <el-date-picker
              v-model="formData.startTime"
              type="datetime"
              value-format="x"
              placeholder="请选择出车时间"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="预计回车时间" prop="endTime">
            <el-date-picker
              v-model="formData.endTime"
              type="datetime"
              value-format="x"
              placeholder="请选择回车时间"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="出车地点" prop="startLocation">
            <el-input
              v-model="formData.startLocation"
              placeholder="请输入出车地点"
              maxlength="255"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="预计回车地点" prop="endLocation">
            <el-input v-model="formData.endLocation" placeholder="请输入回车地点" maxlength="255" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="随行人" prop="passenger">
        <el-input v-model="formData.passenger" placeholder="请输入随行人" maxlength="500" />
      </el-form-item>
      <el-form-item label="用车事由" prop="reason">
        <el-input
          v-model="formData.reason"
          type="textarea"
          :rows="3"
          placeholder="请输入用车事由"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          :rows="2"
          placeholder="请输入备注"
          maxlength="500"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
