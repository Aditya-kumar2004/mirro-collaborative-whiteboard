import {
  Hand,
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  Undo2,
} from 'lucide-react'

function EditorBottomToolbar({
  zoomPercent,
  canUndo,
  canRedo,
  activeTool,
  readOnly,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onResetZoom,
  onSelectTool,
}) {
  return (
    <div
      data-tour="ed-bottom-tools"
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-2xl border border-[#E2DFD7] bg-white/95 px-2.5 py-1.5 shadow-[0_8px_24px_rgba(34,34,34,0.06)]"
    >
      {/* Undo / Redo */}
      <button
        type="button"
        disabled={readOnly || !canUndo}
        onClick={onUndo}
        title="Undo (Ctrl+Z)"
        className="p-2 rounded-lg text-[#333330] hover:bg-[#FAF8F4] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        disabled={readOnly || !canRedo}
        onClick={onRedo}
        title="Redo (Ctrl+Y)"
        className="p-2 rounded-lg text-[#333330] hover:bg-[#FAF8F4] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <span className="h-5 w-px bg-[#E8E6E0] mx-1" />

      {/* Zoom Controls */}
      <button
        type="button"
        onClick={onZoomOut}
        title="Zoom out"
        className="p-2 rounded-lg text-[#333330] hover:bg-[#FAF8F4] cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onResetZoom}
        title="Reset zoom to 100%"
        className="px-2 py-1 rounded-md text-xs font-bold text-[#222222] hover:bg-[#FAF8F4] min-w-[48px] text-center cursor-pointer"
      >
        {zoomPercent}%
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        title="Zoom in"
        className="p-2 rounded-lg text-[#333330] hover:bg-[#FAF8F4] cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onZoomFit}
        title="Fit to screen"
        className="p-2 rounded-lg text-[#333330] hover:bg-[#FAF8F4] cursor-pointer"
      >
        <Maximize2 className="w-4 h-4" />
      </button>

      <span className="h-5 w-px bg-[#E8E6E0] mx-1" />

      {/* Quick Select / Pan */}
      <button
        type="button"
        onClick={() => onSelectTool('pan')}
        title="Pan (H)"
        className={`p-2 rounded-lg cursor-pointer ${
          activeTool === 'pan'
            ? 'bg-[#DCE9D9] text-[#1F4D3A]'
            : 'text-[#333330] hover:bg-[#FAF8F4]'
        }`}
      >
        <Hand className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => onSelectTool('select')}
        title="Select (V)"
        className={`p-2 rounded-lg cursor-pointer ${
          activeTool === 'select'
            ? 'bg-[#DCE9D9] text-[#1F4D3A]'
            : 'text-[#333330] hover:bg-[#FAF8F4]'
        }`}
      >
        <MousePointer2 className="w-4 h-4" />
      </button>
    </div>
  )
}

export default EditorBottomToolbar
