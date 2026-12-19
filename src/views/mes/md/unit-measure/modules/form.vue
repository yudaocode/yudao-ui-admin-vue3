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

defineOptions({ name: 'UnitMeasureForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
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
const primaryUnitList = ref<MesMdUnitMeasureRespVO[]>([]) // 主单位选项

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
  primaryUnitList.value = list.filter((item) => item.primaryFlag === true)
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
      message.success(t('common.updateSuccess'))
    } else {
      await createUnitMeasure(data)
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
      label-width="130px"
      v-loading="formLoading"
    >
      <el-form-item label="单位编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入单位编码" />
      </el-form-item>
      <el-form-item label="单位名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入单位名称" />
      </el-form-item>
      <el-form-item label="是否主单位" prop="primaryFlag">
        <el-radio-group v-model="formData.primaryFlag">
          <el-radio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="主单位" prop="primaryId" v-if="formData.primaryFlag === false">
        <el-select v-model="formData.primaryId" placeholder="请选择主单位" class="w-1/1">
          <el-option
            v-for="item in primaryUnitList"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item
        label="与主单位换算比例"
        prop="changeRate"
        v-if="formData.primaryFlag === false"
      >
        <el-input-number
          v-model="formData.changeRate"
          :step="1"
          :precision="4"
          :min="0"
          class="!w-1/1"
        />
      </el-form-item>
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
