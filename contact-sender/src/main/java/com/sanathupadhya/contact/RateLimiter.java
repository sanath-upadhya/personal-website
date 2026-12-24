package com.sanathupadhya.contact;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Limits on how much mail the form sends, kept in memory only (a restart forgets them, which is
 * fine for a form this size). Addresses are never written to a log or a file.
 *
 * <ul>
 *   <li>Each visitor: 3 messages in 10 minutes, 10 in a day. An IPv6 visitor counts by their /64
 *       network, since one home or phone gets a whole /64 to hop around in.
 *   <li>Everyone together: {@code dailyLimit} a day. Brevo's free plan allows 300 mails a day for
 *       the whole account, shared with Hold'em's and Churn of Ages' sign-up mail, so a flood here
 *       must never use that up.
 *   <li>The same message twice in a day (a double click, or a spam run from many addresses) is
 *       sent once.
 * </ul>
 */
final class RateLimiter {

  enum Verdict { OK, SLOW_DOWN, BUSY, DUPLICATE }

  static final int PER_VISITOR_BURST = 3;
  static final Duration BURST_WINDOW = Duration.ofMinutes(10);
  static final int PER_VISITOR_DAY = 10;
  static final Duration DAY = Duration.ofDays(1);

  private static final Pattern IP_LITERAL = Pattern.compile("[0-9A-Fa-f:.]{2,45}");

  private final int dailyLimit;
  private final Map<String, Deque<Long>> visitors = new HashMap<>();
  private final Deque<Long> everyone = new ArrayDeque<>();
  private final Map<String, Long> recentMessages = new HashMap<>();

  RateLimiter(int dailyLimit) {
    this.dailyLimit = dailyLimit;
  }

  /** Decides whether one more message may go out, and if so counts it. */
  synchronized Verdict admit(String visitor, String messageText, long nowMillis) {
    prune(nowMillis);
    String fingerprint = fingerprint(messageText);
    if (recentMessages.containsKey(fingerprint)) {
      return Verdict.DUPLICATE;
    }
    Deque<Long> times = visitors.getOrDefault(visitor, new ArrayDeque<>());
    long burstStart = nowMillis - BURST_WINDOW.toMillis();
    long inBurst = times.stream().filter(t -> t > burstStart).count();
    if (inBurst >= PER_VISITOR_BURST || times.size() >= PER_VISITOR_DAY) {
      return Verdict.SLOW_DOWN;
    }
    if (everyone.size() >= dailyLimit) {
      return Verdict.BUSY;
    }
    times.addLast(nowMillis);
    visitors.put(visitor, times);
    everyone.addLast(nowMillis);
    return Verdict.OK;
  }

  /** Called once a message really went out, so the same text isn't sent again today. */
  synchronized void sent(String messageText, long nowMillis) {
    recentMessages.put(fingerprint(messageText), nowMillis);
  }

  private void prune(long nowMillis) {
    long dayStart = nowMillis - DAY.toMillis();
    while (!everyone.isEmpty() && everyone.peekFirst() <= dayStart) {
      everyone.removeFirst();
    }
    for (Iterator<Deque<Long>> it = visitors.values().iterator(); it.hasNext(); ) {
      Deque<Long> times = it.next();
      while (!times.isEmpty() && times.peekFirst() <= dayStart) {
        times.removeFirst();
      }
      if (times.isEmpty()) {
        it.remove();
      }
    }
    recentMessages.values().removeIf(t -> t <= dayStart);
  }

  /**
   * The key a visitor is counted under: an IPv4 address as it is, an IPv6 address by its first 64
   * bits. Anything that isn't an address literal (it can't be, coming from Caddy) counts as one
   * shared "unknown" visitor, so it can't dodge the limits.
   */
  static String visitorKey(String address) {
    String a = address == null ? "" : address.trim();
    if (a.startsWith("[") && a.endsWith("]")) {
      a = a.substring(1, a.length() - 1);
    }
    if (!IP_LITERAL.matcher(a).matches()) {
      return "unknown";
    }
    try {
      byte[] bytes = InetAddress.getByName(a).getAddress(); // a literal: no DNS lookup
      if (bytes.length == 16) {
        return "v6:" + HexFormat.of().formatHex(bytes, 0, 8);
      }
      return "v4:" + HexFormat.of().formatHex(bytes);
    } catch (UnknownHostException e) {
      return "unknown";
    }
  }

  private static String fingerprint(String text) {
    String normal = text.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").strip();
    try {
      byte[] hash = MessageDigest.getInstance("SHA-256").digest(normal.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(hash);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
