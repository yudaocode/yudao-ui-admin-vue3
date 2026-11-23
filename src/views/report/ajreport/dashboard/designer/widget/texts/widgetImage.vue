<template>
  <div class="imagebox" :style="styleColor">
    <img
      :class="transStyle.startRotate ? 'startImg' : ''"
      :style="imgStyle"
      :src="imgStyle.imageAdress"
      alt=""
    />
  </div>
</template>
<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

export default {
  name: 'WidgetImage',
  components: {},
  mixins: [widgetMixin],
  props: {
    value: Object,
    ispreview: Boolean
  },
  data() {
    return {
      options: {}
    }
  },
  computed: {
    transStyle() {
      return this.objToOne(this.options)
    },
    styleColor() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        background: this.transStyle.background,
        'text-align': this.transStyle.textAlign,
        width: this.transStyle.width + 'px',
        height: this.transStyle.height + 'px',
        left: this.transStyle.left + 'px',
        top: this.transStyle.top + 'px',
        right: this.transStyle.right + 'px'
      }
    },
    imgStyle() {
      return {
        imageAdress: this.transStyle.imageAdress,
        'border-radius': this.transStyle.borderRadius + 'px',
        opacity: this.transStyle.transparency / 100,
        animation: this.transStyle.startRotate
          ? 'ajreport-turn ' + (101 - this.transStyle.rotationSpeed) / 10 + 's linear infinite'
          : 'none'
      }
    }
  },
  watch: {
    value: {
      handler(val) {
        this.options = val
      },
      deep: true
    }
  },
  created() {
    this.options = this.value
  },
  mounted() {},
  methods: {}
}
</script>

<style scoped lang="scss">
.imagebox {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.imagebox img {
  width: 100%;
  height: 100%;
}

.startImg {
  animation: ajreport-turn 1s linear infinite;
}
</style>

<!-- keyframes 不能 scoped（inline style 引用其名称），使用带前缀的唯一名称避免污染宿主 -->
<style lang="scss">
@keyframes ajreport-turn {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
