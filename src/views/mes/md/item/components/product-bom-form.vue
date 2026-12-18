<!-- 物料产品 BOM 列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdItemRespVO } from '@/api/mes/md/item'
import type { MesMdProductBomRespVO, MesMdProductBomSaveReqVO } from '@/api/mes/md/item/product-bom'

import {
  createProductBom,
  deleteProductBom,
  getProductBomListByItemId,
  updateProductBom
} from '@/api/mes/md/item/product-bom'
import { DICT_TYPE } from '@/utils/constants'
import MdItemSelectDialog from '@/views/mes/md/item/components/select-dialog.vue'

defineOptions({ name: 'MdProductBomForm' })

const props = defineProps<{
  itemId: number
  formType?: string
}>()

const { t } = useI18n()
const message = useMessage()
const loading = ref(false)
const list = ref<MesMdProductBomRespVO[]>([])
const isReadOnly = computed(() => props.formType === 'detail')

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getProductBomListByItemId(props.itemId)
  } finally {
    loading.value = false
  }
}

const itemSelectRef = ref<InstanceType<typeof MdItemSelectDialog>>()

/** 点击添加按钮 → 打开物料选择弹窗 */
function handleAdd() {
  itemSelectRef.value?.open()
}

/** 物料选中回调：直接批量创建 BOM（默认用量比例为 1） */
async function handleItemSelected(rows: MesMdItemRespVO[]) {
  if (!rows || rows.length === 0) {
    return
  }
  for (const item of rows) {
    await createProductBom({
      itemId: props.itemId,
      bomItemId: item.id,
      quantity: 1
    } as MesMdProductBomSaveReqVO)
  }
  message.success(t('common.createSuccess'))
  await handleRefresh()
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}BOM`)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  itemId: undefined as number | undefined,
  bomItemId: undefined as number | undefined,
  bomItemCode: undefined as string | undefined, // 只读展示
  bomItemName: undefined as string | undefined, // 只读展示
  bomItemSpecification: undefined as string | undefined, // 只读展示
  unitMeasureName: undefined as string | undefined, // 只读展示
  quantity: 1,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  quantity: [{ required: true, message: '用量比例不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 编辑 BOM */
function handleForm(row?: MesMdProductBomRespVO) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (row) {
    formData.value = {
      id: row.id,
      itemId: row.itemId,
      bomItemId: row.bomItemId,
      bomItemCode: row.bomItemCode,
      bomItemName: row.bomItemName,
      bomItemSpecification: row.bomItemSpecification,
      unitMeasureName: row.unitMeasureName,
      quantity: row.quantity,
      remark: row.remark
    }
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    itemId: props.itemId,
    bomItemId: undefined,
    bomItemCode: undefined,
    bomItemName: undefined,
    bomItemSpecification: undefined,
    unitMeasureName: undefined,
    quantity: 1,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdProductBomSaveReqVO
    if (data.id) {
      await updateProductBom(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createProductBom(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除 BOM */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProductBom(id)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听 itemId 变化 */
watch(
  () => props.itemId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <el-button
      v-if="!isReadOnly"
      type="primary"
      plain
      size="small"
      @click="handleAdd"
      class="mb-10px"
      v-hasPermi="['mes:md-item:create']"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加 BOM 物料
    </el-button>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="物料编码" align="center" prop="bomItemCode" />
      <el-table-column label="物料名称" align="center" prop="bomItemName" />
      <el-table-column label="规格型号" align="center" prop="bomItemSpecification" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="物料/产品" align="center" prop="itemOrProduct" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MD_ITEM_OR_PRODUCT" :value="scope.row.itemOrProduct" />
        </template>
      </el-table-column>
      <el-table-column label="用量比例" align="center" prop="quantity" width="100" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column v-if="!isReadOnly" label="操作" align="center" width="120">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row)"
            v-hasPermi="['mes:md-item:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:md-item:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="600px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        v-loading="formLoading"
      >
        <el-form-item label="BOM 物料编码" prop="bomItemCode">
          <el-input v-model="formData.bomItemCode" readonly />
        </el-form-item>
        <el-form-item label="BOM 物料名称" prop="bomItemName">
          <el-input v-model="formData.bomItemName" readonly />
        </el-form-item>
        <el-form-item label="规格型号" prop="bomItemSpecification">
          <el-input v-model="formData.bomItemSpecification" readonly />
        </el-form-item>
        <el-form-item label="单位" prop="unitMeasureName">
          <el-input v-model="formData.unitMeasureName" readonly />
        </el-form-item>
        <el-form-item label="用量比例" prop="quantity">
          <el-input-number
            v-model="formData.quantity"
            :min="0"
            :precision="4"
            :step="0.1"
            controls-position="right"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </template>
    </Dialog>

    <!-- 物料选择弹窗 -->
    <MdItemSelectDialog ref="itemSelectRef" @selected="handleItemSelected" />
  </div>
</template>
