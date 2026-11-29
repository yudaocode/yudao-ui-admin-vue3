<!-- TODO @AI：去掉？ -->
<template>
  <!-- 开始区：顶行问候与新建会话；下方左栏继续会话、右栏从 Agent 新建，窄屏先会话后 Agent 堆叠 -->
  <div class="ai-home-card ai-home-hero mb-16px p-24px">
    <div class="flex flex-wrap items-center gap-16px">
      <div class="min-w-0 flex-1 truncate text-22px font-600 text-[var(--el-text-color-primary)]">
        {{ greeting }}，{{ nickname }}
      </div>
      <el-button type="primary" size="large" @click="emit('new')">
        <Icon icon="ep:plus" class="mr-5px" /> 新建会话
      </el-button>
    </div>
    <el-row :gutter="24" class="mt-20px">
      <el-col :xs="24" :lg="12" class="ai-home-hero__col ai-home-hero__sessions">
        <slot name="sessions"></slot>
      </el-col>
      <el-col :xs="24" :lg="12" class="ai-home-hero__col">
        <slot name="agents"></slot>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { formatAxis } from '@/utils/formatTime'
import { useUserStore } from '@/store/modules/user'

/** AI 首页：开始区 */
defineOptions({ name: 'AiHomeHero' })

const emit = defineEmits<{
  new: [] // 新建会话
}>()

const userStore = useUserStore() // 用户信息

const greeting = formatAxis(new Date()) // 问候语
const nickname = computed(() => userStore.getUser.nickname)
</script>

<style lang="scss" scoped>
.ai-home-hero {
  background-image: linear-gradient(
    90deg,
    var(--el-color-primary-light-9) 0%,
    var(--el-bg-color-overlay) 46%
  );

  // 手机宽度：收窄外层内边距，把空间留给会话与 Agent
  @media (width < 768px) {
    padding: 16px;
  }

  // 两栏各自作为容器：栏内按栏的实际宽度排布，侧边菜单展开、收起都能正确响应
  &__col {
    container-type: inline-size;
  }

  // 两栏面板：白底分区，与外层渐变卡区分层级
  :deep(.ai-home-panel) {
    height: 100%;
    padding: 16px;
    background-color: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-light);
    border-radius: 8px;
  }

  @container (width < 440px) {
    :deep(.ai-home-panel) {
      padding: 12px 8px;
    }
  }

  // 与 el-col 的 lg 断点一致：上下堆叠时会话栏与 Agent 栏之间留出间距
  @media (width < 1200px) {
    &__sessions {
      margin-bottom: 16px;
    }
  }
}
</style>
