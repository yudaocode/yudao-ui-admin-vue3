<script lang="ts" setup>
import type { NewsItem } from './types'

import { uploadNewsImage } from '@/api/mp/material'

import CoverSelect from './cover-select.vue'
import { createEmptyNewsItem } from './types'

defineOptions({ name: 'NewsForm' })

const message = useMessage()

const props = defineProps<{
  isCreating: boolean
  modelValue: NewsItem[] | null
}>()

const accountId = inject<number>('accountId')

const emit = defineEmits<{
  'update:modelValue': [value: NewsItem[]]
}>()
const newsList = computed<NewsItem[]>({
  get() {
    return props.modelValue === null ? [createEmptyNewsItem()] : props.modelValue
  },
  set(val) {
    emit('update:modelValue', val)
  }
})

const activeNewsIndex = ref(0)
const activeNewsItem = computed<NewsItem>(() => newsList.value[activeNewsIndex.value])

/** 将图文向下移动 */
function moveDownNews(index: number) {
  const temp = newsList.value[index]
  newsList.value[index] = newsList.value[index + 1]
  newsList.value[index + 1] = temp
  activeNewsIndex.value = index + 1
}

/** 将图文向上移动 */
function moveUpNews(index: number) {
  const temp = newsList.value[index]
  newsList.value[index] = newsList.value[index - 1]
  newsList.value[index - 1] = temp
  activeNewsIndex.value = index - 1
}

/** 移除图文 */
async function removeNews(index: number) {
  try {
    await message.confirm('确定删除该图文吗?')
    newsList.value.splice(index, 1)
    if (activeNewsIndex.value === index) {
      activeNewsIndex.value = 0
    }
  } catch {
    // empty
  }
}

/** 添加图文 */
function plusNews() {
  newsList.value.push(createEmptyNewsItem())
  activeNewsIndex.value = newsList.value.length - 1
}

/** 上传当前公众号的正文图片，插入公众号返回的图片地址 */
async function uploadImage(file: File) {
  const res = await uploadNewsImage({ accountId: unref(accountId)!, file })
  return res.data
}
</script>

<template>
  <ElContainer>
    <ElAside width="40%">
      <div class="select-item">
        <div v-for="(news, index) in newsList" :key="index">
          <div
            class="news-main father"
            v-if="index === 0"
            :class="{ activeAddNews: activeNewsIndex === index }"
            @click="activeNewsIndex = index"
          >
            <div class="news-content">
              <img class="material-img" :src="news.thumbUrl" />
              <div class="news-content-title">{{ news.title }}</div>
            </div>
            <div class="child" v-if="newsList.length > 1">
              <ElButton type="info" circle size="small" @click="() => moveDownNews(index)">
                <Icon icon="ep:arrow-down-bold" />
              </ElButton>
              <ElButton
                v-if="isCreating"
                type="danger"
                circle
                size="small"
                @click="() => removeNews(index)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </div>
          </div>
          <div
            class="news-main-item father"
            v-if="index > 0"
            :class="{ activeAddNews: activeNewsIndex === index }"
            @click="activeNewsIndex = index"
          >
            <div class="news-content-item">
              <div class="news-content-item-title">{{ news.title }}</div>
              <div class="news-content-item-img">
                <img class="material-img" :src="news.thumbUrl" width="100%" />
              </div>
            </div>
            <div class="child">
              <ElButton
                v-if="newsList.length > index + 1"
                circle
                type="info"
                size="small"
                @click="() => moveDownNews(index)"
              >
                <Icon icon="ep:arrow-down-bold" />
              </ElButton>
              <ElButton
                v-if="index > 0"
                type="info"
                circle
                size="small"
                @click="() => moveUpNews(index)"
              >
                <Icon icon="ep:arrow-up-bold" />
              </ElButton>
              <ElButton
                v-if="isCreating"
                type="danger"
                size="small"
                circle
                @click="() => removeNews(index)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </div>
          </div>
        </div>
        <ElRow justify="center" class="ope-row">
          <ElButton
            type="primary"
            circle
            @click="plusNews"
            v-if="newsList.length < 8 && isCreating"
          >
            <Icon icon="ep:plus" />
          </ElButton>
        </ElRow>
      </div>
    </ElAside>
    <ElMain>
      <div v-if="newsList.length > 0">
        <!-- 标题、作者、原文地址 -->
        <ElRow :gutter="20">
          <ElInput v-model="activeNewsItem.title" placeholder="请输入标题（必填）" />
          <ElInput
            v-model="activeNewsItem.author"
            placeholder="请输入作者"
            style="margin-top: 5px"
          />
          <ElInput
            v-model="activeNewsItem.contentSourceUrl"
            placeholder="请输入原文地址"
            style="margin-top: 5px"
          />
        </ElRow>
        <!-- 封面和摘要 -->
        <ElRow :gutter="20">
          <ElCol :span="12">
            <CoverSelect v-model="activeNewsItem" :is-first="activeNewsIndex === 0" />
          </ElCol>
          <ElCol :span="12">
            <p>摘要:</p>
            <ElInput
              :rows="8"
              type="textarea"
              v-model="activeNewsItem.digest"
              placeholder="请输入摘要"
              class="digest"
              maxlength="120"
            />
          </ElCol>
        </ElRow>
        <!--富文本编辑器组件-->
        <ElRow>
          <Editor v-model="activeNewsItem.content" :upload-image="uploadImage" />
        </ElRow>
      </div>
    </ElMain>
  </ElContainer>
</template>

<style lang="scss" scoped>
.ope-row {
  padding-top: 5px;
  margin-top: 5px;
  text-align: center;
  border-top: 1px solid #eaeaea;
}

.el-row {
  margin-bottom: 20px;
}

.el-row:last-child {
  margin-bottom: 0;
}

.digest {
  display: inline-block;
  width: 100%;
  vertical-align: top;
}

/* 新增图文 */
.news-main {
  width: 100%;
  height: 120px;
  margin: auto;
  background-color: #fff;
}

.news-content {
  position: relative;
  width: 100%;
  height: 120px;
  background-color: #acadae;
}

.news-content-title {
  position: absolute;
  bottom: 0;
  left: 0;
  display: inline-block;
  width: 98%;
  height: 25px;
  padding: 1%;
  overflow: hidden;
  font-size: 15px;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
  background-color: black;
  opacity: 0.65;
}

.news-main-item {
  width: 100%;
  padding: 5px 0;
  margin: auto;
  background-color: #fff;
  border-top: 1px solid #eaeaea;
}

.news-content-item {
  position: relative;
  margin-left: -3px;
}

.news-content-item-title {
  display: inline-block;
  width: 70%;
  font-size: 12px;
}

.news-content-item-img {
  display: inline-block;
  width: 25%;
  background-color: #acadae;
}

.select-item {
  width: 60%;
  padding: 10px;
  margin: 0 auto 10px;
  border: 1px solid #eaeaea;

  .activeAddNews {
    border: 5px solid #2bb673;
  }
}

.father .child {
  position: relative;
  bottom: 25px;
  display: none;
  text-align: center;
}

.father:hover .child {
  display: block;
}

.material-img {
  width: 100%;
  height: 100%;
}
</style>
