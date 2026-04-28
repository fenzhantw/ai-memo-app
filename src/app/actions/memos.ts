'use server'

import { Memo, MemoFormData } from '@/types/memo'
import { mapMemoFormData, mapMemoRow, MemoRow } from '@/lib/memos/mapper'
import { createSupabaseServerClient } from '@/lib/supabase/server'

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
