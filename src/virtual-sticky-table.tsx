import {
  useVirtualizer,
  defaultRangeExtractor,
  type Range,
} from '@tanstack/react-virtual'
import React, { useCallback, useEffect, useRef, useState } from 'react'

export interface Column {
  dataKey: string
  name: string
  width: number
  render?: (value: any, record: Record<string, any>, rowIndex: number) => React.ReactNode
}

export interface GridProps {
  columns: Array<Column>
  data: Array<Record<string, any>>
  hasNextRowPage: boolean
  fetchMoreRows: () => Promise<void>
  hasNextColumnPage: boolean
  fetchMoreColumns: () => Promise<void>
}

export function VirtualStickyTable({
  columns,
  data,
  hasNextRowPage,
  fetchMoreRows,
  hasNextColumnPage,
  fetchMoreColumns,
}: GridProps) {
  const [isFetchingRows, setIsFetchingRows] = useState(false)
  const [isFetchingColumns, setIsFetchingColumns] = useState(false)
  const parentRef = useRef<HTMLDivElement | null>(null)

  const getColumnWidth = (index: number) => columns[index]?.width ?? 150

  const rowVirtualizer = useVirtualizer({
    count: data.length + 1,
    estimateSize: () => 30,
    overscan: 5,
    getScrollElement: () => parentRef.current,
    rangeExtractor: useCallback((range: Range) => {
      const next = new Set([0, ...defaultRangeExtractor(range)])
      return [...next].sort((a, b) => a - b)
    }, []),
  })

  const columnVirtualizer = useVirtualizer({
    horizontal: true,
    count: columns.length,
    getScrollElement: () => parentRef.current,
    estimateSize: getColumnWidth,
    overscan: 5,
    rangeExtractor: useCallback((range: Range) => {
      const next = new Set([0, ...defaultRangeExtractor(range)])
      return [...next].sort((a, b) => a - b)
    }, []),
  })

  // 纵向：滚动到底部时加载更多行
  useEffect(() => {
    const lastItem = rowVirtualizer.getVirtualItems().at(-1)
    if (!lastItem) return

    if (
      lastItem.index >= data.length &&
      hasNextRowPage &&
      !isFetchingRows
    ) {
      setIsFetchingRows(true)
      fetchMoreRows().finally(() => setIsFetchingRows(false))
    }
  }, [
    hasNextRowPage,
    fetchMoreRows,
    data.length,
    isFetchingRows,
    rowVirtualizer.getVirtualItems(),
  ])

  // 横向：滚动到最右侧时加载更多列
  useEffect(() => {
    const lastItem = columnVirtualizer.getVirtualItems().at(-1)
    if (!lastItem) return

    if (
      lastItem.index >= columns.length - 1 &&
      hasNextColumnPage &&
      !isFetchingColumns
    ) {
      setIsFetchingColumns(true)
      fetchMoreColumns().finally(() => setIsFetchingColumns(false))
    }
  }, [
    hasNextColumnPage,
    fetchMoreColumns,
    columns.length,
    isFetchingColumns,
    columnVirtualizer.getVirtualItems(),
  ])

  return (
    <div
      ref={parentRef}
      style={{ overflow: 'auto', border: '1px solid #c8c8c8', height: 500 }}
    >
      <div
        style={{
          height: rowVirtualizer.getTotalSize(),
          width: columnVirtualizer.getTotalSize(),
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((row) => {
          const isHeaderRow = row.index === 0

          return (
            <div
              key={row.key}
              data-index={row.index}
              ref={rowVirtualizer.measureElement}
              style={{
                ...(isHeaderRow
                  ? {
                      position: 'sticky',
                      top: 0,
                      zIndex: 2,
                    }
                  : {
                      position: 'absolute',
                      top: 0,
                      transform: `translateY(${
                        row.start - rowVirtualizer.options.scrollMargin
                      }px)`,
                    }),
                left: 0,
                width: columnVirtualizer.getTotalSize(),
                willChange: 'transform',
                backgroundColor: 'white',
              }}
            >
              {columnVirtualizer.getVirtualItems().map((column) => {
                const isFirstColumn = column.index === 0
                const col = columns[column.index]
                const record = data[row.index - 1]
                const value = record?.[col?.dataKey] ?? ''

                if (!value && !isHeaderRow) {
                  debugger
                }

                return (
                  <div
                    key={column.key}
                    style={{
                      ...(isFirstColumn
                        ? {
                            position: 'sticky',
                            left: 0,
                            zIndex: isHeaderRow ? 3 : 1,
                          }
                        : {
                            position: 'absolute',
                            left: 0,
                            transform: `translateX(${column.start}px)`,
                          }),
                      top: 0,
                      width: column.size,
                      height: '100%',
                      padding: '7px 12px',
                      overflow: 'hidden',
                      background: 'white',
                    }}
                  >
                    {isHeaderRow ? (
                      <div>{col.name}</div>
                    ) : col?.render ? (
                      col.render(value, record, row.index - 1)
                    ) : (
                      <div>{value}</div>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
