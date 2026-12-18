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
    // 发起删除
    await deleteProductSop(id)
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
      @click="handleForm()"
      class="mb-10px"
      v-hasPermi="['mes:md-item:create']"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加 SOP
    </el-button>
    <!-- SOP 卡片列表 -->
    <el-row :gutter="12" v-loading="loading">
      <el-col :span="6" v-for="item in list" :key="item.id" class="mb-12px">
        <el-card shadow="hover" :body-style="{ padding: '0px' }">
          <!-- 图片区域 -->
          <div class="cursor-pointer" @click="handlePreview(item.url)">
            <el-image v-if="item.url" :src="item.url" fit="cover" class="w-full h-160px block" />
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
              <el-button
                link
                type="primary"
                size="small"
                @click="handleForm(item)"
                v-hasPermi="['mes:md-item:update']"
              >
                编辑
              </el-button>
              <el-button
                link
                type="danger"
                size="small"
                @click="handleDelete(item.id!)"
                v-hasPermi="['mes:md-item:delete']"
              >
                删除
              </el-button>
            </div>
          </div>
        </el-card>
      </el-col>
      <!-- 空状态 -->
      <el-col :span="24" v-if="!loading && list.length === 0">
        <el-empty description="暂无 SOP 数据" />
      </el-col>
    </el-row>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="500px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        v-loading="formLoading"
      >
        <el-form-item label="标题" prop="title">
          <el-input v-model="formData.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="展示顺序" prop="sort">
          <el-input-number
            v-model="formData.sort"
            :min="0"
            controls-position="right"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="所属工序" prop="processId">
          <ProProcessSelect v-model="formData.processId" />
        </el-form-item>
        <el-form-item label="内容说明" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入详细描述"
          />
        </el-form-item>
        <el-form-item label="图片" prop="url">
          <ImageUpload v-model="formData.url" />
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
  </div>
</template>
