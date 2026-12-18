<!-- 条码配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmBarcodeConfigRespVO,
  MesWmBarcodeConfigSaveReqVO
} from '@/api/mes/wm/barcode/config'

import {
  createBarcodeConfig,
  getBarcodeConfig,
  updateBarcodeConfig
} from '@/api/mes/wm/barcode/config'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'BarcodeConfigForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}条码配置`)
const formLoading = ref(false)
const defaultData: Partial<MesWmBarcodeConfigRespVO> = {
  id: undefined,
  format: undefined,
  bizType: undefined,
  contentFormat: '',
  contentExample: '',
  autoGenerateFlag: true,
  defaultTemplate: '',
  status: 0,
  remark: ''
}
const formData = ref<Partial<MesWmBarcodeConfigRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  format: [{ required: true, message: '条码格式不能为空', trigger: 'change' }],
  bizType: [{ required: true, message: '业务类型不能为空', trigger: 'change' }],
  contentFormat: [{ required: true, message: '内容格式模板不能为空', trigger: 'blur' }],
  autoGenerateFlag: [{ required: true, message: '是否自动生成不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getBarcodeConfig(id)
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesWmBarcodeConfigSaveReqVO
    if (formData.value.id) {
      await updateBarcodeConfig(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createBarcodeConfig(data)
      message.success(t('common.createSuccess'))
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="条码格式" prop="format">
        <el-select v-model="formData.format" placeholder="请选择条码格式" class="!w-1/1">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_BARCODE_FORMAT)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="业务类型" prop="bizType">
        <el-select
          v-model="formData.bizType"
          placeholder="请选择业务类型"
          class="!w-1/1"
          :disabled="!!formData.id"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="内容格式模板" prop="contentFormat">
        <el-input
          v-model="formData.contentFormat"
          placeholder="支持{BUSINESSCODE}占位符，如：WH-{BUSINESSCODE}"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="内容样例" prop="contentExample">
        <el-input v-model="formData.contentExample" placeholder="如：WH-WH001" class="!w-1/1" />
      </el-form-item>
      <el-form-item label="自动生成" prop="autoGenerateFlag">
        <el-switch v-model="formData.autoGenerateFlag" />
      </el-form-item>
      <el-form-item label="默认打印模板" prop="defaultTemplate">
        <el-input
          v-model="formData.defaultTemplate"
          placeholder="打印模板编码，留空使用原条码打印"
          clearable
          maxlength="50"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
