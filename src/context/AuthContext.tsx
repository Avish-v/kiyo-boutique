import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { ShippingAddress, UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  savedAddresses: ShippingAddress[];
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<{ error: string | null; needsVerification?: boolean }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updateProfile: (fullName: string, phone: string) => Promise<{ error: string | null }>;
  addAddress: (addr: ShippingAddress) => Promise<{ error: string | null }>;
  removeAddress: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER_KEY = 'kiyo_demo_customer_v1';
const DEMO_ADDRESS_KEY = 'kiyo_demo_addresses_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [savedAddresses, setSavedAddresses] = useState<ShippingAddress[]>(() => {
    try {
      const raw = localStorage.getItem(DEMO_ADDRESS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });

  const loadSupabaseProfile = useCallback(async (userId: string, fallbackEmail: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const [{ data: profile }, { data: addresses }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('addresses').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    setUser({
      id: userId,
      fullName: profile?.full_name || '',
      email: profile?.email || fallbackEmail,
      phone: profile?.phone || '',
      role: profile?.role === 'admin' ? 'admin' : 'customer',
      createdAt: profile?.created_at,
    });

    if (addresses) {
      setSavedAddresses(
        addresses.map((a: any) => ({
          id: a.id,
          label: a.label,
          fullName: a.full_name,
          mobile: a.mobile,
          email: a.email,
          houseAddress: a.house_address,
          street: a.street,
          city: a.city,
          state: a.state,
          pinCode: a.pin_code,
          isDefault: a.is_default,
        }))
      );
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      try {
        const raw = localStorage.getItem(DEMO_USER_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {
        // ignore
      }
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) {
        await loadSupabaseProfile(data.session.user.id, data.session.user.email || '');
      }
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await loadSupabaseProfile(session.user.id, session.user.email || '');
      } else {
        setUser(null);
        setSavedAddresses([]);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        // Demo-only local customer sign-in when Supabase env vars are not configured
        const demoUser: UserProfile = {
          id: `demo_${Date.now()}`,
          fullName: email.split('@')[0] || 'Boutique Guest',
          email,
          phone: '',
          role: 'customer',
        };
        setUser(demoUser);
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
        return { error: null };
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        await loadSupabaseProfile(data.user.id, data.user.email || email);
      }
      return { error: null };
    },
    [loadSupabaseProfile]
  );

  const signUp = useCallback(
    async (fullName: string, email: string, phone: string, password: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        const demoUser: UserProfile = {
          id: `demo_${Date.now()}`,
          fullName,
          email,
          phone,
          role: 'customer',
        };
        setUser(demoUser);
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
        return { error: null };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone },
        },
      });
      if (error) return { error: error.message };
      return {
        error: null,
        needsVerification: Boolean(data.user && !data.session),
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(DEMO_USER_KEY);
    setUser(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        error: 'Password reset emails require Supabase Auth configuration (.env.local).',
      };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account`,
    });
    return { error: error ? error.message : null };
  }, []);

  const updateProfile = useCallback(
    async (fullName: string, phone: string) => {
      if (!user) return { error: 'Not signed in.' };
      const supabase = getSupabaseClient();
      const updated = { ...user, fullName, phone };
      if (!supabase) {
        setUser(updated);
        localStorage.setItem(DEMO_USER_KEY, JSON.stringify(updated));
        return { error: null };
      }

      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName, phone })
        .eq('id', user.id);

      if (error) return { error: error.message };
      setUser(updated);
      return { error: null };
    },
    [user]
  );

  const addAddress = useCallback(
    async (addr: ShippingAddress) => {
      const supabase = getSupabaseClient();
      if (!supabase || !user) {
        const next = [{ ...addr, id: `addr_${Date.now()}` }, ...savedAddresses];
        setSavedAddresses(next);
        localStorage.setItem(DEMO_ADDRESS_KEY, JSON.stringify(next));
        return { error: null };
      }

      const { data, error } = await supabase
        .from('addresses')
        .insert({
          user_id: user.id,
          label: addr.label || 'Home',
          full_name: addr.fullName,
          mobile: addr.mobile,
          email: addr.email,
          house_address: addr.houseAddress,
          street: addr.street,
          city: addr.city,
          state: addr.state,
          pin_code: addr.pinCode,
          is_default: Boolean(addr.isDefault),
        })
        .select()
        .single();

      if (error) return { error: error.message };
      if (data) {
        setSavedAddresses((prev) => [
          {
            id: data.id,
            label: data.label,
            fullName: data.full_name,
            mobile: data.mobile,
            email: data.email,
            houseAddress: data.house_address,
            street: data.street,
            city: data.city,
            state: data.state,
            pinCode: data.pin_code,
            isDefault: data.is_default,
          },
          ...prev,
        ]);
      }
      return { error: null };
    },
    [savedAddresses, user]
  );

  const removeAddress = useCallback(
    async (id: string) => {
      const supabase = getSupabaseClient();
      if (supabase && user) {
        await supabase.from('addresses').delete().eq('id', id).eq('user_id', user.id);
      }
      setSavedAddresses((prev) => {
        const next = prev.filter((a) => a.id !== id);
        localStorage.setItem(DEMO_ADDRESS_KEY, JSON.stringify(next));
        return next;
      });
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'admin',
        savedAddresses,
        signIn,
        signUp,
        signOut,
        sendPasswordReset,
        updateProfile,
        addAddress,
        removeAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
