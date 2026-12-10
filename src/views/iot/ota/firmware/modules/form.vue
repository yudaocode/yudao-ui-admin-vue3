<!-- OTA 固件新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type {
  IotOtaFirmwareCreateReqVO,
  IotOtaFirmwareRespVO,
  IotOtaFirmwareUpdateReqVO
} from '@/api/iot/ota/firmware'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { createOtaFirmware, getOtaFirmware, updateOtaFirmware } from '@/api/iot/ota/firmware'
import { getSimpleProductList } from '@/api/iot/product/product'
import { UploadFile } from '@/components/UploadFile'

defineOptions({ name: 'IoTOtaFirmwareForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'} OTA 固件`)
const formLoading = ref(false)
const productList = ref<IotProductRespVO[]>([])
const defaultData: Partial<IotOtaFirmwareRespVO> = {
  id: undefined,
  name: undefined,
  description: undefined,
  version: undefined,
  productId: undefined,
  fileUrl: ''
}
const formData = ref<Partial<IotOtaFirmwareRespVO>>({ ...defaultData })
const formRules = reactive<FormRules<IotOtaFirmwareCreateReqVO>>({
  name: [{ required: true, message: '固件名称不能为空', trigger: 'blur' }],
  version: [{ required: true, message: '版本号不能为空', trigger: 'blur' }],
  productId: [{ required: true, message: '产品不能为空', trigger: 'change' }],
  fileUrl: [{ required: true, message: '固件文件不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getOtaFirmware(id)
    } finally {
      formLoading.value = false
    }
  }
  // 加载产品列表
  productList.value = await getSimpleProductList()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    if (formType.value === 'create') {
      await createOtaFirmware(formData.value as IotOtaFirmwareCreateReqVO)
      message.success(t('common.createSuccess'))
    } else {
      // 更新时只提交可编辑的字段，id 来自详情接口
      const { id, name, description } = formData.value as IotOtaFirmwareUpdateReqVO
      await updateOtaFirmware({ id, name, description })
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

defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="固件名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入固件名称" />
      </el-form-item>
      <el-form-item label="固件描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入固件描述"
        />
      </el-form-item>
      <el-form-item label="所属产品" prop="productId">
        <el-select
          v-model="formData.productId"
          placeholder="请选择产品"
          clearable
          class="!w-100%"
          :disabled="formType === 'update'"
        >
          <el-option
            v-for="product in productList"
            :key="product.id"
            :label="product.name"
            :value="product.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="版本号" prop="version" v-if="formType === 'create'">
        <el-input v-model="formData.version" placeholder="请输入版本号" />
      </el-form-item>
      <el-form-item label="固件文件" prop="fileUrl" v-if="formType === 'create'">
        <UploadFile
          v-model="formData.fileUrl"
          :file-type="['bin', 'zip', 'pdf']"
          :file-size="50"
          :limit="1"
        />
      </el-form-item>
      <!-- 更新时显示只读信息 -->
      <template v-if="formType === 'update'">
        <el-form-item label="版本号">
          <el-input v-model="formData.version" readonly />
        </el-form-item>
        <el-form-item label="固件文件">
          <el-link
            type="primary"
            :href="formData.fileUrl"
            target="_blank"
            download
            v-if="formData.fileUrl"
          >
            <Icon icon="ep:download" class="mr-5px" />
            下载固件文件
          </el-link>
          <span v-else>无文件</span>
        </el-form-item>
      </template>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
