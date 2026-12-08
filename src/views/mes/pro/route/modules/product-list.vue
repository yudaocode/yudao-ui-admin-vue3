<!-- MES 工艺路线产品列表 -->
<template>
  <div>
    <!-- 操作栏 -->
    <el-row v-if="isEditable" class="mb-10px">
      <el-button type="primary" plain @click="openForm('create')">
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
            <dict-tag :type="DICT_TYPE.MES_TIME_UNIT_TYPE" :value="scope.row.timeUnitType" />
          </span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="120" />
      <el-table-column v-if="isEditable" label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗：添加/修改 -->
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
                  v-for="dict in getStrDictOptions(DICT_TYPE.MES_TIME_UNIT_TYPE)"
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

<script setup lang="ts">
import { getStrDictOptions, DICT_TYPE } from '@/utils/dict'
import * as ProRouteProductApi from '@/api/mes/pro/route/product'
import MdItemSelect from '@/views/mes/md/item/components/MdItemSelect.vue'
import RouteProductBomList from './product-bom-list.vue'

defineOptions({ name: 'RouteProductList' })

const props = defineProps<{
  routeId: number
  formType: string
}>()

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const isEditable = computed(() => ['create', 'update'].includes(props.formType)) // 是否为编辑模式

// ==================== 列表 ====================
const loading = ref(false) // 列表的加载中
const list = ref<ProRouteProductApi.MesProRouteProductRespVO[]>([]) // 列表的数据

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    list.value = await ProRouteProductApi.getRouteProductListByRoute(props.routeId)
  } finally {
    loading.value = false
  }
}

// ==================== 添加/编辑表单 ====================
const formVisible = ref(false) // 表单弹窗的是否展示
const formTitle = ref('') // 表单弹窗的标题
const formLoading = ref(false) // 表单的加载中
const formType2 = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<any>({}) // 表单数据
const formRules = reactive({
  itemId: [{ required: true, message: '产品不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

/** 添加/修改操作 */
const openForm = (type: string, row?: ProRouteProductApi.MesProRouteProductRespVO) => {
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
const submitForm = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    if (formType2.value === 'create') {
      await ProRouteProductApi.createRouteProduct(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await ProRouteProductApi.updateRouteProduct(formData.value)
      message.success(t('common.updateSuccess'))
    }
    formVisible.value = false
    await getList()
  } finally {
    formLoading.value = false
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await ProRouteProductApi.deleteRouteProduct(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 监听路线编号变化 */
watch(
  () => props.routeId,
  (val) => {
    if (val) {
      getList()
    }
  },
  { immediate: true }
)
</script>
