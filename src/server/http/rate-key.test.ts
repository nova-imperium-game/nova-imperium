// The rate limits count an IPv6 client by its /64 network (security audit of 2026-12-07).
import { describe, expect, it } from 'vitest';
import { rateKey } from './request.ts';
import { RateLimiter } from './rate-limit.ts';

describe('rateKey', () => {
  it('keeps an IPv4 address', () => {
    expect(rateKey('203.0.113.7')).toBe('203.0.113.7');
  });

  it('counts an IPv4-mapped address as the IPv4 address', () => {
    expect(rateKey('::ffff:203.0.113.7')).toBe('203.0.113.7');
  });

  it('gives every address of one /64 the same key', () => {
    const key = rateKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
    expect(rateKey('2001:db8:1:2::1')).toBe(key);
    expect(rateKey('2001:0DB8:0001:0002:0:0:0:ffff')).toBe(key);
    expect(rateKey('2001:db8:1:2:1:2:3:4%eth0')).toBe(key);
  });

  it('separates two /64 networks', () => {
    expect(rateKey('2001:db8:1:2::1')).not.toBe(rateKey('2001:db8:1:3::1'));
    expect(rateKey('2001:db8::1')).not.toBe(rateKey('2001:db9::1'));
  });

  it('expands a compressed prefix', () => {
    expect(rateKey('2001:db8::1')).toBe(rateKey('2001:db8:0:0:0:0:0:1'));
    expect(rateKey('::1')).toBe(rateKey('0:0:0:0:0:0:0:2'));
  });

  it('stops a client that rotates addresses inside its /64', () => {
    const limiter = new RateLimiter(3, 60_000, () => 0);
    const results = Array.from({ length: 5 }, (_, i) =>
      limiter.limited(rateKey(`2001:db8:1:2::${i + 1}`)),
    );
    expect(results).toEqual([false, false, false, true, true]);
  });
});
