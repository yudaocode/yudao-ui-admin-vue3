<!-- 物料产品 SOP 列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdProductSopRespVO, MesMdProductSopSaveReqVO } from '@/api/mes/md/item/product-sop'

import {
  createProductSop,
  deleteProductSop,
  getProductSopListByItemId,
  updateProductSop
} from '@/api/mes/md/item/product-sop'
import { createImageViewer } from '@/components/image-viewer'
import { ImageUpload } from '@/components/upload'
import { ProProcessSelect } from '@/views/mes/pro/process/components'

defineOptions({ name: 'MdProductSopForm' })

const props = defineProps<{
  itemId: number
  formType?: string
}>()

const isReadOnly = computed(() => props.formType === 'detail')

const { t } = useI18n()
const message = useMessage()
const loading = ref(false)
const list = ref<MesMdProductSopRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getProductSopListByItemId(props.itemId)
  } finally {
    loading.value = false
  }
}

/** 预览图片 */
function handlePreview(url?: string) {
  if (!url) {
    return
  }
  createImageViewer({ urlList: [url] })
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}SOP`)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  itemId: undefined as number | undefined,
  sort: 0,
  processId: undefined as number | undefined,
  title: undefined as string | undefined,
  description: undefined as string | undefined,
  url: undefined as string | undefined,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排列顺序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑 SOP */
function handleForm(row?: MesMdProductSopRespVO) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (row) {
    formData.value = {
      id: row.id,
      itemId: row.itemId,
      sort: row.sort,
      processId: row.processId,
      title: row.title,
      description: row.description,
      url: row.url,
      remark: row.remark
    }
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    itemId: props.itemId,
    sort: 0,
    processId: undefined,
    title: undefined,
    description: undefined,
    url: undefined,
    remark: undefined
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
    const data = formData.value as MesMdProductSopSaveReqVO
    if (data.id) {
      await updateProductSop(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createProductSop(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除 SOP */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProductSop(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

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
    <ElButton
      v-if="!isReadOnly"
      type="primary"
      plain
      size="small"
      @click="handleForm()"
      class="mb-10px"
      v-hasPermi="['mes:md-item:create']"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加 SOP
    </ElButton>
    <!-- SOP 卡片列表 -->
    <ElRow :gutter="12" v-loading="loading">
      <ElCol :span="6" v-for="item in list" :key="item.id" class="mb-12px">
        <ElCard shadow="hover" :body-style="{ padding: '0px' }">
          <!-- 图片区域 -->
          <div class="cursor-pointer" @click="handlePreview(item.url)">
            <ElImage v-if="item.url" :src="item.url" fit="cover" class="w-full h-160px block" />
            <div
              v-else
              class="w-full h-160px flex items-center justify-center bg-#f5f7fa color-#c0c4cc"
            >
              <Icon icon="ep:picture" :size="32" />
            </div>
          </div>
          <!-- 信息区域 -->
          <div class="p-10px">
            <div class="font-bold text-14px mb-4px truncate">{{ item.title }}</div>
            <div v-if="item.description" class="text-12px color-gray truncate">
              {{ item.description }}
            </div>
            <!-- 操作按钮 -->
            <div v-if="!isReadOnly" class="flex justify-end mt-8px">
              <ElButton
                link
                type="primary"
                size="small"
                @click="handleForm(item)"
                v-hasPermi="['mes:md-item:update']"
              >
                编辑
              </ElButton>
              <ElButton
                link
                type="danger"
                size="small"
                @click="handleDelete(item.id!)"
                v-hasPermi="['mes:md-item:delete']"
              >
                删除
              </ElButton>
            </div>
          </div>
        </ElCard>
      </ElCol>
      <!-- 空状态 -->
      <ElCol :span="24" v-if="!loading && list.length === 0">
        <ElEmpty description="暂无 SOP 数据" />
      </ElCol>
    </ElRow>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="500px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        v-loading="formLoading"
      >
        <ElFormItem label="标题" prop="title">
          <ElInput v-model="formData.title" placeholder="请输入标题" />
        </ElFormItem>
        <ElFormItem label="展示顺序" prop="sort">
          <ElInputNumber
            v-model="formData.sort"
            :min="0"
            controls-position="right"
            class="!w-1/1"
          />
        </ElFormItem>
        <ElFormItem label="所属工序" prop="processId">
          <ProProcessSelect v-model="formData.processId" />
        </ElFormItem>
        <ElFormItem label="内容说明" prop="description">
          <ElInput
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入详细描述"
          />
        </ElFormItem>
        <ElFormItem label="图片" prop="url">
          <ImageUpload v-model="formData.url" />
        </ElFormItem>
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
