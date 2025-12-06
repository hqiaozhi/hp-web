<template>
  <div class="home">
    <!-- 添加图表容器 -->
    <div v-if="chartData.length > 0" class="chart-container">
      <div ref="chartRef" class="chart"></div>
    </div>

    <div v-if="data">
      <h2>实时数据:</h2>
      <div class="data-display" v-html="formatText(data)"></div>
    </div>
    <div v-if="loading">加载中...</div>
    <div v-if="error" class="error">
      <h2>错误信息:</h2>
      <div class="error-display" v-html="formatText(error)"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import request from '@/api/request'
import * as echarts from 'echarts'

const data = ref<string | null>(null)
const loading = ref<boolean>(false)
const error = ref<string | null>(null)
const chartRef = ref<HTMLDivElement | null>(null)
// 使用 echarts 提供的正确类型
let echartsInstance: echarts.ECharts | null = null

// 图表数据
const chartData = ref<Array<{ name: string; value: number }>>([])

// 格式化文本，处理多种换行符和特殊字符
const formatText = (text: string | null) => {
  if (!text) return ''

  // 先将文本转义，防止 XSS 攻击
  const escapedText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

  // 处理换行符
  return escapedText
    .replace(/\\n/g, '<br>') // 处理字面量 \n
    .replace(/\n/g, '<br>') // 处理实际换行符
}

// 存储 resize 处理函数的引用
let resizeHandler: (() => void) | null = null

// 初始化图表
const initChart = () => {
  if (!chartRef.value || chartData.value.length === 0) return

  try {
    // 销毁之前的实例
    if (echartsInstance) {
      echartsInstance.dispose()
    }

    // 初始化新的实例
    echartsInstance = echarts.init(chartRef.value)

    // 配置图表选项
    const option: echarts.EChartsOption = {
      title: {
        text: 'Prometheus 指标概览',
        left: 'center',
      },
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b} : {c} ({d}%)',
      },
      legend: {
        orient: 'vertical',
        left: 'left',
      },
      series: [
        {
          name: '指标值',
          type: 'pie',
          radius: '50%',
          data: chartData.value,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
        },
      ],
    }

    // 设置配置项
    echartsInstance.setOption(option)

    // 监听窗口大小变化以重置图表大小
    const handleResize = () => {
      echartsInstance?.resize()
    }

    window.addEventListener('resize', handleResize)

    // 返回清理函数
    return handleResize
  } catch (err) {
    console.error('初始化图表失败:', err)
    error.value = '图表加载失败: ' + (err as Error).message
    return null
  }
}

// 解析 Prometheus 指标数据
const parseMetricsData = (metricsText: string) => {
  const lines = metricsText.split('\n')
  const parsedData: Array<{ name: string; value: number }> = []

  for (const line of lines) {
    // 跳过注释行和空行
    if (line.startsWith('#') || line.trim() === '') continue

    // 匹配指标行 (例如: go_goroutines 123)
    const match = line.match(/^([a-zA-Z0-9_]+)\s+([0-9.]+)/)
    if (match) {
      const name = match[1]
      const value = match?.[2] ? parseFloat(match[2]) : NaN
      // 确保 match 和 match[2] 都存在后再进行转换

      // 确保 name 存在且不为空，且数值有效
      if (name && !isNaN(value)) {
        parsedData.push({ name, value })
      }
    }
  }

  // 取前10个指标用于展示
  chartData.value = parsedData.slice(0, 10)
}

// 发送请求（已自动携带 Token、统一错误处理）
const fetchData = async () => {
  try {
    loading.value = true
    error.value = null

    // 调用后端接口（替换为你的实际接口路径）
    const res = await request({
      url: import.meta.env.VITE_APP_BASE_API + '/metrics',
      method: 'get',
    })

    // 直接展示响应数据
    data.value = typeof res === 'string' ? res : JSON.stringify(res, null, 2)

    // 如果返回的是字符串，尝试解析为图表数据
    if (typeof res === 'string') {
      parseMetricsData(res)
      // 在下一个 DOM 更新周期初始化图表
      setTimeout(() => {
        // 保存 resize 处理函数
        resizeHandler = initChart() || null
      }, 0)
    }
  } catch (err) {
    // 展示错误信息，确保类型正确
    let errorMessage: string
    if (err instanceof Error) {
      errorMessage = err.message
    } else if (typeof err === 'string') {
      errorMessage = err
    } else {
      errorMessage = JSON.stringify(err, null, 2)
    }
    error.value = errorMessage
    console.error('获取数据失败：', err)
  } finally {
    loading.value = false
  }
}

// 组件挂载时的处理
onMounted(() => {
  // 可以在这里添加一些初始化逻辑
  fetchData()
})

// 组件卸载时销毁图表实例
onBeforeUnmount(() => {
  // 移除窗口大小变化监听器
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler)
  }

  // 销毁图表实例
  if (echartsInstance) {
    echartsInstance.dispose()
  }
})
</script>

<style scoped>
.chart-container {
  margin: 20px 0;
}

.chart {
  width: 100%;
  height: 400px;
  margin: 20px 0;
}

.error {
  color: red;
  margin-top: 10px;
}

.data-display,
.error-display {
  background-color: #f5f5f5;
  padding: 15px;
  border-radius: 6px;
  margin: 10px 0;
  font-family: 'Courier New', Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
  overflow-x: auto;
  white-space: pre-wrap;
  word-wrap: break-word;
  word-break: break-all;
  max-width: 100%;
  box-sizing: border-box;
}

.data-display {
  background-color: #e8f4fd;
  border: 1px solid #b3d9ff;
}

.error-display {
  background-color: #ffebee;
  border: 1px solid #ffcdd2;
}

/* 确保中文正确显示 */
.data-display,
.error-display {
  font-family: 'Courier New', Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace, sans-serif;
  unicode-bidi: embed;
}

/* 处理长单词和URL */
.data-display,
.error-display {
  word-break: break-word;
  hyphens: auto;
}
</style>
