import * as React from 'react'
import { createRoot } from 'react-dom/client'
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
} from '@tanstack/react-query'

import { VirtualStickyTable, type Column } from './virtual-sticky-table'

import './index.css'

// ---- 固定第一列配置 ----
const FIXED_FIRST_COLUMN: Column = {
  dataKey: '__field_name__',
  name: '项目',
  width: 80,
}

// ---- 固定的字段名（行） ----
const FIELD_NAMES = [
  '营业总收入',
  '营业收入',
  '营业总成本',
  '营业成本',
  '税金及附加',
  '销售费用',
  '管理费用',
  '研发费用',
  '财务费用',
  '利息费用',
  '利息收入',
  '其他收益',
  '投资收益',
  '公允价值变动收益',
  '信用减值损失',
  '资产减值损失',
  '资产处置收益',
  '营业利润',
  '营业外收入',
  '营业外支出',
  '利润总额',
  '所得税费用',
  '净利润',
  '归属于母公司所有者的净利润',
  '少数股东损益',
  '基本每股收益',
  '稀释每股收益',
]

// ---- 模拟服务器返回的日期数据 ----
const COLS_PER_PAGE = 10
const MAX_PAGES = 50

interface PageData {
  dates: string[]
  values: Record<string, number[]> // fieldName -> values for each date
  nextCursor: number | null
}

function generateDateStr(index: number): string {
  // 从 2024-12-31 开始往前推
  const base = new Date(2024, 11, 31) // 2024-12-31
  base.setMonth(base.getMonth() - index)
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`
}

async function fetchDatePage({ pageParam = 0 }): Promise<PageData> {
  // 模拟网络延迟
  await new Promise((r) => setTimeout(r, 500))

  const startIndex = pageParam * COLS_PER_PAGE
  const dates = Array.from({ length: COLS_PER_PAGE }, (_, i) =>
    generateDateStr(startIndex + i),
  )

  const values: Record<string, number[]> = {}
  FIELD_NAMES.forEach((fieldName) => {
    values[fieldName] = dates.map(
      () => Math.round((Math.random() * 10000 + 1000) * 100) / 100,
    )
  })

  return {
    dates,
    values,
    nextCursor: pageParam + 1 < MAX_PAGES ? pageParam + 1 : null,
  }
}

// ---- QueryClient ----
const queryClient = new QueryClient()

function App() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['dateColumns'],
    queryFn: fetchDatePage,
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })

  // 把所有分页数据展平为 columns + data
  const { columns, tableData } = React.useMemo(() => {
    if (!data) return { columns: [] as Column[], tableData: [] as Record<string, any>[] }

    // 所有日期（列）
    const allDates = data.pages.flatMap((p) => p.dates)

    // 第一列固定为字段名
    const cols: Column[] = [
      FIXED_FIRST_COLUMN,
      ...allDates.map((date) => ({
        dataKey: date,
        name: date,
        width: 110,
      })),
    ]

    // 每一行 = 一个字段
    const rows: Record<string, any>[] = FIELD_NAMES.map((fieldName) => {
      const row: Record<string, any> = { __field_name__: fieldName }
      let globalColIndex = 0
      data.pages.forEach((page) => {
        page.dates.forEach((date, dateIndex) => {
          row[date] = page.values[fieldName]?.[dateIndex]?.toLocaleString() ?? ''
          globalColIndex++
        })
      })
      return row
    })

    return { columns: cols, tableData: rows }
  }, [data])

  const fetchMoreColumns = React.useCallback(() => {
    if (isFetchingNextPage) return Promise.resolve()
    return fetchNextPage().then(() => {})
  }, [fetchNextPage, isFetchingNextPage])

  return (
    <div>
      <div style={{ padding: '8px 0', fontSize: 13, color: '#666' }}>
        行: {FIELD_NAMES.length} (固定字段) | 列: {columns.length} (日期)
        {isFetchingNextPage && ' | 加载中...'}
      </div>
      <VirtualStickyTable
        columns={columns}
        data={tableData}
        hasNextRowPage={false}
        fetchMoreRows={() => Promise.resolve()}
        hasNextColumnPage={!!hasNextPage}
        fetchMoreColumns={fetchMoreColumns}
      />
    </div>
  )
}

const container = document.getElementById('root')!
const root = createRoot(container)
const { StrictMode } = React

root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
