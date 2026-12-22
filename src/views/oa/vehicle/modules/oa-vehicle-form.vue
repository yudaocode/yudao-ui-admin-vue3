<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaVehicleSaveReqVO } from '@/api/oa/vehicle'
import { DeptSelect } from '@/views/system/dept/components'
import { DICT_TYPE, OA_VEHICLE_STATUS } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { createVehicle, getVehicle, updateVehicle } from '@/api/oa/vehicle'

defineOptions({ name: 'OaVehicleForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaVehicleSaveReqVO>({ picUrl: '' })

const formRules = reactive<FormRules>({
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
  no: [
    { required: true, message: '车牌号不能为空', trigger: 'blur' },
    { max: 32, message: '车牌号长度不能超过 32 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '车辆名称不能为空', trigger: 'blur' },
    { max: 128, message: '车辆名称长度不能超过 128 个字符', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '车型不能为空', trigger: 'blur' },
    { max: 64, message: '车型长度不能超过 64 个字符', trigger: 'blur' }
  ],
  seatCount: [{ required: true, message: '座位数不能为空', trigger: 'change' }],
  barePrice: [{ required: true, message: '裸车价格不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时加载已有信息
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getVehicle(id)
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
  // 1. 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 2. 保存基础信息
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createVehicle(formData.value)
    } else {
      await updateVehicle(formData.value)
    }
    message.success('操作成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    no: '',
    name: '',
    deptId: undefined,
    status: OA_VEHICLE_STATUS.IDLE,
    type: '',
    category: '',
    brandModel: '',
    seatCount: undefined,
    barePrice: undefined,
    compulsoryInsuranceExpireTime: undefined,
    commercialInsuranceExpireTime: undefined,
    inspectionExpireTime: undefined,
    picUrl: '',
    sort: 0,
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="所属部门" prop="deptId">
            <DeptSelect v-model="formData.deptId" class="!w-full" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车牌号" prop="no">
            <ElInput v-model="formData.no" placeholder="请输入车牌号" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="车辆名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入车辆名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElSelect v-model="formData.status" placeholder="请选择状态">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_VEHICLE_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="车型" prop="type">
            <ElInput v-model="formData.type" placeholder="请输入车型" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车辆分类" prop="category">
            <ElSelect v-model="formData.category" placeholder="请选择车辆分类" clearable>
              <ElOption
                v-for="dict in getStringDictOptions(DICT_TYPE.OA_VEHICLE_CATEGORY)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="品牌型号" prop="brandModel">
            <ElInput v-model="formData.brandModel" placeholder="请输入品牌型号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="座位数" prop="seatCount">
            <ElInputNumber
              v-model="formData.seatCount"
              :min="1"
              :precision="0"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="裸车价格（元）" prop="barePrice">
            <ElInputNumber
              v-model="formData.barePrice"
              :min="0"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="交强险到期时间" prop="compulsoryInsuranceExpireTime">
            <ElDatePicker
              v-model="formData.compulsoryInsuranceExpireTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择交强险到期时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="商业险到期时间" prop="commercialInsuranceExpireTime">
            <ElDatePicker
              v-model="formData.commercialInsuranceExpireTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择商业险到期时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="年检到期时间" prop="inspectionExpireTime">
            <ElDatePicker
              v-model="formData.inspectionExpireTime"
              type="datetime"
              value-format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择年检到期时间"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="车辆照片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="显示顺序" prop="sort">
            <ElInputNumber
              v-model="formData.sort"
              :min="0"
              :precision="0"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" :rows="3" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
