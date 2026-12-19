<!-- 编码规则新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesMdAutoCodeRuleRespVO,
  MesMdAutoCodeRuleSaveReqVO
} from '@/api/mes/md/auto-code/rule'

import {
  createAutoCodeRule,
  getAutoCodeRule,
  updateAutoCodeRule
} from '@/api/mes/md/auto-code/rule'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'

import AutoCodePartList from './part-list.vue'

defineOptions({ name: 'AutoCodeRuleForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const activeTab = ref('parts')
const defaultData: Partial<MesMdAutoCodeRuleRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  description: undefined,
  maxLength: undefined,
  padded: false,
  paddedChar: undefined,
  paddedMethod: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdAutoCodeRuleRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '规则编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '规则名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  maxLength: [{ required: true, message: '最大长度不能为空', trigger: 'blur' }],
  padded: [{ required: true, message: '是否补齐不能为空', trigger: 'change' }],
  paddedChar: [{ required: true, message: '补齐字符不能为空', trigger: 'blur' }],
  paddedMethod: [{ required: true, message: '补齐方式不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  activeTab.value = 'parts'
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getAutoCodeRule(id)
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdAutoCodeRuleSaveReqVO
    if (!formData.value.id) {
      await createAutoCodeRule(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateAutoCodeRule(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1000px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="规则编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入规则编码" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="规则名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入规则名称" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="规则描述" prop="description">
            <el-input v-model="formData.description" placeholder="请输入规则描述" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="最大长度" prop="maxLength">
            <el-input-number
              v-model="formData.maxLength"
              placeholder="请输入最大长度"
              :min="1"
              :max="100"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="是否补齐" prop="padded">
            <el-radio-group v-model="formData.padded">
              <el-radio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="dict.value + ''"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24" v-if="formData.padded">
          <el-form-item label="补齐字符" prop="paddedChar">
            <el-input v-model="formData.paddedChar" placeholder="请输入补齐字符" maxlength="1" />
          </el-form-item>
        </el-col>
        <el-col :span="24" v-if="formData.padded">
          <el-form-item label="补齐方式" prop="paddedMethod">
            <el-radio-group v-model="formData.paddedMethod">
              <el-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_MD_AUTO_CODE_PADDED_METHOD)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="formData.status">
              <el-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 规则组成：仅修改时展示 -->
    <template v-if="!!formData.id && formData.id">
      <el-divider>规则组成</el-divider>
      <AutoCodePartList :ruleId="formData.id!" />
    </template>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
