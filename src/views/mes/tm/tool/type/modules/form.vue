<!-- 工具类型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesTmToolTypeRespVO, MesTmToolTypeSaveReqVO } from '@/api/mes/tm/tool/type'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createToolType, getToolType, updateToolType } from '@/api/mes/tm/tool/type'
import { DICT_TYPE, MesAutoCodeRuleCode, MesMaintenTypeEnum } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ToolTypeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 编辑；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增工具类型',
    update: '编辑工具类型',
    detail: '查看工具类型'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesTmToolTypeRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  codeFlag: true,
  maintenType: undefined,
  maintenPeriod: undefined,
  remark: undefined
}
const formData = ref<Partial<MesTmToolTypeRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '类型编码不能为空', trigger: 'blur' },
    { max: 64, message: '类型编码长度不能超过 64 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '类型名称不能为空', trigger: 'blur' },
    { max: 255, message: '类型名称长度不能超过 255 个字符', trigger: 'blur' }
  ],
  codeFlag: [{ required: true, message: '是否编码管理不能为空', trigger: 'blur' }],
  maintenType: [{ required: true, message: '保养维护类型不能为空', trigger: 'change' }],
  maintenPeriod: [{ required: true, message: '保养周期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 生成类型编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.TM_TOOL_TYPE_CODE)
}

watch(
  () => formData.value.codeFlag,
  (val) => {
    if (!val) {
      formData.value.maintenType = undefined
      formData.value.maintenPeriod = undefined
    }
  }
)

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getToolType(id)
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
    const data = formData.value as MesTmToolTypeSaveReqVO
    if (formType.value === 'create') {
      await createToolType(data)
    } else {
      await updateToolType(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElFormItem label="类型编码" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入类型编码">
          <template #append>
            <ElButton @click="generateCode"> 生成 </ElButton>
          </template>
        </ElInput>
      </ElFormItem>
      <ElFormItem label="类型名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入类型名称" />
      </ElFormItem>
      <ElFormItem label="是否编码管理" prop="codeFlag">
        <ElRadioGroup v-model="formData.codeFlag">
          <ElRadio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="dict.value + ''"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="formData.codeFlag" label="保养维护类型" prop="maintenType">
        <ElSelect
          v-model="formData.maintenType"
          placeholder="请选择保养维护类型"
          clearable
          class="!w-1/1"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_TM_MAINTEN_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem
        label="保养周期（天）"
        prop="maintenPeriod"
        v-if="formData.codeFlag && formData.maintenType === MesMaintenTypeEnum.REGULAR"
      >
        <ElInputNumber
          v-model="formData.maintenPeriod"
          :min="1"
          placeholder="请输入保养周期"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem
        label="保养周期（次）"
        prop="maintenPeriod"
        v-if="formData.codeFlag && formData.maintenType === MesMaintenTypeEnum.USAGE"
      >
        <ElInputNumber
          v-model="formData.maintenPeriod"
          :min="1"
          placeholder="请输入保养周期"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
