<!--
  AJ-Report components/AnjiPlus/anji-select.vue 的最小移植，仅保留 widgetSelect 用到的“本地选项”能力：
  value（v-model:value）、placeholder、localOptions、label、option、clearable。
  远程数据（url / dictCode）、多选、allowCreate 等 widgetSelect 没用到的能力未移植。
-->
<template>
  <div>
    <el-select
      v-model="selectValue"
      :clearable="clearable"
      filterable
      class="filter-item"
      :placeholder="placeholder"
      @change="change"
    >
      <el-option
        v-for="(item, index) in options"
        :key="index"
        :label="getItemLabel(item, label)"
        :value="item[option] + ''"
      />
    </el-select>
  </div>
</template>

<script>
// TODO @AI：优化代码；
// TODO @AI：uncoss
export default {
  name: 'AnjiSelect',
  props: {
    value: null,
    placeholder: null,
    label: {
      type: String,
      default: 'text'
    },
    option: {
      type: String,
      default: 'id'
    },
    localOptions: null,
    clearable: {
      type: Boolean,
      default: true
    }
  },
  emits: ['update:value', 'input', 'change'],
  data() {
    return {
      options: null,
      selectValue: null
    }
  },
  watch: {
    localOptions(val) {
      this.options = val
    },
    value: {
      handler(val) {
        if (val != null) {
          this.selectValue = val + ''
        } else {
          this.selectValue = ''
        }
      },
      immediate: true
    }
  },
  mounted() {
    this.options = this.localOptions
  },
  methods: {
    change(value) {
      this.$emit('update:value', value)
      this.$emit('input', value)

      // 根据当前值，找出对应的选项
      const optionItem = Object.values(this.options || {}).find(
        (item) => item[this.option] == value
      )
      this.$emit('change', value, optionItem)
    },
    // 根据用户配置的label，生成对应的标签
    getItemLabel(item, label) {
      if (label.indexOf('${') < 0) {
        return item[label]
      }
      const reg = /\$\{[a-zA-Z0-9]*\}/g
      const list = label.match(reg)
      let result = label
      for (let i = 0; i < list.length; i++) {
        const sub = list[i]
        const key = sub.replace('${', '').replace('}', '')
        result = result.replace(sub, item[key])
      }
      return result
    }
  }
}
</script>

<style lang="scss" scoped>
.el-select {
  width: 100%;
}
</style>
