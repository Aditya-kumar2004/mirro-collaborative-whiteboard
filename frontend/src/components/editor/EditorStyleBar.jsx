import { Trash2 } from 'lucide-react'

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

function EditorStyleBar({
  activeColor,
  activeFill,
  activeDash,
  activeSize,
  activeOpacity,
  showFill,
  selectedCount,
  onChangeColor,
  onChangeFill,
  onChangeDash,
  onChangeSize,
  onChangeOpacity,
  onDeleteSelected,
}) {
  return (
    <div className="absolute top-3 right-3 z-20 w-[184px] rounded-2xl border border-[#E2DFD7] bg-white/95 p-3 shadow-[0_8px_24px_rgba(34,34,34,0.08)] space-y-3">
      {/* 3x3 Color Swatch Grid */}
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

      {/* Opacity Slider */}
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

      <div className="border-t border-[#E8E6E0]" />

      {/* Fill Style */}
      {showFill && (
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

      {/* Dash / Stroke Style */}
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

      {/* Size Row */}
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

      {/* Delete Selected */}
      {selectedCount > 0 && (
        <button
          type="button"
          onClick={onDeleteSelected}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#B5563A]/35 bg-[#FCF2EE] py-1.5 text-xs font-semibold text-[#B5563A] hover:bg-[#F4DDD3] cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete ({selectedCount})</span>
        </button>
      )}
    </div>
  )
}

export default EditorStyleBar
