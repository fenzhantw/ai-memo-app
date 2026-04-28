'use server'

import { Memo, MemoFormData } from '@/types/memo'
import { mapMemoFormData, mapMemoRow, MemoRow } from '@/lib/memos/mapper'
import { createSupabaseServerClient } from '@/lib/supabase/server'

const STORAGE_BUCKET = 'memo-images'

export async function uploadImageAction(formData: FormData): Promise<string> {
  const file = formData.get('file') as File
  if (!file || file.size === 0) {
    throw new Error('업로드할 파일이 없습니다.')
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('지원하지 않는 파일 형식입니다. (JPEG, PNG, GIF, WEBP만 허용)')
  }

  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    throw new Error('파일 크기는 5MB를 초과할 수 없습니다.')
  }

  const supabase = createSupabaseServerClient()
  const ext = file.name.split('.').pop()
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(fileName, arrayBuffer, { contentType: file.type, upsert: false })

  if (error) {
    throw new Error(`이미지 업로드에 실패했습니다: ${error.message}`)
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(fileName)
  return data.publicUrl
}

export async function deleteImageAction(imageUrl: string): Promise<void> {
  const supabase = createSupabaseServerClient()
  const url = new URL(imageUrl)
  const pathParts = url.pathname.split(`/${STORAGE_BUCKET}/`)
  if (pathParts.length < 2) return

  const filePath = pathParts[1]
  await supabase.storage.from(STORAGE_BUCKET).remove([filePath])
}

export async function getMemosAction(): Promise<Memo[]> {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`메모를 불러오지 못했습니다: ${error.message}`)
  }

  return ((data ?? []) as MemoRow[]).map(mapMemoRow)
}

export async function createMemoAction(formData: MemoFormData): Promise<Memo> {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .insert(mapMemoFormData(formData))
    .select()
    .single()

  if (error) {
    throw new Error(`메모를 생성하지 못했습니다: ${error.message}`)
  }

  return mapMemoRow(data as MemoRow)
}

export async function updateMemoAction(
  id: string,
  formData: MemoFormData
): Promise<Memo> {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .update(mapMemoFormData(formData))
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`메모를 수정하지 못했습니다: ${error.message}`)
  }

  return mapMemoRow(data as MemoRow)
}

export async function deleteMemoAction(id: string): Promise<void> {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    throw new Error(`메모를 삭제하지 못했습니다: ${error.message}`)
  }
}

export async function clearMemosAction(): Promise<void> {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase
    .from('memos')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')

  if (error) {
    throw new Error(`메모를 모두 삭제하지 못했습니다: ${error.message}`)
  }
}
