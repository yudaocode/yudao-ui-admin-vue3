<!-- 微信聊天中的分享卡片预览 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyWechatSharePreview' })

defineProps<{
  description: string // 描述
  image: string // 图标地址，为空时使用默认图标
  title: string // 标题
}>()

const DEFAULT_IMAGE = `${import.meta.env.BASE_URL}logo.gif`
</script>

<template>
  <div class="wechat-share-preview">
    <div class="wechat-share-preview__card">
      <div class="wechat-share-preview__title">{{ title }}</div>
      <div class="flex items-start gap-8px">
        <div class="wechat-share-preview__description">{{ description }}</div>
        <img :src="image || DEFAULT_IMAGE" alt="分享图标" class="wechat-share-preview__image" />
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
/* 模拟微信聊天界面，使用微信的固定配色，不跟随后台主题 */
.wechat-share-preview {
  width: 320px;
  padding: 16px;
  background: #ededed;
  border-radius: 8px;
  box-sizing: border-box;

  &__card {
    width: 240px;
    padding: 12px;
    margin-left: auto;
    line-height: 1.4;
    background: #fff;
    border-radius: 6px;
    box-sizing: border-box;
  }

  &__title {
    display: -webkit-box;
    margin-bottom: 6px;
    overflow: hidden;
    font-size: 15px;
    color: #191919;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  &__description {
    display: -webkit-box;
    min-width: 0;
    overflow: hidden;
    font-size: 12px;
    color: #888;
    flex: 1;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }

  &__image {
    width: 48px;
    height: 48px;
    object-fit: cover;
    flex-shrink: 0;
  }
}
</style>
