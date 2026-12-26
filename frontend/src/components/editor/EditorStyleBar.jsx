import { useState } from 'react'
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Group,
  Lock,
  Pencil,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react'

const colorOptions = [
  { id: 'black', label: 'Charcoal', hex: '#222222', border: '#111111' },
  { id: 'grey', label: 'Grey', hex: '#B4B2AA', border: '#8F8C83' },
  { id: 'yellow', label: 'Yellow', hex: '#FBE38E', border: '#E0C35A' },
  { id: 'orange', label: 'Terracotta', hex: '#E58A65', border: '#B5563A' },
  { id: 'light-green', label: 'Sage', hex: '#A9DA9B', border: '#7BB86B' },
  { id: 'green', label: 'Forest Green', hex: '#1F4D3A', border: '#16382A' },
  { id: 'light-blue', label: 'Sky', hex: '#88C4F2', border: '#5A9FD4' },
  { id: 'blue', label: 'Blue', hex: '#3E72A8', border: '#2D5580' },
  { id: 'light-red', label: 'Coral', hex: '#F09B95', border: '#D4736C' },
]

const fillOptions = [
  { id: 'none', label: 'None' },
  { id: 'semi', label: 'Soft' },
  { id: 'solid', label: 'Fill' },
  { id: 'pattern', label: 'Hatch' },
]

const dashOptions = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dash' },
  { id: 'dotted', label: 'Dot' },
]

const sizeOptions = [
  { id: 's', label: 'S' },
  { id: 'm', label: 'M' },
  { id: 'l', label: 'L' },
  { id: 'xl', label: 'XL' },
]

const alignButtons = [
  { id: 'start', label: 'Align left', icon: AlignLeft },
  { id: 'middle', label: 'Align center', icon: AlignCenter },
  { id: 'end', label: 'Align right', icon: AlignRight },
]

const fontOptions = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' },
  { id: 'draw', label: 'Hand' },
]

const arrowheadOptions = [
  { id: 'none', label: 'None' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'dot', label: 'Dot' },
  { id: 'diamond', label: 'Diamond' },
]

function EditorStyleBar({
  selectionType,
  selectedCount,
  hasGroupSelected,
  isLockedSelected,
  hasUnlockedSelected,
  frameName,
  activeTool,
  activeColor,
  activeFill,
  activeDash,
  activeSize,
  activeFont,
  activeAlign,
  activeArrowKind,
  activeArrowStart,
  activeArrowEnd,
  activeOpacity,
  showFill,
  onChangeColor,
  onChangeFill,
  onChangeDash,
  onChangeSize,
  onChangeFont,
  onChangeAlign,
  onChangeArrowKind,
  onChangeArrowStart,
  onChangeArrowEnd,
  onChangeOpacity,
  onRenameFrame,
  onArrange,
  onAlignShapes,
  onDistributeShapes,
  onToggleLock,
  onDuplicate,
  onGroup,
  onUngroup,
  onDeleteSelected,
}) {
  const [editingFrame, setEditingFrame] = useState(false)
  const [draftFrame, setDraftFrame] = useState('')

  const effectiveType =
    selectedCount > 0
      ? selectionType
      : activeTool === 'sticky'
        ? 'note'
        : activeTool === 'rect' || activeTool === 'ellipse'
          ? 'geo'
          : activeTool === 'connector'
            ? 'arrow'
            : activeTool === 'text'
              ? 'text'
              : activeTool

  const typeLabel =
    selectedCount > 0
      ? selectionType === 'note'
        ? 'Sticky'
        : selectionType === 'geo'
          ? 'Shape'
          : selectionType === 'arrow'
            ? 'Connector'
            : selectionType === 'multi'
              ? `${selectedCount} Selected`
              : selectionType
      : activeTool === 'sticky'
        ? 'Sticky'
        : activeTool === 'connector'
          ? 'Connector'
          : activeTool

  function startFrameRename() {
    setDraftFrame(frameName || 'Frame')
    setEditingFrame(true)
  }

  function commitFrameRename() {
    setEditingFrame(false)
    const clean = draftFrame.trim()
    if (clean && clean !== frameName) {
      onRenameFrame(clean)
    }
  }

  // Locked state: show compact Lock card with Unlock button only
  if (selectedCount > 0 && isLockedSelected) {
    return (
      <div className="absolute top-16 right-3 z-20 w-[212px] rounded-2xl border border-[#E2DFD7] bg-white/95 p-3 shadow-[0_8px_24px_rgba(34,34,34,0.08)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-[#F4DDD3] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#B5563A]">
            <Lock className="w-3 h-3" />
            Locked
          </span>
          <span className="text-[11px] font-semibold text-[#6B6B65] capitalize">
            {typeLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleLock}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F4D3A] py-2 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>Unlock</span>
        </button>
      </div>
    )
  }

  const showColorAndOpacity = effectiveType !== 'frame'
  const showFillRow = showFill && (effectiveType === 'geo' || selectedCount > 0 && selectionType === 'multi')
  const showDashRow =
    effectiveType === 'geo' ||
    effectiveType === 'arrow' ||
    effectiveType === 'draw' ||
    effectiveType === 'highlight' ||
    (selectedCount > 0 && selectionType === 'multi')
  const showTypography = effectiveType === 'note' || effectiveType === 'text'
  const showArrowControls = effectiveType === 'arrow'
  const showArrange =
    selectedCount > 0 &&
    (selectionType === 'geo' ||
      selectionType === 'frame' ||
      selectionType === 'group' ||
      selectionType === 'multi')

  return (
    <div className="absolute top-16 right-3 z-20 w-[212px] max-h-[calc(100vh-88px)] overflow-y-auto rounded-2xl border border-[#E2DFD7] bg-white/95 p-3 shadow-[0_8px_24px_rgba(34,34,34,0.08)] space-y-3">
      {/* Header Badge */}
      <div className="flex items-center justify-between">
        <span className="rounded-md bg-[#EEF3EC] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#1F4D3A]">
          {typeLabel}
        </span>
        {selectedCount > 0 && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onDuplicate}
              title="Duplicate (Ctrl+D)"
              className="p-1.5 rounded-md text-[#4F4F49] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleLock}
              title="Lock selected"
              className="p-1.5 rounded-md text-[#4F4F49] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* FRAME RENAME */}
      {selectedCount > 0 && selectionType === 'frame' && (
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
            Frame Title
          </p>
          {editingFrame ? (
            <input
              type="text"
              autoFocus
              value={draftFrame}
              onChange={(e) => setDraftFrame(e.target.value)}
              onBlur={commitFrameRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitFrameRename()
                if (e.key === 'Escape') setEditingFrame(false)
              }}
              className="w-full rounded-lg border border-[#1F4D3A] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#222222] outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={startFrameRename}
              className="w-full inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-semibold text-[#222222] hover:border-[#1F4D3A] cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-[#1F4D3A] shrink-0" />
              <span className="truncate">{frameName || 'Rename Frame'}</span>
            </button>
          )}
        </div>
      )}

      {/* 3x3 Color Swatch Grid */}
      {showColorAndOpacity && (
        <div className="grid grid-cols-3 gap-2">
          {colorOptions.map((c) => {
            const isActive = activeColor === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeColor(c.id)}
                title={c.label}
                aria-label={`Color ${c.label}`}
                className={`h-7 w-7 mx-auto rounded-full border transition-transform cursor-pointer ${
                  isActive
                    ? 'scale-110 ring-2 ring-offset-2 ring-[#1F4D3A]'
                    : 'hover:scale-110'
                }`}
                style={{
                  backgroundColor: c.hex,
                  borderColor: c.border,
                }}
              />
            )
          })}
        </div>
      )}

      {/* Opacity Slider */}
      {showColorAndOpacity && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10.5px] font-semibold text-[#555550]">
            <span>Opacity</span>
            <span>{Math.round(activeOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={activeOpacity}
            onChange={(e) => onChangeOpacity(Number(e.target.value))}
            className="w-full accent-[#1F4D3A] cursor-pointer"
          />
        </div>
      )}

      {/* CONNECTOR CONTROLS */}
      {showArrowControls && (
        <>
          <div className="border-t border-[#E8E6E0]" />
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1">
              {[
                { id: 'arc', label: 'Straight' },
                { id: 'elbow', label: 'Elbow' },
              ].map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => onChangeArrowKind(k.id)}
                  className={`py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                    activeArrowKind === k.id
                      ? 'bg-[#1F4D3A] text-white border-[#1F4D3A]'
                      : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={activeArrowStart}
                onChange={(e) => onChangeArrowStart(e.target.value)}
                aria-label="Start arrowhead"
                title="Start arrowhead"
                className="rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-1 text-[10.5px] font-semibold text-[#222222] outline-none"
              >
                {arrowheadOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    L: {o.label}
                  </option>
                ))}
              </select>
              <select
                value={activeArrowEnd}
                onChange={(e) => onChangeArrowEnd(e.target.value)}
                aria-label="End arrowhead"
                title="End arrowhead"
                className="rounded-lg border border-[#E2DFD7] bg-[#FAF8F4] px-1.5 py-1 text-[10.5px] font-semibold text-[#222222] outline-none"
              >
                {arrowheadOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    R: {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </>
      )}

      {/* TYPOGRAPHY (Sticky / Text) */}
      {showTypography && (
        <>
          <div className="border-t border-[#E8E6E0]" />
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1">
              {fontOptions.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeFont(f.id)}
                  className={`py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                    activeFont === f.id
                      ? 'bg-[#DCE9D9] text-[#1F4D3A] border-[#B6CCB2]'
                      : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {alignButtons.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => onChangeAlign(id)}
                  className={`py-1.5 rounded-lg flex items-center justify-center border cursor-pointer ${
                    activeAlign === id
                      ? 'bg-[#DCE9D9] text-[#1F4D3A] border-[#B6CCB2]'
                      : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Fill / Dash / Size */}
      {(showFillRow || showDashRow || showColorAndOpacity) && (
        <div className="border-t border-[#E8E6E0]" />
      )}

      {showFillRow && (
        <div className="grid grid-cols-4 gap-1">
          {fillOptions.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onChangeFill(f.id)}
              title={f.label}
              className={`py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer ${
                activeFill === f.id
                  ? 'bg-[#DCE9D9] text-[#1F4D3A] border-[#B6CCB2]'
                  : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {showDashRow && (
        <div className="grid grid-cols-3 gap-1">
          {dashOptions.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onChangeDash(d.id)}
              title={`${d.label} stroke`}
              className={`py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                activeDash === d.id
                  ? 'bg-[#DCE9D9] text-[#1F4D3A] border-[#B6CCB2]'
                  : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}

      {showColorAndOpacity && (
        <div className="grid grid-cols-4 gap-1">
          {sizeOptions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChangeSize(s.id)}
              title={`Size ${s.label}`}
              className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                activeSize === s.id
                  ? 'bg-[#1F4D3A] text-white border-[#1F4D3A]'
                  : 'bg-[#FAF8F4] text-[#4F4F49] border-transparent hover:border-[#D8D5CE]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* GROUP / UNGROUP */}
      {selectedCount > 0 && (selectionType === 'multi' || hasGroupSelected) && (
        <>
          <div className="border-t border-[#E8E6E0]" />
          <div className="flex gap-1.5">
            {selectedCount > 1 && (
              <button
                type="button"
                onClick={onGroup}
                title="Group selected (Ctrl+G)"
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#FAF8F4] border border-[#E2DFD7] py-1.5 text-[11px] font-semibold text-[#1F4D3A] hover:bg-[#DCE9D9] cursor-pointer"
              >
                <Group className="w-3.5 h-3.5" />
                <span>Group</span>
              </button>
            )}
            {hasGroupSelected && (
              <button
                type="button"
                onClick={onUngroup}
                title="Ungroup (Ctrl+Shift+G)"
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#FAF8F4] border border-[#E2DFD7] py-1.5 text-[11px] font-semibold text-[#1F4D3A] hover:bg-[#DCE9D9] cursor-pointer"
              >
                <Ungroup className="w-3.5 h-3.5" />
                <span>Ungroup</span>
              </button>
            )}
          </div>
        </>
      )}

      {/* ALIGN & DISTRIBUTE (Multi-select) */}
      {selectedCount > 1 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
            Align
          </p>
          <div className="grid grid-cols-6 gap-1">
            {[
              { id: 'left', label: 'Align left', icon: AlignStartVertical },
              {
                id: 'center-horizontal',
                label: 'Align center',
                icon: AlignCenterVertical,
              },
              { id: 'right', label: 'Align right', icon: AlignEndVertical },
              { id: 'top', label: 'Align top', icon: AlignStartHorizontal },
              {
                id: 'center-vertical',
                label: 'Align middle',
                icon: AlignCenterHorizontal,
              },
              {
                id: 'bottom',
                label: 'Align bottom',
                icon: AlignEndHorizontal,
              },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => onAlignShapes(id)}
                className="p-1.5 rounded-lg bg-[#FAF8F4] text-[#4F4F49] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] flex items-center justify-center cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
          {selectedCount >= 3 && (
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <button
                type="button"
                title="Distribute horizontally"
                onClick={() => onDistributeShapes('horizontal')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#FAF8F4] py-1 text-[10.5px] font-semibold text-[#4F4F49] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
              >
                <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
                <span>Horiz</span>
              </button>
              <button
                type="button"
                title="Distribute vertically"
                onClick={() => onDistributeShapes('vertical')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#FAF8F4] py-1 text-[10.5px] font-semibold text-[#4F4F49] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
              >
                <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
                <span>Vert</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ARRANGE (Z-ORDER) */}
      {showArrange && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
            Layer Order
          </p>
          <div className="grid grid-cols-4 gap-1">
            {[
              { id: 'front', label: 'Bring to front', icon: ArrowUpToLine },
              { id: 'forward', label: 'Bring forward', icon: ArrowUp },
              { id: 'backward', label: 'Send backward', icon: ArrowDown },
              { id: 'back', label: 'Send to back', icon: ArrowDownToLine },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => onArrange(id)}
                className="p-1.5 rounded-lg bg-[#FAF8F4] text-[#4F4F49] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] flex items-center justify-center cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Delete Selected */}
      {selectedCount > 0 && (
        <button
          type="button"
          onClick={onDeleteSelected}
          disabled={!hasUnlockedSelected}
          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold ${
            hasUnlockedSelected
              ? 'border-[#B5563A]/35 bg-[#FCF2EE] text-[#B5563A] hover:bg-[#F4DDD3] cursor-pointer'
              : 'border-[#E8E6E0] bg-[#FAF8F4] text-[#B0AEA6] cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete ({selectedCount})</span>
        </button>
      )}
    </div>
  )
}

export default EditorStyleBar
