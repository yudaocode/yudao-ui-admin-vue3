<!-- 设备类型新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesDvMachineryTypeRespVO,
  MesDvMachineryTypeSaveReqVO
} from '@/api/mes/dv/machinery/type'

import {
  createMachineryType,
  getMachineryType,
  getMachineryTypeList,
  updateMachineryType
} from '@/api/mes/dv/machinery/type'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { DICT_TYPE, CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'MachineryTypeForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}设备类型`)
const formLoading = ref(false)
const defaultData: Partial<MesDvMachineryTypeRespVO> = {
  id: undefined,
  parentId: undefined,
  code: undefined,
  name: undefined,
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesDvMachineryTypeRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '设备类型编码不能为空', trigger: 'blur' }],
  parentId: [{ required: true, message: '上级类型不能为空', trigger: 'change' }],
  name: [{ required: true, message: '类型名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const machineryTypeTree = ref<any[]>([])

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  dialogVisible.value = true
  resetForm()
  // 编辑时，加载数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getMachineryType(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 新增子类型时，设置父类型
  if (parentId) {
    formData.value.parentId = parentId
  }
  await getMachineryTypeTree()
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
    const data = formData.value as MesDvMachineryTypeSaveReqVO
    if (!formData.value.id) {
      await createMachineryType(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateMachineryType(data)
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

/** 生成设备类型编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_MACHINERY_TYPE_CODE)
}

/** 获得设备类型树 */
async function getMachineryTypeTree() {
  machineryTypeTree.value = []
  const data = await getMachineryTypeList()
  const root: Tree = { id: 0, name: '顶级类型', children: [] }
  root.children = handleTree(data)
  machineryTypeTree.value.push(root)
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
      <el-form-item label="上级类型" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="machineryTypeTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择上级类型"
          class="w-1/1"
        />
      </el-form-item>
      <el-form-item label="设备类型编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入设备类型编码，或点击生成">
          <template #append>
            <el-button @click="generateCode">生成</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="设备类型名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入类型名称" />
      </el-form-item>
      <el-form-item label="显示排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" :precision="0" class="!w-1/1" />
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
