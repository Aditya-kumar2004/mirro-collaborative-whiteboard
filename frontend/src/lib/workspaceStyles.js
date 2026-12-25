export const workspaceColorStyles = {
  sage: {
    label: 'Forest Sage',
    bg: 'bg-[#E5EFE2]',
    text: 'text-[#1F4D3A]',
    swatch: 'bg-[#1F4D3A]',
  },
  sand: {
    label: 'Warm Sand',
    bg: 'bg-[#F5ECD4]',
    text: 'text-[#8B6A21]',
    swatch: 'bg-[#B48A2C]',
  },
  terracotta: {
    label: 'Terracotta',
    bg: 'bg-[#F4DDD3]',
    text: 'text-[#B5563A]',
    swatch: 'bg-[#B5563A]',
  },
  sky: {
    label: 'Slate Blue',
    bg: 'bg-[#E3EEF7]',
    text: 'text-[#2D5D7B]',
    swatch: 'bg-[#2D5D7B]',
  },
}

export const roleBadgeStyles = {
  owner: 'bg-[#E5EFE2] text-[#1F4D3A]',
  editor: 'bg-[#E3EEF7] text-[#2D5D7B]',
  commenter: 'bg-[#F5ECD4] text-[#8B6A21]',
  viewer: 'bg-[#EFECE5] text-[#4F4F49]',
}

export function formatDate(dateString) {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatRelativeTime(dateString) {
  if (!dateString) return 'just now'
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(dateString).getTime()) / 1000)
  )
  if (diffSec < 60) return 'just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 30) return `${diffDay}d ago`
  return formatDate(dateString)
}
