<template>
  <div class="mt-20px">
    <el-radio-group v-model="sourceType" class="mb-16px">
      <el-radio-button :value="KnowledgeDocumentSourceEnum.UPLOAD">本地文件</el-radio-button>
      <el-radio-button :value="KnowledgeDocumentSourceEnum.URL">远程链接</el-radio-button>
    </el-radio-group>

    <!-- 本地文件 -->
    <div v-show="sourceType === KnowledgeDocumentSourceEnum.UPLOAD">
      <div
        class="w-full rounded-md border-2 border-dashed border-[#dcdfe6] p-20px text-center hover:border-[#409eff]"
      >
        <el-upload
          ref="uploadRef"
          class="upload-demo"
          drag
          :action="uploadUrl"
          :auto-upload="true"
          :on-success="handleUploadSuccess"
          :on-error="handleUploadError"
          :before-upload="beforeUpload"
          :http-request="httpRequest"
          :multiple="true"
          :show-file-list="false"
          :accept="acceptedFileTypes"
        >
          <div class="flex flex-col items-center justify-center py-20px">
            <Icon icon="ep:upload-filled" class="mb-10px text-[48px] text-[#c0c4cc]" />
            <div class="el-upload__text text-[16px] text-[#606266]">
              拖拽文件至此，或者
              <em class="cursor-pointer text-[#409eff] not-italic">选择文件</em>
            </div>
            <div class="el-upload__tip mt-10px text-[12px] text-[#909399]">
              已支持 {{ supportedFileTypes.join('、') }}，每个文件不超过 {{ maxFileSize }} MB。
            </div>
          </div>
        </el-upload>
      </div>
    </div>

    <!-- 远程链接 -->
    <el-form
      v-show="sourceType === KnowledgeDocumentSourceEnum.URL"
      ref="urlFormRef"
      :model="urlForm"
      :rules="urlRules"
      label-width="90px"
    >
      <el-form-item label="文档链接" prop="url">
        <template #label>
          <Tooltip message="http(s) 文档链接，后端下载后解析" title="文档链接" />
        </template>
        <el-input v-model="urlForm.url" maxlength="1024" placeholder="请输入文档链接" />
      </el-form-item>
      <el-form-item label="显示名称" prop="name">
        <el-input
          v-model="urlForm.name"
          maxlength="255"
          placeholder="请输入文档名称（含扩展名）"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="addUrl">添加到导入列表</el-button>
      </el-form-item>
    </el-form>

    <div v-if="modelData.list && modelData.list.length > 0" class="mt-15px grid grid-cols-1 gap-2">
      <div
        v-for="(file, index) in modelData.list"
        :key="index"
        class="flex items-center justify-between rounded-sm border-l-4 border-l-[#409eff] px-12px py-4px shadow-sm transition-all duration-300 hover:bg-[#ecf5ff]"
      >
        <div class="flex items-center">
          <Icon icon="ep:document" class="mr-8px text-[#409eff]" />
          <span class="break-all text-[13px] text-[#303133]">{{ file.name }}</span>
          <el-tag size="small" type="info" class="ml-8px">
            {{ file.source === KnowledgeDocumentSourceEnum.URL ? '远程链接' : '本地文件' }}
          </el-tag>
        </div>
        <el-button type="danger" link @click="removeFile(Number(index))" class="ml-2">
          <Icon icon="ep:delete" />
        </el-button>
      </div>
    </div>

    <div class="mt-20px flex justify-end">
      <el-button type="primary" @click="handleNextStep" :disabled="!isAllUploaded">
        下一步
      </el-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { PropType, ref, computed, inject, getCurrentInstance } from 'vue'
import { useMessage } from '@/hooks/web/useMessage'
import { useUpload } from '@/components/UploadFile/src/useUpload'
import { generateAcceptedFileTypes } from '@/utils'
import { Icon } from '@/components/Icon'
import { isUrl } from '@/utils/is'
import { KnowledgeDocumentSourceEnum } from '../../../constants'

const props = defineProps({
  modelValue: {
    type: Object as PropType<any>,
    required: true
  }
})

const emit = defineEmits(['update:modelValue'])

const parent = inject('parent', null) // 获取父组件实例
const { uploadUrl, httpRequest } = useUpload() // 使用上传组件的钩子
const message = useMessage() // 消息弹窗
const sourceType = ref(KnowledgeDocumentSourceEnum.UPLOAD) // 来源
const uploadingCount = ref(0) // 上传中的文件数量
const urlFormRef = ref()
const urlForm = reactive({ url: '', name: '' })
const urlRules = {
  url: [
    { required: true, message: '请输入文档链接', trigger: 'blur' },
    {
      validator: (_rule: any, value: string, callback: any) =>
        !value || isUrl(value)
          ? callback()
          : callback(new Error('链接需以 http:// 或 https:// 开头')),
      trigger: 'blur'
    }
  ],
  name: [{ required: true, message: '请输入文档名称', trigger: 'blur' }]
}

// 支持的文件类型和大小限制
const supportedFileTypes = [
  'TXT',
  'MARKDOWN',
  'MDX',
  'PDF',
  'HTML',
  'XLSX',
  'XLS',
  'DOC',
  'DOCX',
  'CSV',
  'EML',
  'MSG',
  'PPTX',
  'XML',
  'EPUB',
  'PPT',
  'MD',
  'HTM'
]
const allowedExtensions = supportedFileTypes.map((ext) => ext.toLowerCase()) // 小写的扩展名列表
const maxFileSize = 15 // 最大文件大小(MB)

// 构建 accept 属性值，用于限制文件选择对话框中可见的文件类型
const acceptedFileTypes = computed(() => generateAcceptedFileTypes(supportedFileTypes))

/** 表单数据 */
const modelData = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 是否可以进入下一步：至少一个文件且没有上传中的文件 */
const isAllUploaded = computed(() => {
  return modelData.value.list && modelData.value.list.length > 0 && uploadingCount.value === 0
})

/** 上传前检查文件类型和大小 */
const beforeUpload = (file) => {
  // 1.1 检查文件扩展名
  const fileName = file.name.toLowerCase()
  const fileExtension = fileName.substring(fileName.lastIndexOf('.') + 1)
  if (!allowedExtensions.includes(fileExtension)) {
    message.error('不支持的文件类型！')
    return false
  }
  // 1.2 检查文件大小
  if (!(file.size / 1024 / 1024 < maxFileSize)) {
    message.error(`文件大小不能超过 ${maxFileSize} MB！`)
    return false
  }

  // 2. 增加上传中的文件计数
  uploadingCount.value++
  return true
}

/** 文件上传成功处理 */
const handleUploadSuccess = (response, file) => {
  if (response && response.data) {
    emit('update:modelValue', {
      ...props.modelValue,
      list: [
        ...(props.modelValue.list || []),
        {
          name: file.name,
          url: response.data,
          source: KnowledgeDocumentSourceEnum.UPLOAD,
          fileSize: file.size
        } // 原文件字节数随文档保存
      ]
    })
  } else {
    message.error(`文件 ${file.name} 上传失败`)
  }
  uploadingCount.value = Math.max(0, uploadingCount.value - 1)
}

/** 文件上传失败处理 */
const handleUploadError = (error, file) => {
  message.error(`文件 ${file.name} 上传失败: ${error}`)
  uploadingCount.value = Math.max(0, uploadingCount.value - 1)
}

/** 添加远程链接 */
const addUrl = async () => {
  await urlFormRef.value.validate()
  emit('update:modelValue', {
    ...props.modelValue,
    list: [
      ...(props.modelValue.list || []),
      { name: urlForm.name, url: urlForm.url, source: KnowledgeDocumentSourceEnum.URL }
    ]
  })
  urlForm.url = ''
  urlForm.name = ''
  urlFormRef.value.clearValidate()
}

/** 从列表中移除文件 */
const removeFile = (index: number) => {
  const newList = [...props.modelValue.list]
  newList.splice(index, 1)
  emit('update:modelValue', {
    ...props.modelValue,
    list: newList
  })
}

/** 下一步按钮处理 */
const handleNextStep = () => {
  if (!modelData.value.list || modelData.value.list.length === 0) {
    message.warning('请添加至少一个文件')
    return
  }
  if (uploadingCount.value > 0) {
    message.warning('请等待所有文件上传完成')
    return
  }
  const parentEl = parent || getCurrentInstance()?.parent
  if (parentEl && typeof parentEl.exposed?.goToNextStep === 'function') {
    parentEl.exposed.goToNextStep()
  }
}
</script>
