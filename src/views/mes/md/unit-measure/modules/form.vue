<!-- 计量单位新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdUnitMeasureRespVO, MesMdUnitMeasureSaveReqVO } from '@/api/mes/md/unit-measure'

import {
  createUnitMeasure,
  getSimpleUnitMeasureList,
  getUnitMeasure,
  updateUnitMeasure
} from '@/api/mes/md/unit-measure'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'UnitMeasureForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}计量单位`)
const formLoading = ref(false)
const defaultData: Partial<MesMdUnitMeasureRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  primaryFlag: true,
  primaryId: undefined,
  changeRate: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdUnitMeasureRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '单位编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '单位名称不能为空', trigger: 'blur' }],
  primaryFlag: [{ required: true, message: '是否主单位不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const primaryUnitList = ref<(MesMdUnitMeasureRespVO & { disabled: boolean })[]>([]) // 主单位选项

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.id = id
  formLoading.value = true
  try {
    // 加载主单位选项（用于辅单位选择主单位）
    await getPrimaryUnitList()
    if (!id) {
      return
    }
    formData.value = await getUnitMeasure(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 加载主单位选项 */
async function getPrimaryUnitList() {
  const list = await getSimpleUnitMeasureList()
  // 过滤出主单位
  primaryUnitList.value = buildStatusOptions(list.filter((item) => item.primaryFlag === true))
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 如果是主单位，清空主单位和换算比例
  if (formData.value.primaryFlag) {
    formData.value.primaryId = undefined
    formData.value.changeRate = undefined
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdUnitMeasureSaveReqVO
    if (formData.value.id) {
      await updateUnitMeasure(data)
    } else {
      await createUnitMeasure(data)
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
      label-width="130px"
      v-loading="formLoading"
    >
      <ElFormItem label="单位编码" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入单位编码" />
      </ElFormItem>
      <ElFormItem label="单位名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入单位名称" />
      </ElFormItem>
      <ElFormItem label="是否主单位" prop="primaryFlag">
        <ElRadioGroup v-model="formData.primaryFlag">
          <ElRadio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="主单位" prop="primaryId" v-if="formData.primaryFlag === false">
        <ElSelect v-model="formData.primaryId" placeholder="请选择主单位" class="w-1/1">
          <ElOption
            v-for="item in primaryUnitList"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
            :disabled="item.disabled"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="与主单位换算比例" prop="changeRate" v-if="formData.primaryFlag === false">
        <ElInputNumber
          v-model="formData.changeRate"
          :step="1"
          :precision="4"
          :min="0"
          class="!w-1/1"
        />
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
      <ElFormItem label="备注" prop="remark">
        <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
