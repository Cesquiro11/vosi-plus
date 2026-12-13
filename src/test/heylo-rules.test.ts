import { describe, it, expect } from 'vitest';
import { ageFromBirth, ageRoom, photosUnlocked, shouldSuspend, sponsoredAfter } from '@/lib/heylo-rules';
describe('Vosi+ community rules', () => {
 it('only admits adults on their eighteenth birthday', () => {
  const today = new Date('2026-12-11T16:00:00');
  expect(ageFromBirth('2008-12-11', today)).toBe(18);
  expect(ageFromBirth('2008-12-12', today)).toBe(17);
  expect(ageFromBirth('2027-01-01', today)).toBe(-1);
 });
 it('gives an adult exactly one age room', () => {
  expect(ageRoom(17)).toBe(null); expect(ageRoom(18)).toBe('young'); expect(ageRoom(34)).toBe('young');
  expect(ageRoom(35)).toBe('young'); expect(ageRoom(36)).toBe('middle'); expect(ageRoom(49)).toBe('middle'); expect(ageRoom(50)).toBe('middle'); expect(ageRoom(51)).toBe('senior'); expect(ageRoom(65)).toBe('senior');
 });
 it('requires five texts from each person before photos', () => {
  expect(photosUnlocked(5,4)).toBe(false); expect(photosUnlocked(4,10)).toBe(false); expect(photosUnlocked(5,5)).toBe(true);
 });
 it('suspends after three distinct reporters, not duplicate reports', () => {
  expect(shouldSuspend(['a','a','b'])).toBe(false); expect(shouldSuspend(['a','b','c'])).toBe(true);
 });
 it('shows a sponsor every five posts', () => { expect(sponsoredAfter(3)).toBe(false); expect(sponsoredAfter(4)).toBe(true); expect(sponsoredAfter(9)).toBe(true); });
});
