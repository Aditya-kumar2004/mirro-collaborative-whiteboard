import { useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CheckSquare,
  Circle,
  Cloud,
  Diamond,
  Eraser,
  Frame,
  Hand,
  Heart,
  Hexagon,
  Highlighter,
  ImagePlus,
  LayoutPanelTop,
  MoreHorizontal,
  MousePointer2,
  PenTool,
  Square,
  Star,
  StickyNote,
  Triangle,
  Type,
  Wand2,
  XSquare,
} from 'lucide-react'

const mainTools = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'sticky', label: 'Sticky Note', shortcut: 'N', icon: StickyNote },
  { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: Square },
  { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
  { id: 'connector', label: 'Connector', shortcut: 'A', icon: ArrowUpRight },
  { id: 'draw', label: 'Draw', shortcut: 'D', icon: PenTool },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser },
  { id: 'frame', label: 'Frame', shortcut: 'F', icon: Frame },
  { id: 'pan', label: 'Pan', shortcut: 'H', icon: Hand },
]

const extraTools = [
  { id: 'highlight', label: 'Highlight', icon: Highlighter },
  { id: 'laser', label: 'Laser Pointer', icon: Wand2 },
]

const stickyPalette = [
  { id: 'yellow', label: 'Yellow', bg: '#FBE38E', fold: '#E0C35A' },
  { id: 'orange', label: 'Terracotta', bg: '#F2AE8B', fold: '#D17D55' },
  { id: 'light-green', label: 'Sage', bg: '#CBE8C1', fold: '#9BC98C' },
  { id: 'light-blue', label: 'Sky', bg: '#B7DCF8', fold: '#83B8E3' },
  { id: 'light-red', label: 'Coral', bg: '#F7C2BE', fold: '#DF918B' },
  { id: 'grey', label: 'Stone', bg: '#E4E2DC', fold: '#C6C3BB' },
  { id: 'white', label: 'Warm White', bg: '#FFFFFF', fold: '#DCD9D1' },
  { id: 'green', label: 'Forest', bg: '#D4E4DC', fold: '#96B8A7' },
]

const geoShapes = [
  { id: 'rectangle', label: 'Rectangle', icon: Square },
  { id: 'ellipse', label: 'Ellipse', icon: Circle },
  { id: 'triangle', label: 'Triangle', icon: Triangle },
  { id: 'diamond', label: 'Diamond', icon: Diamond },
  { id: 'hexagon', label: 'Hexagon', icon: Hexagon },
  { id: 'star', label: 'Star', icon: Star },
  { id: 'cloud', label: 'Cloud', icon: Cloud },
  { id: 'heart', label: 'Heart', icon: Heart },
  { id: 'check-box', label: 'Check Box', icon: CheckSquare },
  { id: 'x-box', label: 'X Box', icon: XSquare },
  { id: 'arrow-right', label: 'Arrow Shape', icon: ArrowRight },
]

function EditorLeftToolbar({
  activeTool,
  activeColor,
  readOnly,
  onSelectTool,
  onQuickAddSticky,
  onSelectGeoShape,
  onQuickAddCard,
  onUploadImage,
}) {
  const fileInputRef = useRef(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [stickyMenuOpen, setStickyMenuOpen] = useState(false)
  const [shapesMenuOpen, setShapesMenuOpen] = useState(false)

  return (
    <aside
      data-tour="ed-left-tools"
      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-0.5 rounded-2xl border border-[#E2DFD7] bg-white/95 p-1 shadow-[0_8px_24px_rgba(34,34,34,0.06)]"
    >
      {mainTools.map(({ id, label, shortcut, icon: Icon }) => {
        const isAllowed = !readOnly || id === 'select' || id === 'pan'
        const isActive =
          activeTool === id || (id === 'sticky' && stickyMenuOpen)

        return (
          <div key={id} className="relative">
            <button
              type="button"
              disabled={!isAllowed}
              onClick={() => {
                setMoreOpen(false)
                if (id === 'sticky') {
                  setShapesMenuOpen(false)
                  onSelectTool('sticky')
                  setStickyMenuOpen((o) => !o)
                  return
                }
                if (id === 'rect') {
                  setStickyMenuOpen(false)
                  onSelectTool('rect')
                  setShapesMenuOpen((o) => !o)
                  return
                }
                setStickyMenuOpen(false)
                setShapesMenuOpen(false)
                onSelectTool(id)
              }}
              title={
                isAllowed
                  ? `${label} (${shortcut})`
                  : `${label} (read-only mode)`
              }
              className={`group relative flex flex-col items-center justify-center w-12 h-11 rounded-xl text-[10px] font-semibold transition-colors ${
                isActive
                  ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                  : isAllowed
                    ? 'text-[#333330] hover:bg-[#FAF8F4] cursor-pointer'
                    : 'text-[#B5B2AA] cursor-not-allowed'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" strokeWidth={1.9} />
              <span className="leading-none truncate max-w-[46px]">
                {id === 'sticky'
                  ? 'Sticky'
                  : id === 'rect'
                    ? 'Rect'
                    : id === 'connector'
                      ? 'Arrow'
                      : label}
              </span>
            </button>

            {/* Visual Shapes Picker Popover */}
            {id === 'rect' && shapesMenuOpen && !readOnly && (
              <div className="absolute left-15 top-0 w-56 rounded-2xl border border-[#E2DFD7] bg-white p-3.5 shadow-[0_12px_32px_rgba(34,34,34,0.12)] z-30">
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-bold text-[#222222]">Shapes</p>
                  <button
                    type="button"
                    onClick={() => setShapesMenuOpen(false)}
                    className="text-[11px] font-medium text-[#6B6B65] hover:text-[#1F4D3A] cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {geoShapes.map(({ id: geoId, label: geoLabel, icon: GIcon }) => (
                    <button
                      key={geoId}
                      type="button"
                      title={geoLabel}
                      onClick={() => {
                        onSelectGeoShape(geoId)
                        setShapesMenuOpen(false)
                      }}
                      className="h-10 rounded-lg border border-[#ECEAE4] bg-[#FAF8F4] hover:border-[#1F4D3A] hover:bg-[#DCE9D9]/55 text-[#222222] hover:text-[#1F4D3A] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <GIcon className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  ))}
                  <button
                    type="button"
                    title="Titled Idea Card (Header Box)"
                    onClick={() => {
                      onQuickAddCard()
                      setShapesMenuOpen(false)
                    }}
                    className="h-10 rounded-lg border border-[#C9D8C5] bg-[#E5EFE2] hover:border-[#1F4D3A] text-[#1F4D3A] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <LayoutPanelTop className="w-4 h-4" strokeWidth={1.8} />
                  </button>
                </div>
                <p className="mt-2 text-[10.5px] text-[#6B6B65]">
                  Green icon drops a titled card box directly.
                </p>
              </div>
            )}

            {/* Visual Sticky Note Picker Popover */}
            {id === 'sticky' && stickyMenuOpen && !readOnly && (
              <div className="absolute left-15 top-0 w-56 rounded-2xl border border-[#E2DFD7] bg-white p-3.5 shadow-[0_12px_32px_rgba(34,34,34,0.12)] z-30">
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-bold text-[#222222]">
                    Sticky Notes
                  </p>
                  <button
                    type="button"
                    onClick={() => setStickyMenuOpen(false)}
                    className="text-[11px] font-medium text-[#6B6B65] hover:text-[#1F4D3A] cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {stickyPalette.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      title={`Add ${note.label} sticky note`}
                      onClick={() => {
                        onQuickAddSticky(note.id)
                        setStickyMenuOpen(false)
                      }}
                      className={`group/note relative h-10 w-full rounded-[3px] border transition-transform hover:scale-110 cursor-pointer overflow-hidden ${
                        activeColor === note.id
                          ? 'ring-2 ring-[#1F4D3A] ring-offset-1'
                          : ''
                      }`}
                      style={{
                        backgroundColor: note.bg,
                        borderColor: note.fold,
                      }}
                    >
                      {/* Folded bottom-right corner */}
                      <span
                        className="absolute bottom-0 right-0 w-2.5 h-2.5"
                        style={{
                          background: `linear-gradient(135deg, ${note.fold} 50%, #FFFFFF 50%)`,
                        }}
                      />
                    </button>
                  ))}
                </div>

                <p className="mt-2.5 text-[10.5px] text-[#6B6B65] leading-snug">
                  Click a sticky color to drop it right onto the canvas.
                </p>
              </div>
            )}
          </div>
        )
      })}

      {/* Hidden image uploader */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || [])
          if (files.length > 0 && onUploadImage) {
            onUploadImage(files)
          }
          e.target.value = ''
        }}
      />

      {/* Image Upload + More Tools */}
      <div className="relative pt-1 border-t border-[#E8E6E0] flex flex-col gap-1">
        <button
          type="button"
          disabled={readOnly}
          onClick={() => fileInputRef.current?.click()}
          title={readOnly ? 'Image (read-only mode)' : 'Upload Image'}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl text-[10px] font-semibold transition-colors ${
            !readOnly
              ? 'text-[#333330] hover:bg-[#FAF8F4] cursor-pointer'
              : 'text-[#B5B2AA] cursor-not-allowed'
          }`}
        >
          <ImagePlus className="w-4 h-4" strokeWidth={1.9} />
          <span className="leading-none mt-0.5">Image</span>
        </button>

        <button
          type="button"
          disabled={readOnly}
          onClick={() => setMoreOpen((o) => !o)}
          title={readOnly ? 'More tools (read-only mode)' : 'More tools'}
          className={`flex flex-col items-center justify-center w-12 h-10 rounded-xl text-[10px] font-semibold transition-colors ${
            moreOpen || extraTools.some((t) => t.id === activeTool)
              ? 'bg-[#DCE9D9] text-[#1F4D3A]'
              : !readOnly
                ? 'text-[#333330] hover:bg-[#FAF8F4] cursor-pointer'
                : 'text-[#B5B2AA] cursor-not-allowed'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
          <span className="leading-none mt-0.5">More</span>
        </button>

        {moreOpen && !readOnly && (
          <div className="absolute left-14 bottom-0 w-36 rounded-xl border border-[#E8E6E0] bg-white shadow-lg p-1.5 space-y-0.5">
            {extraTools.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTool(id)
                  setMoreOpen(false)
                }}
                className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer ${
                  activeTool === id
                    ? 'bg-[#DCE9D9] text-[#1F4D3A]'
                    : 'text-[#222222] hover:bg-[#FAF8F4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

export default EditorLeftToolbar
