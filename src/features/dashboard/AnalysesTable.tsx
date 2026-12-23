import { flexRender } from '@tanstack/react-table';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from '@tanstack/react-table/legacy';
import { ArrowUpDown, Bookmark, BookmarkCheck, ExternalLink, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { LANGUAGE_META } from '@/src/lib/constants';
import { formatShortDate } from '@/src/lib/utils';
import type { StoredAnalysis } from '@/src/types/dsa';

interface AnalysesTableProps {
  data: StoredAnalysis[];
  emptyMessage: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onOpen: (record: StoredAnalysis) => void;
  onToggleSaved?: (record: StoredAnalysis) => void;
  onDelete?: (record: StoredAnalysis) => void;
}

export function AnalysesTable({
  data,
  emptyMessage,
  emptyActionLabel,
  onEmptyAction,
  onOpen,
  onToggleSaved,
  onDelete,
}: AnalysesTableProps) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<Array<{ id: string; desc: boolean }>>([
    { id: 'updatedAt', desc: true },
  ]);

  const columns = useMemo<LegacyColumnDef<StoredAnalysis>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onOpen(row.original)}
            className="text-left font-medium text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline truncate max-w-[260px] cursor-pointer"
          >
            {row.original.title}
          </button>
        ),
      },
      {
        accessorKey: 'platform',
        header: 'Platform',
        cell: ({ row }) => (
          <span className="text-[12px] text-[var(--text-secondary)] whitespace-nowrap">
            {row.original.platform}
          </span>
        ),
      },
      {
        accessorKey: 'language',
        header: 'Language',
        cell: ({ row }) => (
          <span className="font-mono text-[12px] text-[var(--text-secondary)] whitespace-nowrap">
            {LANGUAGE_META[row.original.language]?.label || row.original.language}
          </span>
        ),
      },
      {
        id: 'topics',
        accessorFn: (row) => row.topics.join(', '),
        header: 'Topics',
        cell: ({ row }) => (
          <span className="text-[12px] text-[var(--text-secondary)] line-clamp-1 max-w-[240px]">
            {row.original.topics.length > 0 ? row.original.topics.slice(0, 3).join(' · ') : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'optimalTimeComplexity',
        header: 'Complexity',
        cell: ({ row }) => (
          <span className="font-mono text-[12px] tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
            {row.original.optimalTimeComplexity || '—'}
          </span>
        ),
      },
      {
        accessorKey: 'updatedAt',
        header: 'Date',
        cell: ({ row }) => (
          <span className="font-mono text-[12px] tabular-nums text-[var(--text-muted)] whitespace-nowrap">
            {formatShortDate(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        enableSorting: false,
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-0.5">
            {onToggleSaved && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                aria-label={row.original.saved ? 'Unsave problem' : 'Save problem'}
                onClick={() => onToggleSaved(row.original)}
              >
                {row.original.saved ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              aria-label={`Open ${row.original.title}`}
              onClick={() => onOpen(row.original)}
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </Button>
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                aria-label={`Delete ${row.original.title}`}
                onClick={() => onDelete(row.original)}
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [onDelete, onOpen, onToggleSaved]
  );

  const table = useLegacyTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  if (data.length === 0) {
    return (
      <div className="rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <EmptyState
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full max-w-[320px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <Input
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter by title, platform, language, or topic..."
            className="h-8 pl-8 text-[12px]"
          />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
          {table.getRowModel().rows.length} of {data.length} records
        </span>
      </div>

      <div className="rounded-[4px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 text-[var(--text-muted)]" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-8 text-center text-[12px] text-[var(--text-muted)]">
                  No records match "{globalFilter}".
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
