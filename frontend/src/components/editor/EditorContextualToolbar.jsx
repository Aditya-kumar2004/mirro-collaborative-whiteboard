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
  Layers,
  Lock,
  Pencil,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react'

const swatchColors = [
  { id: 'yellow', label: 'Yellow', hex: '#FBE38E', border: '#DFC359' },
  { id: 'light-green', label: 'Sage', hex: '#BFE4B4', border: '#8DC27E' },
  { id: 'green', label: 'Forest', hex: '#1F4D3A', border: '#16382A' },
  { id: 'orange', label: 'Terracotta', hex: '#E58A65', border: '#B5563A' },
  { id: 'light-blue', label: 'Sky', hex: '#A9D3F5', border: '#75B1E0' },
  { id: 'light-red', label: 'Coral', hex: '#F5B5B0', border: '#DF8B84' },
  { id: 'black', label: 'Charcoal', hex: '#222222', border: '#111111' },
  { id: 'grey', label: 'Grey', hex: '#C7C5BE', border: '#9E9B92' },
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

function ColorSwatches({ activeColor, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {swatchColors.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          title={c.label}
          className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
            activeColor === c.id
              ? 'scale-110 ring-2 ring-offset-1 ring-[#1F4D3A]'
              : 'hover:scale-110'
          }`}
          style={{ backgroundColor: c.hex, borderColor: c.border }}
        />
      ))}
    </div>
  )
}

function Divider() {
  return <span className="h-5 w-px bg-[#E8E6E0] shrink-0" />
}

function EditorContextualToolbar({
  selectionType, // 'note' | 'geo' | 'text' | 'arrow' | 'frame' | 'group' | 'multi' | 'other' | null
  selectedCount,
  hasGroupSelected,
  isLockedSelected,
  hasUnlockedSelected,
  frameName,
  activeColor,
  activeFill,
  activeDash,
  activeSize,
  activeFont,
  activeAlign,
  activeArrowKind,
  activeArrowStart,
  activeArrowEnd,
  onChangeColor,
  onChangeFill,
  onChangeDash,
  onChangeSize,
  onChangeFont,
  onChangeAlign,
  onChangeArrowKind,
  onChangeArrowStart,
  onChangeArrowEnd,
  onRenameFrame,
  onArrange,
  onAlignShapes,
  onDistributeShapes,
  onToggleLock,
  onDuplicate,
  onDelete,
  onGroup,
  onUngroup,
}) {
  const [editingFrame, setEditingFrame] = useState(false)
  const [draftFrame, setDraftFrame] = useState('')
  const [openMenu, setOpenMenu] = useState(null) // 'arrange' | 'align' | null

  if (!selectionType || selectedCount === 0) return null

  function toggleMenu(name) {
    setOpenMenu((prev) => (prev === name ? null : name))
  }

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

  const label =
    selectionType === 'note'
      ? 'Sticky'
      : selectionType === 'geo'
        ? 'Shape'
        : selectionType === 'arrow'
          ? 'Connector'
          : selectionType === 'multi'
            ? `${selectedCount} Selected`
            : selectionType

  // When all selected objects are locked, show compact Locked bar with Unlock only
  if (isLockedSelected) {
    return (
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-2xl border border-[#E2DFD7] bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(34,34,34,0.08)]">
        <span className="inline-flex items-center gap-1 rounded-md bg-[#F4DDD3] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#B5563A]">
          <Lock className="w-3 h-3" />
          Locked • {label}
        </span>
        <Divider />
        <button
          type="button"
          onClick={onToggleLock}
          title="Unlock selected"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4D3A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#16382A] cursor-pointer"
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>Unlock</span>
        </button>
      </div>
    )
  }

  const showArrangeMenu =
    selectionType === 'geo' ||
    selectionType === 'frame' ||
    selectionType === 'group' ||
    selectionType === 'multi'

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#E2DFD7] bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(34,34,34,0.08)] max-w-[calc(100%-260px)]">
      {/* Type label badge */}
      <span className="rounded-md bg-[#EEF3EC] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#1F4D3A] shrink-0">
        {label}
      </span>

      {/* STICKY NOTE CONTROLS */}
      {selectionType === 'note' && (
        <>
          <Divider />
          <ColorSwatches activeColor={activeColor} onChange={onChangeColor} />
          <Divider />
          <div className="flex items-center gap-0.5">
            {alignButtons.map(({ id, label: btnLabel, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={btnLabel}
                onClick={() => onChangeAlign(id)}
                className={`p-1.5 rounded-md cursor-pointer ${
                  activeAlign === id
                    ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                    : 'text-[#4F4F49] hover:bg-[#FAF8F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
          <Divider />
          <select
            value={activeFont}
            onChange={(e) => onChangeFont(e.target.value)}
            aria-label="Sticky font"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            {fontOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <select
            value={activeSize}
            onChange={(e) => onChangeSize(e.target.value)}
            aria-label="Sticky font size"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            <option value="s">S</option>
            <option value="m">M</option>
            <option value="l">L</option>
            <option value="xl">XL</option>
          </select>
        </>
      )}

      {/* SHAPE (RECTANGLE / ELLIPSE / GEO) CONTROLS */}
      {selectionType === 'geo' && (
        <>
          <Divider />
          <ColorSwatches activeColor={activeColor} onChange={onChangeColor} />
          <Divider />
          <div className="flex items-center gap-0.5 rounded-lg bg-[#FAF8F4] p-0.5 border border-[#E8E6E0]">
            {[
              { id: 'none', label: 'Outline' },
              { id: 'semi', label: 'Soft' },
              { id: 'solid', label: 'Fill' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeFill(f.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  activeFill === f.id
                    ? 'bg-[#1F4D3A] text-white'
                    : 'text-[#4F4F49] hover:text-[#222222]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Divider />
          <div className="flex items-center gap-0.5 rounded-lg bg-[#FAF8F4] p-0.5 border border-[#E8E6E0]">
            {[
              { id: 'solid', label: 'Solid' },
              { id: 'dashed', label: 'Dash' },
              { id: 'dotted', label: 'Dot' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onChangeDash(d.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  activeDash === d.id
                    ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                    : 'text-[#4F4F49] hover:text-[#222222]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <select
            value={activeSize}
            onChange={(e) => onChangeSize(e.target.value)}
            aria-label="Border thickness"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            <option value="s">Thin</option>
            <option value="m">Med</option>
            <option value="l">Bold</option>
            <option value="xl">Heavy</option>
          </select>
        </>
      )}

      {/* TEXT CONTROLS */}
      {selectionType === 'text' && (
        <>
          <Divider />
          <ColorSwatches activeColor={activeColor} onChange={onChangeColor} />
          <Divider />
          <select
            value={activeFont}
            onChange={(e) => onChangeFont(e.target.value)}
            aria-label="Text font"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            {fontOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <select
            value={activeSize}
            onChange={(e) => onChangeSize(e.target.value)}
            aria-label="Text size"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            <option value="s">S</option>
            <option value="m">M</option>
            <option value="l">L</option>
            <option value="xl">XL</option>
          </select>
          <div className="flex items-center gap-0.5">
            {alignButtons.map(({ id, label: btnLabel, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={btnLabel}
                onClick={() => onChangeAlign(id)}
                className={`p-1.5 rounded-md cursor-pointer ${
                  activeAlign === id
                    ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                    : 'text-[#4F4F49] hover:bg-[#FAF8F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* CONNECTOR / ARROW CONTROLS */}
      {selectionType === 'arrow' && (
        <>
          <Divider />
          <div className="flex items-center gap-0.5 rounded-lg bg-[#FAF8F4] p-0.5 border border-[#E8E6E0]">
            {[
              { id: 'arc', label: 'Straight' },
              { id: 'elbow', label: 'Elbow' },
            ].map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => onChangeArrowKind(k.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  activeArrowKind === k.id
                    ? 'bg-[#1F4D3A] text-white'
                    : 'text-[#4F4F49] hover:text-[#222222]'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <Divider />
          <select
            value={activeArrowStart}
            onChange={(e) => onChangeArrowStart(e.target.value)}
            aria-label="Start arrowhead"
            title="Start arrowhead"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            {arrowheadOptions.map((o) => (
              <option key={o.id} value={o.id}>
                Start: {o.label}
              </option>
            ))}
          </select>
          <select
            value={activeArrowEnd}
            onChange={(e) => onChangeArrowEnd(e.target.value)}
            aria-label="End arrowhead"
            title="End arrowhead"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            {arrowheadOptions.map((o) => (
              <option key={o.id} value={o.id}>
                End: {o.label}
              </option>
            ))}
          </select>
          <Divider />
          <ColorSwatches activeColor={activeColor} onChange={onChangeColor} />
          <select
            value={activeDash}
            onChange={(e) => onChangeDash(e.target.value)}
            aria-label="Line style"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            <option value="solid">Solid</option>
            <option value="dashed">Dash</option>
            <option value="dotted">Dot</option>
          </select>
          <select
            value={activeSize}
            onChange={(e) => onChangeSize(e.target.value)}
            aria-label="Line thickness"
            className="rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2 py-1 text-[11px] font-semibold text-[#222222] outline-none"
          >
            <option value="s">S</option>
            <option value="m">M</option>
            <option value="l">L</option>
            <option value="xl">XL</option>
          </select>
        </>
      )}

      {/* FRAME CONTROLS */}
      {selectionType === 'frame' && (
        <>
          <Divider />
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
              className="rounded-md border border-[#1F4D3A] bg-[#FAF8F4] px-2 py-1 text-xs font-semibold text-[#222222] outline-none w-36"
            />
          ) : (
            <button
              type="button"
              onClick={startFrameRename}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2DFD7] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#222222] hover:border-[#1F4D3A] cursor-pointer"
            >
              <Pencil className="w-3 h-3 text-[#1F4D3A]" />
              <span>{frameName || 'Rename Frame'}</span>
            </button>
          )}
        </>
      )}

      {/* MULTI-SELECT GROUP / UNGROUP / ALIGN & DISTRIBUTE */}
      {(selectionType === 'multi' || hasGroupSelected) && (
        <>
          <Divider />
          {selectedCount > 1 && (
            <button
              type="button"
              onClick={onGroup}
              title="Group selected (Ctrl+G)"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DCE9D9] cursor-pointer"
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
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#1F4D3A] hover:bg-[#DCE9D9] cursor-pointer"
            >
              <Ungroup className="w-3.5 h-3.5" />
              <span>Ungroup</span>
            </button>
          )}
        </>
      )}

      {selectionType === 'multi' && (
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('align')}
            title="Align & Distribute"
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
              openMenu === 'align'
                ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
            }`}
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
            <span>Align</span>
          </button>
          {openMenu === 'align' && (
            <div className="absolute left-0 mt-2 w-52 rounded-xl border border-[#E2DFD7] bg-white p-2 shadow-[0_10px_28px_rgba(34,34,34,0.12)] z-40 space-y-2">
              <div>
                <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
                  Align Horizontal
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'left', label: 'Left', icon: AlignStartVertical },
                    {
                      id: 'center-horizontal',
                      label: 'Center',
                      icon: AlignCenterVertical,
                    },
                    { id: 'right', label: 'Right', icon: AlignEndVertical },
                  ].map(({ id, label: btnLabel, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      title={`Align ${btnLabel}`}
                      onClick={() => {
                        onAlignShapes(id)
                        setOpenMenu(null)
                      }}
                      className="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold text-[#3F3F3A] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{btnLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
                  Align Vertical
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'top', label: 'Top', icon: AlignStartHorizontal },
                    {
                      id: 'center-vertical',
                      label: 'Middle',
                      icon: AlignCenterHorizontal,
                    },
                    { id: 'bottom', label: 'Bottom', icon: AlignEndHorizontal },
                  ].map(({ id, label: btnLabel, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      title={`Align ${btnLabel}`}
                      onClick={() => {
                        onAlignShapes(id)
                        setOpenMenu(null)
                      }}
                      className="flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold text-[#3F3F3A] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{btnLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
              {selectedCount >= 3 && (
                <div className="border-t border-[#F0EEE9] pt-1.5">
                  <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-[#7A7A72]">
                    Distribute
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onDistributeShapes('horizontal')
                        setOpenMenu(null)
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold text-[#3F3F3A] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
                    >
                      <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
                      <span>Horiz</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDistributeShapes('vertical')
                        setOpenMenu(null)
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold text-[#3F3F3A] hover:bg-[#DCE9D9] hover:text-[#1F4D3A] cursor-pointer"
                    >
                      <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
                      <span>Vert</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ARRANGE (Z-ORDER) DROPDOWN */}
      {showArrangeMenu && (
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleMenu('arrange')}
            title="Arrange layer order"
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
              openMenu === 'arrange'
                ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                : 'text-[#3F3F3A] hover:bg-[#FAF8F4]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Arrange</span>
          </button>
          {openMenu === 'arrange' && (
            <div className="absolute right-0 mt-2 w-44 rounded-xl border border-[#E2DFD7] bg-white py-1 shadow-[0_10px_28px_rgba(34,34,34,0.12)] text-xs z-40">
              {[
                { id: 'front', label: 'Bring to front', icon: ArrowUpToLine },
                { id: 'forward', label: 'Bring forward', icon: ArrowUp },
                { id: 'backward', label: 'Send backward', icon: ArrowDown },
                { id: 'back', label: 'Send to back', icon: ArrowDownToLine },
              ].map(({ id, label: itemLabel, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onArrange(id)
                    setOpenMenu(null)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left font-medium text-[#222222] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-[#6B6B65]" />
                  <span>{itemLabel}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Common Duplicate, Lock & Delete Actions */}
      <Divider />
      <button
        type="button"
        onClick={onDuplicate}
        title="Duplicate (Ctrl+D)"
        className="p-1.5 rounded-md text-[#3F3F3A] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onToggleLock}
        title={isLockedSelected ? 'Unlock selected' : 'Lock selected'}
        className="p-1.5 rounded-md text-[#3F3F3A] hover:bg-[#FAF8F4] hover:text-[#1F4D3A] cursor-pointer"
      >
        <Lock className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={!hasUnlockedSelected}
        title={
          hasUnlockedSelected
            ? 'Delete (Del)'
            : 'Unlock objects before deleting'
        }
        className={`p-1.5 rounded-md cursor-pointer ${
          hasUnlockedSelected
            ? 'text-[#B5563A] hover:bg-[#FCF2EE]'
            : 'text-[#C7C5BE] cursor-not-allowed'
        }`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export default EditorContextualToolbar
