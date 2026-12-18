<script lang="ts" setup>
import type { TenantRespVO } from '@/api/system/tenant'
import { ref, onMounted } from 'vue'

import { getSimpleTenantList } from '@/api/system/tenant'
import { getVisitTenantId, setVisitTenantId } from '@/utils/auth'
import { useEmitt } from '@/hooks/web/useEmitt'
import { useMessage } from '@/hooks/web/useMessage'
import { useTagsView } from '@/hooks/web/useTagsView'

const message = useMessage()
const tagsView = useTagsView()
const { emitter } = useEmitt()

const value = ref(getVisitTenantId()) // 当前选中的租户 ID
const tenants = ref<TenantRespVO[]>([])

/** 切换访问租户：只保留当前标签页并刷新 */
const handleChange = (id: number) => {
  setVisitTenantId(id)
  // 先通知按租户保存数据的模块清空旧租户状态，再刷新当前页
  emitter.emit('tenant:change')
  tagsView.closeOther()
  tagsView.refreshPage()
  const tenant = tenants.value.find((item) => item.id === id)
  if (tenant) {
    message.success(`切换当前租户为: ${tenant.name}`)
  }
}

/** 初始化 */
onMounted(async () => {
  tenants.value = await getSimpleTenantList()
})
</script>

<template>
  <div>
    <el-select
      filterable
      placeholder="请选择租户"
      class="!w-180px"
      v-model="value"
      @change="handleChange"
      clearable
    >
      <el-option v-for="item in tenants" :key="item.id" :label="item.name" :value="item.id" />
    </el-select>
  </div>
</template>
