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
import {
  DICT_TYPE,
  CommonStatusEnum,
  MesAutoCodeRuleCode,
  MesItemOrProductEnum
} from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'MdItemTypeForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}物料产品分类`)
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
  parentId: [{ required: true, message: '上级分类不能为空', trigger: 'change' }],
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
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getItemType(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdItemTypeSaveReqVO
    if (formData.value.id) {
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
    >
      <ElFormItem label="上级分类" prop="parentId">
        <ElTreeSelect
          v-model="formData.parentId"
          :data="itemTypeTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择上级分类"
          class="w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="分类编码" prop="code">
        <ElInput v-model="formData.code" placeholder="请输入分类编码">
          <template #append>
            <ElButton @click="handleGenerateCode">自动生成</ElButton>
          </template>
        </ElInput>
      </ElFormItem>
      <ElFormItem label="分类名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入分类名称" />
      </ElFormItem>
      <ElFormItem label="物料/产品标识" prop="itemOrProduct">
        <ElRadioGroup v-model="formData.itemOrProduct">
          <ElRadio
            v-for="dict in getStringDictOptions(DICT_TYPE.MES_MD_ITEM_OR_PRODUCT)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="显示排序" prop="sort">
        <ElInputNumber v-model="formData.sort" :min="0" :precision="0" class="!w-1/1" />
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
