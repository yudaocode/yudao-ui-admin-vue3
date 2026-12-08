<!-- AI 沙箱：沙箱配置、沙箱实例 -->
<template>
  <doc-alert title="Agent 沙箱" url="https://doc.iocoder.cn/ai/sandbox/" />
  <ContentWrap>
    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane label="沙箱配置" name="config">
        <SandboxConfigList v-if="activeTab === 'config'" @open-instance="openInstance" />
      </el-tab-pane>
      <el-tab-pane label="沙箱实例" name="instance">
        <SandboxInstanceList
          v-if="activeTab === 'instance'"
          :sandbox-config-id="instanceConfigId"
        />
      </el-tab-pane>
    </el-tabs>
  </ContentWrap>
</template>

<script setup lang="ts">
import type { AiSandboxConfigRespVO } from '@/api/ai1/sandbox'
import SandboxConfigList from './config/index.vue'
import SandboxInstanceList from './instance/index.vue'

/** AI 沙箱 */
defineOptions({ name: 'AiSandbox' })

const activeTab = ref('config') // 当前页签：config 沙箱配置；instance 沙箱实例
const instanceConfigId = ref<number>() // 沙箱实例页签预填的配置：从「查看容器」进入时带入

/** 查看容器：切到沙箱实例页签，按该配置筛选 */
const openInstance = (config: AiSandboxConfigRespVO) => {
  instanceConfigId.value = config.id
  activeTab.value = 'instance'
}

/** 手动切换页签：直接点开沙箱实例时查看全部配置 */
const handleTabChange = () => {
  instanceConfigId.value = undefined
}
</script>
