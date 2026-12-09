<!-- 地区树表页 -->
<script setup lang="tsx">
import type { Column } from 'element-plus'

import type { AreaNodeRespVO } from '@/api/system/area'

import { getAreaTree } from '@/api/system/area'

import AreaForm from './modules/form.vue'

defineOptions({ name: 'SystemArea' })

// 表格的 column 字段
const columns: Column[] = [
  {
    dataKey: 'id', // 需要渲染当前列的数据字段
    title: '编号', // 显示在单元格表头的文本
    width: 400, // 当前列的宽度，必须设置
    fixed: true, // 是否固定列
    key: 'id' // 树形展开对应的 key
  },
  {
    dataKey: 'name',
    title: '地名',
    width: 200
  }
]
const loading = ref(true)
const list = ref<AreaNodeRespVO[]>([])
const formRef = ref<InstanceType<typeof AreaForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getAreaTree()
  } finally {
    loading.value = false
  }
}

/** 打开 IP 查询 */
function handleIpQuery() {
  formRef.value?.open()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="地区 & IP" url="https://doc.iocoder.cn/area-and-ip/" />

  <!-- 操作栏 -->
  <ContentWrap>
    <el-button type="primary" plain @click="handleIpQuery">
      <Icon icon="ep:plus" class="mr-5px" /> IP 查询
    </el-button>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div style="width: 100%; height: 700px">
      <!-- AutoResizer 自动调节大小 -->
      <el-auto-resizer>
        <template #default="{ height, width }">
          <!-- Virtualized Table 虚拟化表格：高性能，解决表格在大数据量下的卡顿问题 -->
          <el-table-v2
            v-loading="loading"
            :columns="columns"
            :data="list"
            :width="width"
            :height="height"
            expand-column-key="id"
          />
        </template>
      </el-auto-resizer>
    </div>
  </ContentWrap>

  <!-- IP 查询弹窗 -->
  <AreaForm ref="formRef" />
</template>
