import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/shared/lib/supabase'
import type { Profile } from '@/shared/lib/types'
import { AuthContext, type AuthContextValue } from './auth-context'

interface LoadedProfile {
  profile: Profile | null
  units: string[]
}

async function fetchOwnProfile(userId: string): Promise<LoadedProfile> {
  const [profileRes, unitsRes] = await Promise.all([
    supabase.from('profiles').select('id, full_name, role, active, created_at').eq('id', userId).maybeSingle(),
    supabase.from('unit_members').select('unit:units(label)').eq('user_id', userId),
  ])
  if (profileRes.error) console.error('Failed to load profile', profileRes.error)
  const units = (unitsRes.data ?? [])
    .map((row) => row.unit?.label)
    .filter((label): label is string => Boolean(label))
    .sort()
  return { profile: profileRes.data ?? null, units }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoaded, setSessionLoaded] = useState(false)
  const [loaded, setLoaded] = useState<LoadedProfile & { userId: string | null }>({
    profile: null,
    units: [],
    userId: null,
  })
  const userId = session?.user.id ?? null

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoaded(true)
    })
    // Keep this callback synchronous: awaiting Supabase calls inside it can deadlock the client.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(async (id: string | null) => {
    const next = id ? await fetchOwnProfile(id) : { profile: null, units: [] }
    setLoaded({ ...next, userId: id })
  }, [])

  useEffect(() => {
    if (sessionLoaded) void loadProfile(userId)
  }, [sessionLoaded, userId, loadProfile])

  const value = useMemo<AuthContextValue>(() => {
    const profile = loaded.userId === userId ? loaded.profile : null
    const active = profile?.active ?? false
    return {
      session,
      profile,
      units: loaded.userId === userId ? loaded.units : [],
      loading: !sessionLoaded || loaded.userId !== userId,
      isActive: active,
      isBoard: active && (profile?.role === 'conselho' || profile?.role === 'admin'),
      isAdmin: active && profile?.role === 'admin',
      refreshProfile: () => loadProfile(userId),
      signOut: async () => {
        await supabase.auth.signOut()
      },
    }
  }, [session, sessionLoaded, loaded, userId, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
