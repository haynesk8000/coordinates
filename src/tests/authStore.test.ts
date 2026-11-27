import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PROGRESS_UPDATED_EVENT, writeProgress } from '../progress/storage';
import { beginPinReset, currentUser, digest, generateUuid, listUsers, login, logout, register, resetPin, restoreAuthenticatedSession, syncProgress, verifyEmail } from '../auth/authStore';

describe('authentication identifiers', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it('creates both the first and subsequent accounts as students without instructor assignments', async () => {
    for (const email of ['first@example.com', 'second@example.com']) {
      const { user, verificationToken } = await register('New', 'Learner', email, '1234');
      expect(user.role).toBe('student');
      expect(user.instructorId).toBeUndefined();
      expect(verifyEmail(verificationToken).role).toBe('student');
      await expect(login(email, '1234', false)).resolves.toMatchObject({ id: user.id, role: 'student' });
      logout();
    }
  });

  it.each(['student', 'instructor', 'administrator'] as const)(
    'normalizes a legacy %s account while preserving credentials, metadata, and progress',
    async (role) => {
      const progress = { 'coordinate-quiz-v1': JSON.stringify({ correct: 3, attempts: 4 }) };
      const legacy = {
        id: `legacy-${role}`, firstName: 'Legacy', lastName: 'Learner', email: `${role}@example.com`,
        pinHash: await digest('1234'), role, verified: true, verificationToken: '',
        instructorId: 'historical-instructor', pinResetToken: 'historical-reset-token',
        createdAt: '2025-01-02T03:04:05.000Z', progress,
      };
      const stored = JSON.stringify([legacy]);
      localStorage.setItem('physics-motion-lab-users-v1', stored);
      expect(listUsers()).toEqual([{ ...legacy, role: 'student' }]);
      expect(localStorage.getItem('physics-motion-lab-users-v1')).toBe(stored);

      expect(await login(legacy.email, '1234', true)).toEqual({ ...legacy, role: 'student' });
      expect(currentUser()).toEqual({ ...legacy, role: 'student' });
      expect(restoreAuthenticatedSession()).toEqual({ ...legacy, role: 'student' });
      expect(localStorage.getItem('coordinate-quiz-v1')).toBe(progress['coordinate-quiz-v1']);

      const newResult = JSON.stringify({ points: 20, attempts: 2 });
      localStorage.setItem('physics-motion-lab-game-results-v1', newResult);
      syncProgress();
      expect(JSON.parse(localStorage.getItem('physics-motion-lab-users-v1')!)).toEqual([
        { ...legacy, role: 'student', progress: { ...progress, 'physics-motion-lab-game-results-v1': newResult } },
      ]);
      logout();
      expect(currentUser()).toBeNull();
      expect(listUsers()[0].pinHash).toBe(legacy.pinHash);
    },
  );

  it('generates RFC 4122 version-4 UUIDs without crypto.randomUUID', () => {
    expect(generateUuid()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('registers a user with fallback-generated identifiers', async () => {
    const result = await register('Ada', 'Lovelace', 'ada@example.com', '1234');

    expect(result.user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.verificationToken).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.user.id).not.toBe(result.verificationToken);
  });

  it('produces a standard SHA-256 hash', async () => {
    expect(await digest('42')).toBe('73475cb40a568e8da8a045ced110137e159f890ac4da883b6b17dc651b3a8049');
  });

  it('requires exactly four numeric PIN digits', async () => {
    await expect(register('Ada', 'Lovelace', 'ada@example.com', '12')).rejects.toThrow('exactly 4 numeric digits');
    await expect(register('Ada', 'Lovelace', 'ada@example.com', '12ab')).rejects.toThrow('exactly 4 numeric digits');
  });

  it('resets the PIN using a single-use reset token', async () => {
    const registered = await register('Ada', 'Lovelace', 'ada@example.com', '1234');
    verifyEmail(registered.verificationToken);
    const reset = beginPinReset('ada@example.com');
    await resetPin(reset.token, '5678');

    await expect(login('ada@example.com', '1234', false)).rejects.toThrow('Email or PIN is incorrect');
    await expect(login('ada@example.com', '5678', false)).resolves.toMatchObject({ email: 'ada@example.com' });
    await expect(resetPin(reset.token, '9999')).rejects.toThrow('invalid');
  });
});


describe('user-specific progress persistence', () => {
  const quiz = 'physics-motion-lab-relative-motion-quiz-v1';
  const game = 'physics-motion-lab-relative-motion-rescue-v1';
  const sessionKey = 'physics-motion-lab-session-v1';
  const ownerKey = 'physics-motion-lab-progress-owner-v1';
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  const account = async (email: string) => {
    const registered = await register('Learner', email, email, '1234');
    return verifyEmail(registered.verificationToken);
  };

  it('immediately snapshots activity writes and notifies same-tab subscribers', async () => {
    const a = await account('a@example.com');
    await login(a.email, '1234', true);
    const listener = vi.fn();
    window.addEventListener(PROGRESS_UPDATED_EVENT, listener);
    try {
      writeProgress(quiz, '88');
      expect(listUsers()[0].progress[quiz]).toBe('88');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(restoreAuthenticatedSession()?.progress[quiz]).toBe('88');
    } finally { window.removeEventListener(PROGRESS_UPDATED_EVENT, listener); }
  });

  it('isolates fresh accounts and restores each snapshot on account switching', async () => {
    const a = await account('a@example.com');
    const b = await account('b@example.com');
    await login(a.email, '1234', true);
    localStorage.setItem(quiz, '75');
    localStorage.setItem(game, '40');
    // Account switching also flushes working values before changing identities.
    await login(b.email, '1234', false);
    expect(currentUser()?.id).toBe(b.id);
    expect(localStorage.getItem(sessionKey)).toBeNull();
    expect(sessionStorage.getItem(sessionKey)).toBe(b.id);
    expect(localStorage.getItem(quiz)).toBeNull();
    expect(localStorage.getItem(game)).toBeNull();
    localStorage.setItem(quiz, '25');
    logout();
    expect(localStorage.getItem(quiz)).toBeNull();
    await login(a.email, '1234', true);
    expect(localStorage.getItem(quiz)).toBe('75');
    expect(localStorage.getItem(game)).toBe('40');
    logout();
    await login(b.email, '1234', false);
    expect(localStorage.getItem(quiz)).toBe('25');
    expect(localStorage.getItem(game)).toBeNull();
    expect(listUsers().find((user) => user.id === a.id)?.progress).toEqual({ [quiz]: '75', [game]: '40' });
  });

  it('keeps newer owned working progress when a remembered session resumes', async () => {
    const a = await account('a@example.com');
    await login(a.email, '1234', true);
    localStorage.setItem(quiz, '60');
    syncProgress();
    localStorage.setItem(quiz, '80');
    expect(restoreAuthenticatedSession()?.progress[quiz]).toBe('80');
    expect(localStorage.getItem(quiz)).toBe('80');
    expect(listUsers()[0].progress[ownerKey]).toBeUndefined();
    expect(listUsers()[0].progress[sessionKey]).toBeUndefined();
    expect(listUsers()[0].progress['physics-motion-lab-users-v1']).toBeUndefined();
  });

  it('restores the selected owner without importing another account working keys', async () => {
    const a = await account('a@example.com');
    const b = await account('b@example.com');
    await login(a.email, '1234', true);
    localStorage.setItem(quiz, '90');
    syncProgress();
    await login(b.email, '1234', false);
    localStorage.setItem(game, '20');
    syncProgress();
    // Simulate a remembered session resuming after another tab used the keys.
    sessionStorage.removeItem(sessionKey);
    localStorage.setItem(sessionKey, a.id);
    expect(restoreAuthenticatedSession()?.id).toBe(a.id);
    expect(localStorage.getItem(quiz)).toBe('90');
    expect(localStorage.getItem(game)).toBeNull();
  });

  it('does not snapshot a foreign working owner into a temporary session', async () => {
    const a = await account('a@example.com');
    const b = await account('b@example.com');
    await login(a.email, '1234', false);
    localStorage.setItem(quiz, '85');
    syncProgress();
    localStorage.setItem(ownerKey, b.id);
    localStorage.setItem(quiz, '15');
    syncProgress();
    expect(listUsers().find((user) => user.id === a.id)?.progress[quiz]).toBe('85');
    logout();
    expect(localStorage.getItem(ownerKey)).toBe(b.id);
    expect(localStorage.getItem(quiz)).toBe('15');
  });

  it('migrates a legacy remembered session but never imports unowned keys on fresh login', async () => {
    const a = await account('a@example.com');
    localStorage.setItem(sessionKey, a.id);
    localStorage.setItem(quiz, '70');
    expect(restoreAuthenticatedSession()?.progress[quiz]).toBe('70');
    logout();
    localStorage.setItem(game, '100');
    await login(a.email, '1234', false);
    expect(localStorage.getItem(quiz)).toBe('70');
    expect(localStorage.getItem(game)).toBeNull();
  });

  it('ignores authentication keys in stored progress snapshots', async () => {
    const a = await account('a@example.com');
    const users = listUsers();
    users[0].progress = { [quiz]: '55', [sessionKey]: 'someone-else', [ownerKey]: 'someone-else', 'physics-motion-lab-users-v1': '[]' };
    localStorage.setItem('physics-motion-lab-users-v1', JSON.stringify(users));
    await login(a.email, '1234', true);
    expect(currentUser()?.id).toBe(a.id);
    expect(listUsers()).toHaveLength(1);
    expect(localStorage.getItem(ownerKey)).toBe(a.id);
    expect(localStorage.getItem(quiz)).toBe('55');
  });
});
