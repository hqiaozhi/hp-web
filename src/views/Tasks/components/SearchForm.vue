<template>
  <div class="search-form">
    <el-form :model="searchForm" label-width="60px" inline @submit.prevent="handleSearch">
      <el-form-item label="搜索">
        <el-input
          v-model="searchForm.name"
          placeholder="请输入任务名称"
          clearable
          style="width: 200px"
          @keyup.enter="handleSearch"
        />
      </el-form-item>

      <el-form-item label="状态">
        <el-select v-model="searchForm.status" placeholder="请选择" clearable style="width: 150px">
          <el-option label="已停止" :value="1" />
          <el-option label="已调度" :value="0" />
        </el-select>
      </el-form-item>

      <el-form-item label="类型">
        <el-select
          v-model="searchForm.probe_type"
          placeholder="请选择"
          clearable
          style="width: 150px"
        >
          <el-option label="HTTP" :value="0" />
          <el-option label="TCP" :value="1" />
          <el-option label="DNS" :value="2" />
          <el-option label="PING" :value="3" />
        </el-select>
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { type QueryTaskListParams } from '@/types/tasks'

// 定义搜索表单的 emits
interface SearchFormEmits {
  (
    e: 'search',
    params: Omit<QueryTaskListParams, 'page' | 'page_size' | 'ids' | 'sort_field' | 'sort_order'>,
  ): void
  (e: 'reset'): void
}

const emit = defineEmits<SearchFormEmits>()

// 搜索表单数据 - 使用 QueryTaskListParams 的字段
const searchForm = reactive({
  name: '',
  status: undefined as number | undefined,
  probe_type: undefined as number | undefined,
})

// 处理搜索
const handleSearch = () => {
  // 发送搜索参数（不包含分页信息）
  emit('search', {
    name: searchForm.name || undefined,
    status: searchForm.status,
    probe_type: searchForm.probe_type,
  })
}

// 处理重置
const handleReset = () => {
  searchForm.name = ''
  searchForm.status = undefined
  searchForm.probe_type = undefined
  emit('reset')
}
</script>

<style scoped>
.search-form {
  background-color: #f5f7fa;
}
</style>
