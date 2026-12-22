<!-- 字典数据新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DictDataSaveReqVO } from '@/api/system/dict/data'

import { createDictData, getDictData, updateDictData } from '@/api/system/dict/data'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SystemDictDataForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}字典数据`)
const formLoading = ref(false)
const defaultData: Partial<DictDataSaveReqVO> = {
  sort: undefined,
  label: '',
  value: '',
  dictType: '',
  status: CommonStatusEnum.ENABLE,
  colorType: '',
  cssClass: '',
  remark: ''
}
const formData = ref<Partial<DictDataSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<DictDataSaveReqVO>>({
  label: [
    { required: true, message: '数据标签不能为空', trigger: 'blur' },
    { max: 100, message: '数据标签长度不能超过 100 个字符', trigger: 'blur' }
  ],
  value: [
    { required: true, message: '数据键值不能为空', trigger: 'blur' },
    { max: 100, message: '数据键值长度不能超过 100 个字符', trigger: 'blur' }
  ],
  sort: [{ required: true, message: '数据顺序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

const colorTypeOptions = readonly([
  {
    value: 'default',
    label: '默认'
  },
  {
    value: 'primary',
    label: '主要'
  },
  {
    value: 'success',
    label: '成功'
  },
  {
    value: 'info',
    label: '信息'
  },
  {
    value: 'warning',
    label: '警告'
  },
  {
    value: 'danger',
    label: '危险'
  }
]) // 数据标签回显样式

/** 打开表单 */
async function open(id?: number, dictType?: string) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    // 新增时，预设当前字典类型
    if (dictType) {
      formData.value.dictType = dictType
    }
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDictData(id)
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
    const data = formData.value as DictDataSaveReqVO
    if (data.id) {
      await updateDictData(data)
    } else {
      await createDictData(data)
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
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="字典类型" prop="type">
        <ElInput
          v-model="formData.dictType"
          :disabled="typeof formData.id !== 'undefined'"
          placeholder="请输入参数名称"
        />
      </ElFormItem>
      <ElFormItem label="数据标签" prop="label">
        <ElInput v-model="formData.label" placeholder="请输入数据标签" />
      </ElFormItem>
      <ElFormItem label="数据键值" prop="value">
        <ElInput v-model="formData.value" placeholder="请输入数据键值" />
      </ElFormItem>
      <ElFormItem label="显示排序" prop="sort">
        <ElInputNumber v-model="formData.sort" :min="0" controls-position="right" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="颜色类型" prop="colorType">
        <ElSelect v-model="formData.colorType">
          <ElOption
            v-for="item in colorTypeOptions"
            :key="item.value"
            :label="item.label + '(' + item.value + ')'"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="CSS Class" prop="cssClass">
        <ElInput v-model="formData.cssClass" placeholder="请输入 CSS Class" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入内容" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
