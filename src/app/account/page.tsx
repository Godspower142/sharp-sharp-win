'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';

interface UserInfo {
  id: string;
  email?: string;
  lastSignInAt?: string;
}

interface ProfileInfo {
  id: string;
  display_name: string;
  role: string;
  created_at?: string;
}

export default function AccountPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [profile, setProfile] = useState<ProfileInfo | null>(null);

  // Display Name State
  const [displayName, setDisplayName] = useState('');
  const [nameLoading, setNameLoading] = useState(false);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  // Sign out State
  const [signOutLoading, setSignOutLoading] = useState(false);

  // Delete Account State
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    async function loadAccount() {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
          setProfile(data.profile);
          setDisplayName(data.profile?.display_name || 'Player');
        } else {
          router.push('/login?redirect=/account');
        }
      } catch {
        // Safe catch
      } finally {
        setLoading(false);
      }
    }
    loadAccount();
  }, [router]);

  const handleUpdateDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);
    setNameLoading(true);

    try {
      const res = await fetch('/api/account/display-name', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNameError(data?.error?.message || 'Failed to update display name');
      } else {
        setNameSuccess('Display name updated successfully!');
        if (data.profile) {
          setProfile(data.profile);
        }
      }
    } catch {
      setNameError('Network error while updating display name.');
    } finally {
      setNameLoading(false);
    }
  };

  const handleSignOut = async (scope: 'local' | 'global' = 'local') => {
    setSignOutLoading(true);
    try {
      await fetch('/api/auth/signout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope }),
      });
      router.push('/login?signedOut=true');
      router.refresh();
    } catch {
      router.push('/login?signedOut=true');
    } finally {
      setSignOutLoading(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);

    if (deleteConfirmation !== 'DELETE') {
      setDeleteError('Please type DELETE in capital letters to confirm.');
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDeleteError(data?.error?.message || 'Could not delete account.');
      } else {
        router.push('/');
        router.refresh();
      }
    } catch {
      setDeleteError('Network error during account deletion.');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <AppShell currentPath="/account" pageTitle="My Account">
        <div className="flex items-center justify-center min-h-[400px] text-purple-900 font-semibold text-sm">
          Loading account details...
        </div>
      </AppShell>
    );
  }

  const initials = (profile?.display_name || 'PL').substring(0, 2).toUpperCase();

  return (
    <AppShell currentPath="/account" pageTitle="My Account">
      <div className="max-w-2xl mx-auto space-y-6 pb-12">
        {/* Profile Card */}
        <div className="bg-purple-900 text-white rounded-2xl p-6 border border-purple-800 shadow-md flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-purple-950 border-2 border-yellow-400 text-yellow-400 font-heading font-black text-xl flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-heading font-bold text-white">
              {profile?.display_name || 'Player'}
            </h1>
            <p className="text-xs text-purple-200">{user?.email || 'Authenticated Player'}</p>
            <p className="text-[11px] text-purple-300/80">Role: {profile?.role || 'player'}</p>
          </div>
        </div>

        {/* Change Display Name */}
        <div className="bg-white rounded-2xl border border-purple-100 p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-heading font-bold text-purple-900">Change Display Name</h2>
            <p className="text-xs text-muted mt-0.5">
              Between 3 and 20 characters (letters, numbers, spaces, underscore, hyphen).
            </p>
          </div>

          {nameSuccess && (
            <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs font-medium">
              {nameSuccess}
            </div>
          )}

          {nameError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
              {nameError}
            </div>
          )}

          <form onSubmit={handleUpdateDisplayName} className="space-y-3">
            <div>
              <label htmlFor="displayName" className="block text-xs font-semibold text-ink mb-1">
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                minLength={3}
                maxLength={20}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-ink text-sm focus:outline-hidden focus:border-purple-600 transition-colors"
                placeholder="e.g. SharpShooter_99"
              />
            </div>
            <button
              type="submit"
              disabled={nameLoading || !displayName.trim()}
              className="h-10 px-5 rounded-xl bg-purple-900 hover:bg-purple-800 text-yellow-400 font-heading font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
            >
              {nameLoading ? 'Saving...' : 'Update Name'}
            </button>
          </form>
        </div>

        {/* Session & Sign Out */}
        <div className="bg-white rounded-2xl border border-purple-100 p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-heading font-bold text-purple-900">Session Security</h2>
            <p className="text-xs text-muted mt-0.5">
              Manage your active sessions across your browser and devices.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={signOutLoading}
              onClick={() => handleSignOut('local')}
              className="h-11 px-5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 font-heading font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
            >
              Sign Out (This Device)
            </button>

            <button
              type="button"
              disabled={signOutLoading}
              onClick={() => handleSignOut('global')}
              className="h-11 px-5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 font-heading font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
            >
              Sign Out On All Devices
            </button>
          </div>
        </div>

        {/* Danger Zone: Delete Account & Data */}
        <div className="bg-red-50/50 rounded-2xl border border-red-200 p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-heading font-bold text-red-900">Danger Zone</h2>
            <p className="text-xs text-red-700/90 mt-0.5">
              Permanently delete your account and all associated player data. This action is irreversible.
            </p>
          </div>

          <div className="text-xs text-red-800 bg-red-100/60 p-3 rounded-xl border border-red-200">
            ⚠ For security, account deletion requires a sign-in within the last 10 minutes.
          </div>

          {deleteError && (
            <div className="p-3 rounded-xl bg-red-100 border border-red-300 text-red-900 text-xs font-medium">
              {deleteError}
            </div>
          )}

          <form onSubmit={handleDeleteAccount} className="space-y-3">
            <div>
              <label htmlFor="confirmDelete" className="block text-xs font-semibold text-red-950 mb-1">
                Type <span className="font-bold underline">DELETE</span> to confirm
              </label>
              <input
                id="confirmDelete"
                type="text"
                required
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="DELETE"
                className="w-full h-11 px-3.5 rounded-xl border border-red-300 text-ink text-sm focus:outline-hidden focus:border-red-600 transition-colors bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={deleteLoading || deleteConfirmation !== 'DELETE'}
              className="h-11 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-heading font-bold text-xs uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {deleteLoading ? 'Deleting...' : 'Delete My Account and Data'}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
