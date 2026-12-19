<!-- 生产工序新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProProcessRespVO, MesProProcessSaveReqVO } from '@/api/mes/pro/process'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createProcess, getProcess, updateProcess } from '@/api/mes/pro/process'
import { DICT_TYPE, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import ProProcessContentList from './content-list.vue'

defineOptions({ name: 'ProProcessForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const defaultData: Partial<MesProProcessRespVO> = {
  id: undefined,
  code: '',
  name: '',
  attention: '',
  status: 0,
  remark: ''
}
const formData = ref<Partial<MesProProcessRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '工序编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '工序名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 生成工序编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_PROCESS_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  const titles: Record<string, string> = {
    create: '新增生产工序',
    update: '编辑生产工序',
    detail: '生产工序详情'
  }
  title.value = titles[type] || type
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getProcess(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value } as MesProProcessSaveReqVO
    if (formType.value === 'create') {
      await createProcess(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProcess(data)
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
          <el-form-item label="工序编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入工序编码">
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="工序名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入工序名称" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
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
        </el-col>
      </el-row>
      <el-form-item label="工序说明" prop="attention">
        <el-input
          v-model="formData.attention"
          type="textarea"
          :rows="3"
          placeholder="请输入工序说明"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
      </el-form-item>
      <!-- 编辑时展示操作步骤 -->
      <template v-if="formData.id">
        <el-divider content-position="left">操作步骤</el-divider>
        <ProProcessContentList :processId="formData.id" />
      </template>
    </el-form>
    <template #footer>
      <el-button v-if="!isDetail" type="primary" @click="submitForm" :loading="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">{{ isDetail ? '关 闭' : '取 消' }}</el-button>
    </template>
  </Dialog>
</template>
