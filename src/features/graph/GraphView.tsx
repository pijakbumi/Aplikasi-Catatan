import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  GitBranch,
  Maximize2,
  Minus,
  Plus,
  Search,
} from 'lucide-react';
import { useWorkspace } from '../../app/providers/WorkspaceContext';
import { getNoteSnippet } from '../../utils/hybridCodec';
import { buildKnowledgeGraph, getOrphanNotes } from '../../utils/knowledgeGraph';

export function GraphView() {
  const {
    notes,
    notebooks,
    tags,
    noteLinks,
    activeNoteId,
    setActiveNoteId,
    setActiveSection,
  } = useWorkspace();

  const [graphMode, setGraphMode] = useState<'global' | 'local'>('global');
  const [maxDepth, setMaxDepth] = useState<number>(2);
  const [notebookFilter, setNotebookFilter] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [includeOrphans, setIncludeOrphans] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    activeNoteId || notes.find((n) => !n.isDeleted)?.id || ''
  );

  const graph = useMemo(
    () =>
      buildKnowledgeGraph({
        allNotes: notes,
        links: noteLinks,
        mode: graphMode,
        centerNoteId: selectedNodeId || activeNoteId,
        maxDepth,
        notebookFilter,
        tagFilter,
        searchQuery,
        includeOrphans,
      }),
    [
      activeNoteId,
      graphMode,
      includeOrphans,
      maxDepth,
      notebookFilter,
      noteLinks,
      notes,
      searchQuery,
      selectedNodeId,
      tagFilter,
    ]
  );

  const orphanNotes = useMemo(() => getOrphanNotes(notes, noteLinks), [notes, noteLinks]);
  const selectedNode = useMemo(
    () => notes.find((n) => n.id === selectedNodeId) || null,
    [notes, selectedNodeId]
  );

  const nodeMap = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);

  // Compute optimal label vertical offset per node so labels avoid connected edges
  const labelPlacementMap = useMemo(() => {
    const map = new Map<string, 'above' | 'below'>();
    for (const node of graph.nodes) {
      let sumDy = 0;
      let count = 0;
      for (const edge of graph.edges) {
        if (edge.source === node.id) {
          const other = nodeMap.get(edge.target);
          if (other) {
            sumDy += other.y - node.y;
            count++;
          }
        } else if (edge.target === node.id) {
          const other = nodeMap.get(edge.source);
          if (other) {
            sumDy += other.y - node.y;
            count++;
          }
        }
      }
      // If connected edges predominantly go downwards (sumDy > 10), place label ABOVE node
      map.set(node.id, count > 0 && sumDy / count > 10 ? 'above' : 'below');
    }
    return map;
  }, [graph.edges, graph.nodes, nodeMap]);

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-[var(--color-bg)]">
      {/* Main Interactive Graph Canvas Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Graph Toolbar */}
        <div className="px-5 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold font-editorial text-[var(--color-fg)] flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Peta Pengetahuan (Graph View)</span>
            </h2>

            {/* Mode Toggle: Global vs Local Graph */}
            <div className="flex items-center gap-1 p-0.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setGraphMode('global')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  graphMode === 'global'
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                }`}
              >
                Global Graph
              </button>
              <button
                type="button"
                onClick={() => setGraphMode('local')}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                  graphMode === 'local'
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                }`}
              >
                Local Graph
              </button>
            </div>

            {/* Depth Control (1-3 Levels) for Local Graph */}
            <div
              className="flex items-center gap-1.5 text-xs"
              aria-label="Kontrol Kedalaman Relasi Local Graph"
            >
              <span className="text-[var(--color-muted-fg)]">Kedalaman:</span>
              <div className="flex items-center gap-0.5 p-0.5 rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setMaxDepth(lvl);
                      if (graphMode !== 'local') setGraphMode('local');
                    }}
                    className={`px-2 py-0.5 text-xs font-mono rounded cursor-pointer ${
                      graphMode === 'local' && maxDepth === lvl
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] font-semibold'
                        : 'text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]'
                    }`}
                  >
                    {lvl} Level
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Graph Filters & Zoom Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-muted-fg)]"
                aria-hidden="true"
              />
              <label htmlFor="graph-node-search" className="sr-only">
                Cari Node Catatan
              </label>
              <input
                id="graph-node-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari node..."
                className="pl-8 pr-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
              />
            </div>

            <label htmlFor="graph-notebook-filter" className="sr-only">
              Filter Notebook
            </label>
            <select
              id="graph-notebook-filter"
              value={notebookFilter}
              onChange={(e) => setNotebookFilter(e.target.value)}
              className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            >
              <option value="">Semua Notebook</option>
              {notebooks.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.name}
                </option>
              ))}
            </select>

            <label htmlFor="graph-tag-filter" className="sr-only">
              Filter Tag
            </label>
            <select
              id="graph-tag-filter"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="px-2.5 py-1 text-xs rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)]"
            >
              <option value="">Semua Tag</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  #{t.name}
                </option>
              ))}
            </select>

            {graphMode === 'global' && (
              <label className="flex items-center gap-1.5 text-xs text-[var(--color-muted-fg)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeOrphans}
                  onChange={(e) => setIncludeOrphans(e.target.checked)}
                  className="accent-[var(--color-primary)]"
                />
                <span>Orphan Notes</span>
              </label>
            )}

            {/* Clear Zoom Controls: Zoom Out (-), Percentage, Zoom In (+), Reset */}
            <div className="flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                title="Perkecil Graph (Zoom Out -)"
                aria-label="Perkecil Graph (-)"
                className="px-2 py-1 text-xs font-mono font-bold text-[var(--color-fg)] hover:bg-[var(--color-surface)] flex items-center gap-0.5 cursor-pointer border-r border-[var(--color-border)]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset Zoom ke 100%"
                aria-label="Reset Zoom Graph"
                className="px-2 py-1 text-[11px] font-mono tabular-nums text-[var(--color-muted-fg)] hover:text-[var(--color-fg)] hover:bg-[var(--color-surface)] flex items-center gap-1 cursor-pointer border-r border-[var(--color-border)]"
              >
                <span>{Math.round(zoom * 100)}%</span>
                <Maximize2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
                title="Perbesar Graph (Zoom In +)"
                aria-label="Perbesar Graph (+)"
                className="px-2 py-1 text-xs font-mono font-bold text-[var(--color-fg)] hover:bg-[var(--color-surface)] flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive SVG Graph Viewport */}
        <div
          data-testid="knowledge-graph-canvas"
          className="flex-1 relative overflow-hidden bg-[var(--color-bg)] flex items-center justify-center"
        >
          <svg
            viewBox="0 0 900 560"
            className="w-full h-full max-h-[760px]"
            aria-label="Visualisasi Graf Relasi Catatan"
          >
            <g
              transform={`translate(${450 * (1 - zoom)}, ${280 * (1 - zoom)}) scale(${zoom})`}
            >
              {/* Edges */}
              {graph.edges.map((edge) => {
                const source = nodeMap.get(edge.source);
                const target = nodeMap.get(edge.target);
                if (!source || !target) return null;
                const isHighlighted =
                  source.id === selectedNodeId || target.id === selectedNodeId;
                return (
                  <line
                    key={edge.id}
                    x1={source.x}
                    y1={source.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={
                      isHighlighted ? 'var(--color-primary)' : 'var(--color-border)'
                    }
                    strokeWidth={isHighlighted ? 2.2 : 1.3}
                    strokeOpacity={isHighlighted ? 0.95 : 0.75}
                  />
                );
              })}

              {/* Nodes & Offset Labels with Surface Halo so Labels Never Overlap Lines */}
              {graph.nodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const radius = isSelected ? 13 : node.degree > 2 ? 10 : 8;
                const fill = isSelected
                  ? 'var(--color-primary)'
                  : node.isOrphan
                  ? 'var(--color-accent)'
                  : 'var(--color-fg)';
                const placement = labelPlacementMap.get(node.id) || 'below';
                const labelY = placement === 'above' ? -(radius + 11) : radius + 19;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    onDoubleClick={() => {
                      setActiveNoteId(node.id);
                      setActiveSection('all-notes');
                    }}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Node Catatan: ${node.title}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setSelectedNodeId(node.id);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle
                        r={radius + 5}
                        fill="none"
                        stroke="var(--color-primary)"
                        strokeWidth={1.5}
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle
                      r={radius}
                      fill={fill}
                      stroke="var(--color-bg)"
                      strokeWidth={2.5}
                    />
                    <text
                      y={labelY}
                      textAnchor="middle"
                      fill="var(--color-fg)"
                      stroke="var(--color-bg)"
                      strokeWidth="5"
                      strokeLinejoin="round"
                      style={{ paintOrder: 'stroke' }}
                      fontSize="11.5"
                      fontWeight={isSelected ? '600' : '500'}
                      className="select-none font-sans"
                    >
                      {node.title.length > 28
                        ? `${node.title.slice(0, 26)}…`
                        : node.title}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Subtle Graph Legend */}
          <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-muted-fg)] font-mono tabular-nums">
            <span>{graph.nodes.length} Node</span>
            <span className="mx-2">·</span>
            <span>{graph.edges.length} Relasi ID Permanen</span>
            {graphMode === 'local' && (
              <>
                <span className="mx-2">·</span>
                <span>Kedalaman {maxDepth} Level</span>
              </>
            )}
            <span className="mx-2">·</span>
            <span>{orphanNotes.length} Orphan Notes</span>
          </div>
        </div>
      </div>

      {/* Right Graph Inspector & Orphan Notes Sidebar */}
      <aside
        aria-label="Detail Node & Catatan Yatim"
        className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[var(--color-border)] bg-[var(--color-surface)] p-4 overflow-y-auto space-y-5 shrink-0"
      >
        {selectedNode ? (
          <div className="pb-4 border-b border-[var(--color-border)] space-y-2.5">
            <div className="text-xs font-mono text-[var(--color-muted-fg)]">
              Node Terpilih · {selectedNode.wordCount} kata
            </div>
            <h3 className="text-base font-bold font-editorial text-[var(--color-fg)]">
              {selectedNode.title}
            </h3>
            <p className="text-xs text-[var(--color-muted-fg)] line-clamp-3 leading-relaxed">
              {getNoteSnippet(selectedNode, 130)}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveNoteId(selectedNode.id);
                  setActiveSection('all-notes');
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[var(--color-primary)] text-[var(--color-on-primary)] whitespace-nowrap cursor-pointer"
              >
                <span>Buka Catatan</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setGraphMode(graphMode === 'local' ? 'global' : 'local')
                }
                className="px-2.5 py-1.5 text-xs font-medium rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-fg)] whitespace-nowrap cursor-pointer"
              >
                {graphMode === 'local' ? 'Lihat Global' : 'Fokus Lokal'}
              </button>
            </div>
          </div>
        ) : (
          <div className="pb-4 border-b border-[var(--color-border)] text-xs text-[var(--color-muted-fg)]">
            Klik salah satu node pada graf untuk melihat detail dan relasinya.
          </div>
        )}

        {/* Orphan Notes List (PRD §4.4) */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-muted-fg)]">
            Orphan Notes — Tanpa Relasi ({orphanNotes.length})
          </div>
          {orphanNotes.length === 0 ? (
            <p className="text-xs text-[var(--color-muted-fg)]">
              Seluruh catatan aktif telah terhubung dalam jaringan pengetahuan.
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
              {orphanNotes.map((orph) => (
                <button
                  key={orph.id}
                  type="button"
                  onClick={() => {
                    setActiveNoteId(orph.id);
                    setActiveSection('all-notes');
                  }}
                  className="w-full text-left py-2.5 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-medium text-[var(--color-fg)] flex items-center justify-between">
                    <span className="truncate">{orph.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--color-accent)]" />
                  </div>
                  <div className="text-[11px] text-[var(--color-muted-fg)] truncate mt-0.5">
                    Klik untuk membuka & menambahkan [[Wikilink]]
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
