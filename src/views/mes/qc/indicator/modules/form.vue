<!-- 质检指标新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcIndicatorRespVO, MesQcIndicatorSaveReqVO } from '@/api/mes/qc/indicator'
import type { DictTypeSimpleRespVO } from '@/api/system/dict/dict.type'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createIndicator, getIndicator, updateIndicator } from '@/api/mes/qc/indicator'
import { getSimpleDictTypeList } from '@/api/system/dict/dict.type'
import { DICT_TYPE, MesAutoCodeRuleCode, MesQcResultValueType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'IndicatorForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}质检指标`)
const formLoading = ref(false)
const defaultData: Partial<MesQcIndicatorRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  tool: undefined,
  resultType: undefined,
  resultSpecification: undefined,
  remark: undefined
}
const formData = ref<Partial<MesQcIndicatorRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '检测项编码不能为空', trigger: 'blur' },
    { max: 64, message: '检测项编码长度不能超过 64 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '检测项名称不能为空', trigger: 'blur' },
    { max: 100, message: '检测项名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  type: [{ required: true, message: '检测项类型不能为空', trigger: 'change' }],
  resultType: [{ required: true, message: '结果值类型不能为空', trigger: 'change' }],
  resultSpecification: [{ required: true, message: '结果值属性不能为空', trigger: 'change' }],
  remark: [{ max: 250, message: '备注长度不能超过 250 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const dictTypeList = ref<DictTypeSimpleRespVO[]>([])

/** 生成检测项编码 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_INDICATOR_CODE)
}

/** 结果值类型变更时清空结果值属性 */
function handleResultTypeChange() {
  formData.value.resultSpecification = undefined
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 加载字典类型列表（供 DICT 类型选择使用）
  if (dictTypeList.value.length === 0) {
    dictTypeList.value = await getSimpleDictTypeList()
  }
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getIndicator(id)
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
    const data = formData.value as MesQcIndicatorSaveReqVO
    if (formData.value.id) {
      await updateIndicator(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createIndicator(data)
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
      <el-form-item label="检测项编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入检测项编码" :maxlength="64">
          <template #append>
            <el-button @click="handleGenerateCode"> 生成 </el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="检测项名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入检测项名称" :maxlength="100" />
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
      <el-form-item label="检测工具" prop="tool">
        <el-input v-model="formData.tool" placeholder="请输入检测工具" :maxlength="100" />
      </el-form-item>
      <el-form-item label="结果值类型" prop="resultType">
        <el-select
          v-model="formData.resultType"
          placeholder="请选择结果值类型"
          clearable
          class="!w-1/1"
          @change="handleResultTypeChange"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_RESULT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <!-- 动态显示：FILE 类型 -->
      <el-form-item
        v-if="formData.resultType === MesQcResultValueType.FILE"
        label="文件类型"
        prop="resultSpecification"
      >
        <el-radio-group v-model="formData.resultSpecification">
          <el-radio label="IMG">图片/照片</el-radio>
          <el-radio label="FILE">文件</el-radio>
        </el-radio-group>
      </el-form-item>
      <!-- 动态显示：DICT 类型 -->
      <el-form-item
        v-else-if="formData.resultType === MesQcResultValueType.DICT"
        label="字典类型"
        prop="resultSpecification"
      >
        <el-select
          v-model="formData.resultSpecification"
          placeholder="请选择字典类型"
          filterable
          class="!w-1/1"
        >
          <el-option
            v-for="dictType in dictTypeList"
            :key="dictType.type"
            :label="dictType.name"
            :value="dictType.type"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          type="textarea"
          v-model="formData.remark"
          placeholder="请输入备注"
          :maxlength="250"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
