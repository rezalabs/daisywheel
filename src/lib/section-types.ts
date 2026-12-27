import type { Component } from 'svelte';
import type { SectionKind } from './types';

/** Every section editor renders itself from the store and takes no props. */
export type SectionProps = Component<Record<string, never>>;

export type { SectionKind };
