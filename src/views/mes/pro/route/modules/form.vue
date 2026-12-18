<!-- 工艺路线新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProRouteRespVO, MesProRouteSaveReqVO } from '@/api/mes/pro/route'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createRoute, getRoute, updateRoute, updateRouteStatus } from '@/api/mes/pro/route'
import { CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'

import RouteProcessList from './process-list.vue'
import RouteProductList from './product-list.vue'

defineOptions({ name: 'RouteForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / enable / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isEnable = computed(() => formType.value === 'enable')
const isDetail = computed(() => ['detail', 'enable'].includes(formType.value))
const isHeaderReadonly = computed(() => ['enable', 'detail'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增工艺路线',
    update: '编辑工艺路线',
    enable: '启用工艺路线',
    detail: '工艺路线详情'
  }
  return titles[formType.value] || formType.value
})
const activeTab = ref('process') // 子表当前激活的 Tab
const formLoading = ref(false)
const defaultData: Partial<MesProRouteRespVO> = {
  id: undefined,
  code: '',
  name: '',
  description: '',
  remark: ''
}
const formData = ref<Partial<MesProRouteRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'process'
  resetForm()
  // 编辑、启用、详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getRoute(id)
    } finally {
      formLoading.value = false
    }
  }
}

/** 生成编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_ROUTE_CODE)
}

/** 提交表单（新增、编辑模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value } as MesProRouteSaveReqVO
    if (formType.value === 'create') {
      const res = await createRoute(data)
      message.success('新增成功')
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formType.value = 'update'
    } else {
      await updateRoute(data)
      message.success('修改成功')
    }
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 确认启用 */
async function handleEnable() {
  try {
    await message.confirm(
      '确认启用"' + formData.value.name + '"工艺路线吗？启用前请确认工序和产品 BOM 配置完整。'
    )
    formLoading.value = true
    await updateRouteStatus(formData.value.id!, CommonStatusEnum.ENABLE)
    message.success('启用成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row :gutter="20">
        <el-col :span="24">
          <el-form-item label="编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入编码" :disabled="isHeaderReadonly">
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入名称"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="说明" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入工艺路线说明"
          :disabled="isHeaderReadonly"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          type="textarea"
          placeholder="请输入备注"
          :disabled="isHeaderReadonly"
        />
      </el-form-item>
      <!-- 编辑/启用/详情时展示 Tab -->
      <template v-if="formData.id">
        <el-tabs v-model="activeTab">
          <el-tab-pane label="组成工序" name="process">
            <RouteProcessList :routeId="formData.id" :form-type="formType" />
          </el-tab-pane>
          <el-tab-pane label="关联产品" name="product">
            <RouteProductList :routeId="formData.id" :form-type="formType" />
          </el-tab-pane>
        </el-tabs>
      </template>
    </el-form>
    <template #footer>
      <el-button v-if="isEditable" type="primary" @click="submitForm" :disabled="formLoading">
        保 存
      </el-button>
      <el-button v-if="isEnable" type="success" @click="handleEnable" :disabled="formLoading">
        确认启用
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
