<!-- 数据流转规则新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotDataRuleSaveReqVO } from '@/api/iot/rule/data/rule'

import { createDataRule, getDataRule, updateDataRule } from '@/api/iot/rule/data/rule'
import { getSimpleDataSinkList } from '@/api/iot/rule/data/sink'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import SourceConfigForm from './source-config-form.vue'

defineOptions({ name: 'DataRuleForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}数据流转规则`)
const formLoading = ref(false)
const formData = ref<Partial<IotDataRuleSaveReqVO>>({
  id: undefined,
  name: undefined,
  description: undefined,
  status: CommonStatusEnum.ENABLE,
  sourceConfigs: [],
  sinkIds: []
})
const formRules = reactive<FormRules<IotDataRuleSaveReqVO>>({
  name: [{ required: true, message: '规则名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '规则状态不能为空', trigger: 'blur' }],
  sourceConfigs: [{ required: true, message: '数据源配置数组不能为空', trigger: 'blur' }],
  sinkIds: [{ required: true, message: '数据目的编号数组不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const dataSinkList = ref<any[]>([])
const sourceConfigRef = ref<InstanceType<typeof SourceConfigForm>>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getDataRule(id)
      formData.value = data
      // 设置数据源配置
      nextTick(() => {
        sourceConfigRef.value?.setData(data.sourceConfigs || [])
      })
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载数据目的列表
  dataSinkList.value = await getSimpleDataSinkList()
}

/** 提交表单 */
async function submitForm() {
  // 校验数据源配置
  await sourceConfigRef.value?.validate()
  formData.value.sourceConfigs = sourceConfigRef.value?.getData() || []
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value } as IotDataRuleSaveReqVO
    if (!formData.value.id) {
      await createDataRule(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateDataRule(data)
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
async function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    description: undefined,
    status: CommonStatusEnum.ENABLE,
    sourceConfigs: [],
    sinkIds: []
  }
  formRef.value?.resetFields()
  // 重置数据源配置
  await nextTick()
  sourceConfigRef.value?.setData([])
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="870">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="规则名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入规则名称" />
      </el-form-item>
      <el-form-item label="规则描述" prop="description">
        <el-input v-model="formData.description" height="150px" type="textarea" />
      </el-form-item>
      <el-form-item label="规则状态" prop="status">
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
      <el-form-item label="数据目的" prop="sinkIds">
        <el-select
          v-model="formData.sinkIds"
          placeholder="请选择数据目的"
          multiple
          clearable
          class="w-1/1"
        >
          <el-option
            v-for="sink in dataSinkList"
            :key="sink.id"
            :label="sink.name"
            :value="sink.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="数据源" prop="sourceConfigs">
        <SourceConfigForm ref="sourceConfigRef" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
