function LiveCursors({ peers, editor }) {
  if (!editor || !peers || peers.length === 0) return null

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-[15]">
      {peers.map((peer) => {
        if (!peer.cursor) return null
        const screen = editor.pageToViewport(peer.cursor)
        if (
          screen.x < -60 ||
          screen.y < -60 ||
          screen.x > window.innerWidth + 60 ||
          screen.y > window.innerHeight + 60
        ) {
          return null
        }

        const color = peer.color || '#1F4D3A'
        return (
          <div
            key={peer.clientId}
            className="absolute top-0 left-0 will-change-transform transition-transform duration-75 ease-out"
            style={{
              transform: `translate3d(${screen.x}px, ${screen.y}px, 0)`,
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill={color}
              stroke="#FAF8F4"
              strokeWidth="1.8"
              strokeLinejoin="round"
              className="drop-shadow-sm"
            >
              <path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z" />
            </svg>
            <div
              className="mt-0.5 ml-3 inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white whitespace-nowrap shadow-sm"
              style={{ backgroundColor: color }}
            >
              {peer.name}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default LiveCursors
