import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkpoint, history, redo, switchHistory, trackChange, undo } from '../history.svelte';
import { resume } from '../store.svelte';
import { newResume } from '../types';

let n = 0;
beforeEach(() => {
  Object.assign(resume, newResume('en'));
  switchHistory(`cv-${++n}`);
});

describe('undo history', () => {
  it('starts empty', () => {
    expect(history.canUndo).toBe(false);
    undo();
    expect(resume.profile.name).toBe('');
  });

  it('undoes and redoes a settled change', () => {
    resume.profile.name = 'Rani';
    checkpoint();
    undo();
    expect(resume.profile.name).toBe('');
    expect(history.canRedo).toBe(true);
    redo();
    expect(resume.profile.name).toBe('Rani');
    expect(history.canRedo).toBe(false);
  });

  it('groups typing until there is a pause', () => {
    vi.useFakeTimers();
    for (const name of ['R', 'Ra', 'Ran']) {
      resume.profile.name = name;
      trackChange();
      vi.advanceTimersByTime(100);
    }
    vi.advanceTimersByTime(1000);
    vi.useRealTimers();
    undo();
    expect(resume.profile.name).toBe('');
  });

  it('includes a change that has not settled yet', () => {
    resume.profile.name = 'Rani';
    undo();
    expect(resume.profile.name).toBe('');
  });

  it('drops the redo branch once something new is written', () => {
    resume.profile.name = 'A';
    checkpoint();
    undo();
    resume.profile.name = 'B';
    checkpoint();
    expect(history.canRedo).toBe(false);
  });

  it('keeps a separate history for every CV', () => {
    resume.profile.name = 'First';
    checkpoint();
    switchHistory('other');
    expect(history.canUndo).toBe(false);
    switchHistory(`cv-${n}`);
    expect(history.canUndo).toBe(true);
  });
});
