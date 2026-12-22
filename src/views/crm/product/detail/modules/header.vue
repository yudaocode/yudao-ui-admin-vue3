<!-- 产品详情：头部概要 -->
<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'

import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { ProductForm } from '@/views/crm/product/components'

const { product } = defineProps<{ product: Partial<CrmProductRespVO> }>()
const emit = defineEmits<{ refresh: [] }>()

const formRef = ref<InstanceType<typeof ProductForm>>()

/** 编辑产品 */
function handleEdit() {
  formRef.value?.open(product.id)
}
</script>

<template>
  <div>
    <div class="flex items-start justify-between">
      <div>
        <ElCol>
          <ElRow>
            <span class="text-xl font-bold">{{ product.name }}</span>
          </ElRow>
        </ElCol>
      </div>
      <div>
        <!-- 右上：按钮 -->
        <ElButton @click="handleEdit" v-hasPermi="['crm:product:update']"> 编辑 </ElButton>
      </div>
    </div>
  </div>
  <ContentWrap class="mt-10px">
    <ElDescriptions :column="5" direction="vertical">
      <ElDescriptionsItem label="产品类别">{{ product.categoryName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="产品单位">
        <DictTag :type="DICT_TYPE.CRM_PRODUCT_UNIT" :value="product.unit ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="产品价格"> {{ formatYuan(product.price) }} 元 </ElDescriptionsItem>
      <ElDescriptionsItem label="产品编码">{{ product.no }}</ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>
  <!-- 表单弹窗 -->
  <ProductForm ref="formRef" @success="emit('refresh')" />
</template>
