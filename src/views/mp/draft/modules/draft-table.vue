<script lang="ts" setup>
import type { MpDraftItem } from '@/api/mp/draft'

import { WxNews } from '@/views/mp/components/wx-news'

const props = defineProps<{
  list: MpDraftItem[]
  loading: boolean
}>()

const emit = defineEmits<{
  publish: [item: MpDraftItem]
  update: [item: MpDraftItem]
  delete: [item: MpDraftItem]
}>()
</script>

<template>
  <div class="waterfall" v-loading="props.loading">
    <template v-for="(item, index) in props.list" :key="index">
      <div class="waterfall-item" v-if="item.content && item.content.newsItem">
        <WxNews :articles="item.content.newsItem" />
        <!-- 操作按钮 -->
        <ElRow>
          <ElButton
            type="success"
            circle
            @click="emit('publish', item)"
            v-hasPermi="['mp:free-publish:submit']"
          >
            <Icon icon="fa:upload" />
          </ElButton>
          <ElButton
            type="primary"
            circle
            @click="emit('update', item)"
            v-hasPermi="['mp:draft:update']"
          >
            <Icon icon="ep:edit" />
          </ElButton>
          <ElButton
            type="danger"
            circle
            @click="emit('delete', item)"
            v-hasPermi="['mp:draft:delete']"
          >
            <Icon icon="ep:delete" />
          </ElButton>
        </ElRow>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.waterfall {
  width: 100%;
  column-gap: 10px;
  column-count: 5;
  margin: 0 auto;

  .waterfall-item {
    padding: 10px;
    margin-bottom: 10px;
    break-inside: avoid;
    border: 1px solid #eaeaea;
  }
}

@media (width >= 992px) and (width <= 1300px) {
  .waterfall {
    column-count: 3;
  }
}

@media (width >= 768px) and (width <= 991px) {
  .waterfall {
    column-count: 2;
  }
}

@media (width <= 767px) {
  .waterfall {
    column-count: 1;
  }
}
</style>
