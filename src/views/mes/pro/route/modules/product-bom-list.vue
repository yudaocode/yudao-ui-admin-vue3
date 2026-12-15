<!-- 工艺路线产品 BOM 列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdProductBomRespVO } from '@/api/mes/md/item/product-bom'
import type { MesProRouteProductBomRespVO } from '@/api/mes/pro/route/product-bom'

import { getRouteProcessListByRoute } from '@/api/mes/pro/route/process'
import {
  createRouteProductBom,
  deleteRouteProductBom,
  getRouteProductBomList,
  updateRouteProductBom
} from '@/api/mes/pro/route/product-bom'
import { parseId } from '@/utils'
import { MdProductBomSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'RouteProductBomList' })

const props = defineProps<{
  routeId: number
  productId: number
  productName?: string
}>()

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const bomList = ref<MesProRouteProductBomRespVO[]>([])
const processList = ref<any[]>([]) // 工序列表（用于 Tab）
const activeProcessId = ref('') // 当前选中的工序 Tab

/** 刷新列表 */
async function loadProcessList() {
  const list = await getRouteProcessListByRoute(props.routeId)
  processList.value = list
  if (list.length > 0) {
    activeProcessId.value = String(list[0].processId)
    await getBomList()
  }
}

/** 刷新列表 */
async function getBomList() {
  const processId = parseId(activeProcessId.value)
  if (processId === undefined) return
  loading.value = true
  try {
    bomList.value = await getRouteProductBomList({
      routeId: props.routeId,
      processId,
      productId: props.productId
    })
  } finally {
    loading.value = false
  }
}

/** 切换工序 Tab */
function handleTabChange() {
  getBomList()
}

const formVisible = ref(false)
const formTitle = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<any>({})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: 'BOM 物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '用料比例不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑BOM 物料 */
function handleForm(type: string, row?: MesProRouteProductBomRespVO) {
  formVisible.value = true
  formTitle.value = type === 'create' ? '添加 BOM 物料' : '编辑 BOM 物料'
  formType.value = type
  if (type === 'create') {
    formData.value = {
      routeId: props.routeId,
      processId: parseId(activeProcessId.value),
      productId: props.productId,
      quantity: 1
    }
  } else {
    formData.value = { ...row }
  }
  formRef.value?.resetFields()
}

/** BOM 物料选中变化：自动回填用量比例 */
function handleBomItemChange(bom: MesMdProductBomRespVO | undefined) {
  if (bom) {
    formData.value.quantity = bom.quantity ?? 1
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value!.validate()
  if (!valid) return
  formLoading.value = true
  try {
    if (formType.value === 'create') {
      await createRouteProductBom(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateRouteProductBom(formData.value)
      message.success(t('common.updateSuccess'))
    }
    formVisible.value = false
    await getBomList()
  } finally {
    formLoading.value = false
  }
}

/** 删除BOM 物料 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteRouteProductBom(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getBomList()
  } catch {}
}

/** 初始化 */
onMounted(loadProcessList)
</script>

<template>
  <div>
    <el-tabs v-model="activeProcessId" @tab-change="handleTabChange">
      <el-tab-pane
        v-for="item in processList"
        :key="item.processId"
        :label="item.processName"
        :name="String(item.processId)"
      />
    </el-tabs>
    <!-- 操作栏 -->
    <el-row class="mb-10px">
      <el-button type="primary" plain @click="handleForm('create')" :disabled="!activeProcessId">
        <Icon icon="ep:plus" class="mr-5px" /> 添加 BOM 物料
      </el-button>
    </el-row>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="bomList" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="BOM 物料编码" align="center" prop="itemCode" width="150" />
      <el-table-column label="BOM 物料名称" align="center" prop="itemName" width="150" />
      <el-table-column label="规格型号" align="center" prop="specification" width="150" />
      <el-table-column label="单位" align="center" prop="unitName" width="80" />
      <el-table-column label="用料比例" align="center" prop="quantity" width="100" />
      <el-table-column label="备注" align="center" prop="remark" min-width="120" />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="formTitle" v-model="formVisible" width="500px">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-form-item label="BOM 物料" prop="itemId">
          <MdProductBomSelect
            v-model="formData.itemId"
            :itemId="productId"
            placeholder="请选择 BOM 物料"
            @change="handleBomItemChange"
          />
        </el-form-item>
        <el-form-item label="用料比例" prop="quantity">
          <el-input-number
            v-model="formData.quantity"
            :min="0"
            :precision="2"
            controls-position="right"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitForm" :disabled="formLoading">确 定</el-button>
        <el-button @click="formVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
