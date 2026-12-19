<script setup lang="ts">
import type { IotProductRespVO } from '@/api/iot/product/product'

import { useClipboard } from '@vueuse/core'

import { syncProductPropertyTable, updateProductStatus } from '@/api/iot/product/product'
import { ProductForm } from '@/views/iot/product/product/components'
import { ProductStatusEnum } from '@/utils/constants'

const { product } = defineProps<{ product: IotProductRespVO }>()
const emit = defineEmits<{ refresh: [] }>()

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const formRef = ref<InstanceType<typeof ProductForm>>()

/** 复制到剪贴板 */
async function copyToClipboard(text: string) {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 跳转到设备管理 */
function goToDeviceList(productId: number) {
  push({ name: 'IoTDevice', query: { productId } })
}

/** 编辑产品 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 发布产品 */
async function confirmPublish(id: number) {
  try {
    await message.confirm(`确认要发布产品「${product.name}」吗？`)
  } catch {
    return
  }
  await updateProductStatus(id, ProductStatusEnum.PUBLISHED)
  message.success('发布成功')
  formRef.value!.close() // 关闭弹框
  emit('refresh')
}

/** 撤销发布产品 */
async function confirmUnpublish(id: number) {
  try {
    await message.confirm(`确认要撤销发布产品「${product.name}」吗？`)
  } catch {
    return
  }
  await updateProductStatus(id, ProductStatusEnum.UNPUBLISHED)
  message.success('撤销发布成功')
  formRef.value!.close() // 关闭弹框
  emit('refresh')
}

/** 同步物模型超级表结构 */
async function confirmSyncPropertyTable(id: number) {
  try {
    await message.confirm(`确认要同步产品「${product.name}」的物模型超级表结构吗？`)
  } catch {
    return
  }
  await syncProductPropertyTable(id)
  message.success('同步成功')
}
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <el-col>
          <el-row>
            <span class="text-xl font-bold">{{ product.name }}</span>
          </el-row>
        </el-col>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <el-button
          @click="handleForm(product.id)"
          v-hasPermi="['iot:product:update']"
          :disabled="product.status === ProductStatusEnum.PUBLISHED"
        >
          编辑
        </el-button>
        <el-button
          type="primary"
          @click="confirmPublish(product.id)"
          v-hasPermi="['iot:product:update']"
          v-if="product.status === ProductStatusEnum.UNPUBLISHED"
        >
          发布
        </el-button>
        <el-button
          type="danger"
          @click="confirmUnpublish(product.id)"
          v-hasPermi="['iot:product:update']"
          v-if="product.status === ProductStatusEnum.PUBLISHED"
        >
          撤销发布
        </el-button>
        <el-button
          @click="confirmSyncPropertyTable(product.id)"
          v-hasPermi="['iot:product:update']"
        >
          同步物模型表结构
        </el-button>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <el-descriptions :column="1" direction="horizontal">
      <el-descriptions-item label="ProductKey">
        {{ product.productKey }}
        <el-button @click="copyToClipboard(product.productKey)">复制</el-button>
      </el-descriptions-item>
      <el-descriptions-item label="设备总数">
        <span class="ml-20px mr-10px">{{ product.deviceCount ?? '加载中...' }}</span>
        <el-button @click="goToDeviceList(product.id)">前往管理</el-button>
      </el-descriptions-item>
    </el-descriptions>
  </ContentWrap>
  <!-- 表单弹窗：添加/修改 -->
  <ProductForm ref="formRef" @success="emit('refresh')" />
</template>
