<!-- 缺陷类型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcDefectRespVO, MesQcDefectSaveReqVO } from '@/api/mes/qc/defect'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createDefect, getDefect, updateDefect } from '@/api/mes/qc/defect'
import { DICT_TYPE, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'DefectForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}缺陷类型`)
const formLoading = ref(false)
const defaultData: Partial<MesQcDefectRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  level: undefined,
  remark: undefined
}
const formData = ref<Partial<MesQcDefectRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '缺陷编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '缺陷描述不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '检测项类型不能为空', trigger: 'change' }],
  level: [{ required: true, message: '缺陷等级不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 生成缺陷编码 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_DEFECT_CODE)
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDefect(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesQcDefectSaveReqVO
    if (formData.value.id) {
      await updateDefect(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDefect(data)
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
      <el-form-item label="缺陷编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入缺陷编码">
          <template #append>
            <el-button @click="handleGenerateCode"> 生成 </el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="缺陷描述" prop="name">
        <el-input type="textarea" v-model="formData.name" placeholder="请输入缺陷描述" />
      </el-form-item>
      <el-form-item label="检测项类型" prop="type">
        <el-select v-model="formData.type" placeholder="请选择检测项类型" clearable class="!w-1/1">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_INDICATOR_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="缺陷等级" prop="level">
        <el-select v-model="formData.level" placeholder="请选择缺陷等级" clearable class="!w-1/1">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DEFECT_LEVEL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input type="textarea" v-model="formData.remark" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
