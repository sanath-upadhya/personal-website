package com.sanathupadhya.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class RateLimiterTest {

  private static final long MIN = 60_000;

  @Test
  void threeInTenMinutesThenWait() {
    RateLimiter r = new RateLimiter(100);
    for (int i = 0; i < 3; i++) {
      assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "message " + i, i * MIN));
    }
    assertEquals(RateLimiter.Verdict.SLOW_DOWN, r.admit("v4:a", "message 3", 3 * MIN));
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:b", "someone else", 3 * MIN));
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "message 4", 11 * MIN));
  }

  @Test
  void tenADay() {
    RateLimiter r = new RateLimiter(100);
    for (int i = 0; i < 10; i++) {
      assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "message " + i, i * 20 * MIN));
    }
    assertEquals(RateLimiter.Verdict.SLOW_DOWN, r.admit("v4:a", "message 10", 220 * MIN));
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "message 11", 24 * 60 * MIN + 1));
  }

  @Test
  void dailyLimitForEveryone() {
    RateLimiter r = new RateLimiter(2);
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "one", 0));
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:b", "two", 0));
    assertEquals(RateLimiter.Verdict.BUSY, r.admit("v4:c", "three", 0));
    // A refused visitor isn't counted against themselves.
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:c", "three", 24 * 60 * MIN + 1));
  }

  @Test
  void sameMessageOnceADay() {
    RateLimiter r = new RateLimiter(100);
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "Buy  NOW", 0));
    r.sent("Buy  NOW", 0);
    assertEquals(RateLimiter.Verdict.DUPLICATE, r.admit("v4:b", "buy now", MIN));
    // A send that failed isn't remembered, so trying again works.
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "try again", 0));
    assertEquals(RateLimiter.Verdict.OK, r.admit("v4:a", "try again", MIN));
  }

  @Test
  void visitorKeys() {
    assertEquals("v4:cb007107", RateLimiter.visitorKey("203.0.113.7"));
    assertEquals(RateLimiter.visitorKey("2001:db8:1:2:aaaa::1"), RateLimiter.visitorKey("2001:db8:1:2:bbbb::9"));
    assertEquals("v6:20010db800010002", RateLimiter.visitorKey("[2001:db8:1:2::1]"));
    assertEquals("unknown", RateLimiter.visitorKey("example.com"));
    assertEquals("unknown", RateLimiter.visitorKey(""));
    assertEquals("unknown", RateLimiter.visitorKey(null));
  }
}
