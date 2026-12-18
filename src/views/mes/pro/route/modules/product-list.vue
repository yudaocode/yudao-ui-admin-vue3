<!-- 工艺路线产品列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProRouteProductRespVO } from '@/api/mes/pro/route/product'

import {
  createRouteProduct,
  deleteRouteProduct,
  getRouteProductListByRoute,
  updateRouteProduct
} from '@/api/mes/pro/route/product'
import { DICT_TYPE } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { MdItemSelect } from '@/views/mes/md/item/components'

import RouteProductBomList from './product-bom-list.vue'

defineOptions({ name: 'RouteProductList' })

const props = defineProps<{
  routeId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()
const isEditable = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesProRouteProductRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getRouteProductListByRoute(props.routeId)
  } finally {
    loading.value = false
  }
}

const formVisible = ref(false)
const formTitle = ref('')
const formLoading = ref(false)
const formType2 = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<any>({})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '产品不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑关联产品 */
function handleForm(type: string, row?: MesProRouteProductRespVO) {
  formVisible.value = true
  formTitle.value = type === 'create' ? '关联产品' : '编辑产品'
  formType2.value = type
  if (type === 'create') {
    formData.value = {
      routeId: props.routeId,
      quantity: 1,
      productionTime: 1,
      timeUnitType: 'MINUTE'
    }
  } else {
    formData.value = { ...row }
  }
  formRef.value?.resetFields()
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
    if (formType2.value === 'create') {
      await createRouteProduct(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateRouteProduct(formData.value)
      message.success(t('common.updateSuccess'))
    }
    formVisible.value = false
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除关联产品 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteRouteProduct(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

watch(
  () => props.routeId,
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
    <!-- 操作栏 -->
    <el-row v-if="isEditable" class="mb-10px">
      <el-button type="primary" plain @click="handleForm('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 关联产品
      </el-button>
    </el-row>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="产品物料编码" align="center" prop="itemCode" width="150" />
      <el-table-column label="产品物料名称" align="center" prop="itemName" width="150" />
      <el-table-column label="规格型号" align="center" prop="specification" width="150" />
      <el-table-column label="单位" align="center" prop="unitName" width="80" />
      <el-table-column label="生产数量" align="center" prop="quantity" width="100" />
      <el-table-column label="生产用时" align="center" width="120">
        <template #default="scope">
          <span v-if="scope.row.productionTime">
            {{ scope.row.productionTime }}
            <DictTag :type="DICT_TYPE.MES_TIME_UNIT_TYPE" :value="scope.row.timeUnitType" />
          </span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="120" />
      <el-table-column v-if="isEditable" label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="formTitle" v-model="formVisible" width="960px">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="产品" prop="itemId">
              <MdItemSelect v-model="formData.itemId" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="生产数量" prop="quantity">
              <el-input-number
                v-model="formData.quantity"
                :min="1"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="生产用时" prop="productionTime">
              <el-input-number
                v-model="formData.productionTime"
                :min="0"
                :precision="2"
                controls-position="right"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="时间单位" prop="timeUnitType">
              <el-select v-model="formData.timeUnitType" placeholder="请选择" class="!w-1/1">
                <el-option
                  v-for="dict in getStringDictOptions(DICT_TYPE.MES_TIME_UNIT_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <!-- 编辑时展示产品 BOM 配置 -->
      <template v-if="formType2 === 'update' && formData.id">
        <el-divider content-position="left">产品 BOM 配置</el-divider>
        <RouteProductBomList
          :routeId="routeId"
          :productId="formData.itemId"
          :productName="formData.itemName"
        />
      </template>
      <template #footer>
        <el-button type="primary" @click="submitForm" :disabled="formLoading">确 定</el-button>
        <el-button @click="formVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
