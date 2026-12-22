<!-- 工艺路线新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProRouteRespVO, MesProRouteSaveReqVO } from '@/api/mes/pro/route'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createRoute, getRoute, updateRoute } from '@/api/mes/pro/route'
import { MesAutoCodeRuleCode } from '@/utils/constants'

import RouteProcessList from './process-list.vue'
import RouteProductList from './product-list.vue'

defineOptions({ name: 'RouteForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增工艺路线',
    update: '编辑工艺路线',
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
  // 编辑、详情时，加载数据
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
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formType.value = 'update'
    } else {
      await updateRoute(data)
      message.success(t('common.updateSuccess'))
    }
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入编码" :disabled="isDetail">
              <template #append>
                <ElButton @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入名称" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="说明" prop="description">
        <ElInput
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入工艺路线说明"
          :disabled="isDetail"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          placeholder="请输入备注"
          :disabled="isDetail"
        />
      </ElFormItem>
      <!-- 编辑/详情时展示 Tab -->
      <template v-if="formData.id">
        <ElTabs v-model="activeTab">
          <ElTabPane label="组成工序" name="process">
            <RouteProcessList :routeId="formData.id" :form-type="formType" />
          </ElTabPane>
          <ElTabPane label="关联产品" name="product">
            <RouteProductList :routeId="formData.id" :form-type="formType" />
          </ElTabPane>
        </ElTabs>
      </template>
    </ElForm>
    <template #footer>
      <ElButton v-if="isEditable" type="primary" @click="submitForm" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
