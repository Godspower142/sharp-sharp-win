#!/usr/bin/env node

/**
 * scripts/rls-check.mjs
 *
 * Verifies Row Level Security against a live Supabase project:
 * 1. Creates two throwaway users without sending emails (using admin API)
 * 2. Attempts cross-user reads, writes, and privilege escalation
 * 3. Asserts PASS / FAIL for each check
 * 4. Cleans up and deletes both throwaway users
 */

import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey || url.includes('placeholder') || serviceKey.includes('placeholder')) {
  console.log('NOTICE: scripts/rls-check.mjs requires live NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.');
  console.log('Skipping live RLS test against remote Supabase (local mock environment).');
  process.exit(0);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const anonClient = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  const nonce = Date.now();
  const emailA = `test_rls_user_a_${nonce}@sharp-wins-test.local`;
  const emailB = `test_rls_user_b_${nonce}@sharp-wins-test.local`;
  const password = `TestPassword!_${nonce}`;

  let userAId = null;
  let userBId = null;

  try {
    console.log('Creating throwaway test users via Admin API...');
    const { data: userA, error: errA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      app_metadata: { role: 'player' },
    });
    if (errA) throw new Error(`Failed to create User A: ${errA.message}`);
    userAId = userA.user.id;

    const { data: userB, error: errB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      app_metadata: { role: 'player' },
    });
    if (errB) throw new Error(`Failed to create User B: ${errB.message}`);
    userBId = userB.user.id;

    // Create client sessions
    const clientA = createClient(url, anonKey);
    const { error: loginErrA } = await clientA.auth.signInWithPassword({ email: emailA, password });
    if (loginErrA) throw new Error(`Failed to sign in User A: ${loginErrA.message}`);

    const clientB = createClient(url, anonKey);
    const { error: loginErrB } = await clientB.auth.signInWithPassword({ email: emailB, password });
    if (loginErrB) throw new Error(`Failed to sign in User B: ${loginErrB.message}`);

    console.log('\n--- Running RLS Security Checks ---');

    // Check 1: User A can read own profile
    const { data: ownProfile, error: ownErr } = await clientA
      .from('profiles')
      .select('id, display_name')
      .eq('id', userAId)
      .maybeSingle();

    if (!ownErr && ownProfile?.id === userAId) {
      console.log('PASS: User A can read their own profile.');
    } else {
      console.error('FAIL: User A could not read own profile.');
    }

    // Check 2: User A cannot read User B profile
    const { data: otherProfile } = await clientA
      .from('profiles')
      .select('id, display_name')
      .eq('id', userBId)
      .maybeSingle();

    if (!otherProfile) {
      console.log("PASS: User A cannot read User B's profile (RLS filtered to 0 rows).");
    } else {
      console.error("FAIL: User A was able to read User B's profile!");
    }

    // Check 3: User A cannot update User B profile
    const { data: updateData, error: updateErr } = await clientA
      .from('profiles')
      .update({ display_name: 'Hacked_User_B' })
      .eq('id', userBId)
      .select();

    if (updateErr || !updateData || updateData.length === 0) {
      console.log("PASS: User A cannot update User B's profile (blocked).");
    } else {
      console.error("FAIL: User A updated User B's profile!");
    }

    // Check 4: User A cannot escalate role to admin
    const { error: roleErr } = await clientA
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userAId);

    if (roleErr) {
      console.log('PASS: User A cannot escalate role to admin (trigger blocked).');
    } else {
      console.error('FAIL: User A escalated role to admin!');
    }

    // Check 5: Anon cannot read any profile
    const { data: anonData } = await anonClient
      .from('profiles')
      .select('id, display_name');

    if (!anonData || anonData.length === 0) {
      console.log('PASS: Anonymous client cannot read any profiles.');
    } else {
      console.error('FAIL: Anonymous client read profiles!');
    }

    // Check 6: Anon cannot read rate_limits
    const { data: rateData, error: rateErr } = await anonClient
      .from('rate_limits')
      .select('*');

    if (rateErr || !rateData || rateData.length === 0) {
      console.log('PASS: Anonymous client cannot read rate_limits (server-only).');
    } else {
      console.error('FAIL: Anonymous client accessed rate_limits!');
    }

  } catch (err) {
    console.error('Error during RLS check:', err);
  } finally {
    console.log('\nCleaning up throwaway test users...');
    if (userAId) await admin.auth.admin.deleteUser(userAId).catch(() => {});
    if (userBId) await admin.auth.admin.deleteUser(userBId).catch(() => {});
    console.log('Cleanup complete.');
  }
}

run();
