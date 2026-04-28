import { Memo, MemoFormData } from '@/types/memo'

export interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  image_url?: string | null
  created_at: string
  updated_at: string
}

export interface MemoInsert {
  title: string
  content: string
  category: string
  tags: string[]
  image_url?: string | null
}

export function mapMemoRow(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    imageUrl: row.image_url ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapMemoFormData(formData: MemoFormData): MemoInsert {
  return {
    title: formData.title,
    content: formData.content,
    category: formData.category,
    tags: formData.tags,
    image_url: formData.imageUrl ?? null,
  }
}
