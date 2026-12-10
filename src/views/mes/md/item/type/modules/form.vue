<!-- 物料产品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdItemTypeRespVO, MesMdItemTypeSaveReqVO } from '@/api/mes/md/item/type'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createItemType,
  getItemType,
  getItemTypeList,
  updateItemType
} from '@/api/mes/md/item/type'
import { CommonStatusEnum } from '@/utils/constants'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'
import { MesAutoCodeRuleCode, MesItemOrProductEnum } from '@/views/mes/utils/constants'

defineOptions({ name: 'MdItemTypeForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}物料产品分类`)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formLoading = ref(false)
const defaultData: Partial<MesMdItemTypeRespVO> = {
  id: undefined,
  parentId: undefined,
  code: undefined,
  name: undefined,
  itemOrProduct: MesItemOrProductEnum.ITEM.value,
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdItemTypeRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  parentId: [{ required: true, message: '上级分类不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '分类编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  itemOrProduct: [{ required: true, message: '物料/产品标识不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const itemTypeTree = ref()

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  dialogVisible.value = true
  formType.value = id ? 'update' : 'create'
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getItemType(id)
    } finally {
      formLoading.value = false
    }
  }
  // 新增子分类时，设置父分类
  if (parentId) {
    formData.value.parentId = parentId
  }
  await getItemTypeTree()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  await formRef.value!.validate()
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdItemTypeSaveReqVO
    if (formType.value === 'update') {
      await updateItemType(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createItemType(data)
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

/** 获得物料产品分类树 */
async function getItemTypeTree() {
  itemTypeTree.value = []
  const data = await getItemTypeList()
  const root: Tree = { id: 0, name: '顶级分类', children: [] }
  root.children = handleTree(data)
  itemTypeTree.value.push(root)
}

/** 自动生成分类编码 */
async function handleGenerateCode() {
  try {
    formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.MD_ITEM_TYPE_CODE)
  } catch (e) {
    console.error(e)
  }
}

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
      <el-form-item label="上级分类" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="itemTypeTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择上级分类"
          class="w-1/1"
        />
      </el-form-item>
      <el-form-item label="分类编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入分类编码">
          <template #append>
            <el-button @click="handleGenerateCode">自动生成</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="分类名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分类名称" />
      </el-form-item>
      <el-form-item label="物料/产品标识" prop="itemOrProduct">
        <el-radio-group v-model="formData.itemOrProduct">
          <el-radio
            v-for="dict in getStrDictOptions(DICT_TYPE.MES_MD_ITEM_OR_PRODUCT)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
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
