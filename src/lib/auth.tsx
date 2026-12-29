import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Profile, UserRole } from './types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null; role: UserRole | null }>;
  signUp: (email: string, password: string, fullName: string, role: UserRole) => Promise<{ error: string | null; role: UserRole | null }>;
  signInWithPhone: (phone: string, password: string) => Promise<{ error: string | null; role: UserRole | null }>;
  signUpWithPhone: (phone: string, password: string, fullName: string, role: UserRole) => Promise<{ error: string | null; role: UserRole | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const withCountry = digits.length === 10 ? `91${digits}` : digits;
  return `+${withCountry}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('Profile load error:', error);
      return;
    }
    setProfile(data as Profile | null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        (async () => {
          await loadProfile(session.user.id);
        })();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function roleForUser(userId: string, fallback?: UserRole | null): Promise<UserRole | null> {
    const { data } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
    const role = (data as { role?: UserRole } | null)?.role || fallback || null;
    if (role) await loadProfile(userId);
    return role;
  }

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return { error: error?.message ?? 'Could not sign in', role: null };
    const role = await roleForUser(data.user.id, data.user.user_metadata?.role);
    return { error: null, role };
  };

  const signUp = async (email: string, password: string, fullName: string, role: UserRole) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    });
    if (error) return { error: error.message, role: null };
    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        full_name: fullName,
        role,
      });
      await loadProfile(data.user.id);
    }
    return { error: null, role };
  };

  const signInWithPhone = async (phone: string, password: string) => {
    const normalized = normalizePhone(phone);
    if (!normalized) return { error: 'Enter a valid 10-digit mobile number', role: null };
    const { data, error } = await supabase.auth.signInWithPassword({ phone: normalized, password });
    if (error || !data.user) return { error: error?.message ?? 'Could not sign in', role: null };
    const role = await roleForUser(data.user.id, data.user.user_metadata?.role);
    return { error: null, role };
  };

  const signUpWithPhone = async (phone: string, password: string, fullName: string, role: UserRole) => {
    const normalized = normalizePhone(phone);
    if (!normalized) return { error: 'Enter a valid 10-digit mobile number', role: null };
    const { data, error } = await supabase.auth.signUp({
      phone: normalized,
      password,
      options: { data: { full_name: fullName, role } },
    });
    if (error) return { error: error.message, role: null };
    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        phone: normalized,
        full_name: fullName,
        role,
      });
      await loadProfile(data.user.id);
    }
    return { error: null, role };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, loading, signIn, signUp, signInWithPhone, signUpWithPhone, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
