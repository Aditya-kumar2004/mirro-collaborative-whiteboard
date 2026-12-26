import { useState } from 'react'
import { Download, FileCode2, FileText, Image as ImageIcon, Loader2, X } from 'lucide-react'
import {
  buildExportFilename,
  exportBoardAsPdf,
  exportBoardAsPng,
  exportBoardAsSvg,
} from '../../lib/boardExport'

function ExportBoardModal({
  editor,
  boardTitle,
  selectedCount = 0,
  onClose,
  onNotice,
}) {
  const [scope, setScope] = useState(selectedCount > 0 ? 'selection' : 'all')
  const [background, setBackground] = useState(true)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [error, setError] = useState('')

  const isBusy = Boolean(exportingFormat)

  async function handleExport(format) {
    if (isBusy) return
    setError('')
    setExportingFormat(format)
    try {
      let info
      if (format === 'png') {
        info = await exportBoardAsPng(editor, boardTitle, { scope, background })
      } else if (format === 'svg') {
        info = await exportBoardAsSvg(editor, boardTitle, { scope, background })
      } else {
        info = await exportBoardAsPdf(editor, boardTitle, { scope, background })
      }
      onNotice?.(`Exported ${info.filename} (${info.count} object${info.count === 1 ? '' : 's'}).`)
      onClose()
    } catch (err) {
      const msg = err?.message || 'Unable to export board right now.'
      setError(msg)
      onNotice?.(msg)
    } finally {
      setExportingFormat(null)
    }
  }

  const formats = [
    {
      id: 'png',
      title: 'PNG Image',
      desc: 'High-resolution image for slides, docs & sharing.',
      icon: ImageIcon,
      box: 'bg-[#E5EFE2] text-[#1F4D3A]',
    },
    {
      id: 'svg',
      title: 'SVG Vector',
      desc: 'Crisp scalable vector for Figma, browsers & print.',
      icon: FileCode2,
      box: 'bg-[#E6F0F7] text-[#2E6F95]',
    },
    {
      id: 'pdf',
      title: 'PDF Document',
      desc: 'Auto-sized page preserving your full board layout.',
      icon: FileText,
      box: 'bg-[#FCF2EE] text-[#B5563A]',
    },
  ]

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mirro-export-title"
    >
      <div className="w-full max-w-[440px] rounded-2xl border border-[#E8E6E0] bg-[#FAF8F4] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#E8E6E0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#DCE9D9] text-[#1F4D3A] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="mirro-export-title"
                className="text-base font-bold text-[#222222]"
              >
                Export Board
              </h2>
              <p className="text-xs text-[#6B6B65] truncate max-w-[260px]">
                {boardTitle || 'Mirro Board'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-[#6B6B65] hover:bg-[#FAF8F4] cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <p className="rounded-xl border border-[#B5563A]/30 bg-[#FCF2EE] px-3 py-2 text-xs text-[#B5563A]">
              {error}
            </p>
          )}

          {/* Export Scope */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#222222]">What to export</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setScope('all')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  scope === 'all'
                    ? 'border-[#1F4D3A] bg-[#DCE9D9]/70 text-[#1F4D3A]'
                    : 'border-[#D8D5CE] bg-white text-[#4F4F49] hover:border-[#1F4D3A]/50'
                }`}
              >
                Entire Board
              </button>
              <button
                type="button"
                disabled={isBusy || selectedCount === 0}
                onClick={() => setScope('selection')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  scope === 'selection'
                    ? 'border-[#1F4D3A] bg-[#DCE9D9]/70 text-[#1F4D3A]'
                    : 'border-[#D8D5CE] bg-white text-[#4F4F49] hover:border-[#1F4D3A]/50'
                }`}
              >
                Selected ({selectedCount})
              </button>
            </div>
          </div>

          {/* Background option */}
          <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E8E6E0] bg-white px-3.5 py-2.5 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-[#222222]">
                Include background
              </p>
              <p className="text-[11px] text-[#6B6B65]">
                Turn off for transparent PNG / SVG
              </p>
            </div>
            <input
              type="checkbox"
              disabled={isBusy}
              checked={background}
              onChange={(e) => setBackground(e.target.checked)}
              className="w-4 h-4 accent-[#1F4D3A] cursor-pointer"
            />
          </label>

          {/* Format buttons */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#222222]">
              Choose format to download
            </p>
            {formats.map(({ id, title, desc, icon: Icon, box }) => {
              const active = exportingFormat === id
              return (
                <button
                  key={id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleExport(id)}
                  className="w-full rounded-xl border border-[#E2DFD7] bg-white p-3.5 flex items-center justify-between gap-3 text-left hover:border-[#1F4D3A] hover:bg-[#F6FAF4] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${box}`}
                    >
                      {active ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#222222]">
                        {title}
                      </p>
                      <p className="text-[11px] text-[#6B6B65] truncate">
                        {active
                          ? `Generating ${buildExportFilename(boardTitle, id)}…`
                          : desc}
                      </p>
                    </div>
                  </div>
                  <Download className="w-4 h-4 text-[#1F4D3A] shrink-0" />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExportBoardModal
