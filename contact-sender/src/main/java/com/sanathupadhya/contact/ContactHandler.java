package com.sanathupadhya.contact;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.nio.ByteBuffer;
import java.util.Map;
import java.util.function.LongSupplier;
import java.util.stream.Collectors;

/**
 * POST /api/contact. The page's script asks for JSON and shows the answer next to the form; a
 * browser without the script gets a redirect to a plain "sent" or "not sent" page.
 *
 * <p>JSON answers are {"status": ...}:
 * <ul>
 *   <li>sent: it went out (also what a bot is told, so it learns nothing)
 *   <li>invalid: with "errors", one sentence per field to fix
 *   <li>slow-down: this visitor sent several in a short time
 *   <li>busy: the form's limit for the day is used up
 *   <li>failed: Brevo didn't take it
 *   <li>forbidden, bad-request, too-large: not from the site's own page, or not a form post
 * </ul>
 */
final class ContactHandler implements HttpHandler {

  static final String PATH = "/api/contact";
  static final int MAX_BODY_BYTES = 16 * 1024;
  static final String SENT_PAGE = "/contact/sent/";
  static final String NOT_SENT_PAGE = "/contact/not-sent/";

  private final Config config;
  private final Mailer mailer;
  private final RateLimiter limiter;
  private final LongSupplier clock;

  ContactHandler(Config config, Mailer mailer, RateLimiter limiter, LongSupplier clock) {
    this.config = config;
    this.mailer = mailer;
    this.limiter = limiter;
    this.clock = clock;
  }

  @Override
  public void handle(HttpExchange ex) throws IOException {
    try (ex) {
      if (!PATH.equals(ex.getRequestURI().getPath())) {
        answer(ex, 404, "not-found", true);
        return;
      }
      if (!"POST".equals(ex.getRequestMethod())) {
        ex.getResponseHeaders().set("Allow", "POST");
        answer(ex, 405, "method-not-allowed", true);
        return;
      }
      boolean json = wantsJson(ex);

      // Only the site's own page may post here (browsers send Origin on every POST).
      String origin = ex.getRequestHeaders().getFirst("Origin");
      String fetchSite = ex.getRequestHeaders().getFirst("Sec-Fetch-Site");
      if ((origin != null && !origin.equals(config.allowedOrigin()))
          || "cross-site".equalsIgnoreCase(fetchSite)) {
        Log.line("refused other-origin");
        answer(ex, 403, "forbidden", json);
        return;
      }
      String type = ex.getRequestHeaders().getFirst("Content-Type");
      if (type == null || !type.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
        answer(ex, 415, "bad-request", json);
        return;
      }

      String body = readBody(ex.getRequestBody());
      if (body == null) {
        answer(ex, 413, "too-large", json);
        return;
      }
      Map<String, String> fields;
      try {
        fields = ContactForm.parse(body);
      } catch (IllegalArgumentException e) {
        answer(ex, 400, "bad-request", json);
        return;
      }

      switch (ContactForm.check(fields)) {
        case ContactForm.Spam spam -> {
          Log.line("dropped " + spam.reason());
          answer(ex, 200, "sent", json);
        }
        case ContactForm.Invalid invalid -> {
          Log.line("invalid " + String.join(",", invalid.errors().keySet()));
          if (json) {
            String errors = invalid.errors().entrySet().stream()
                .map(e -> Json.str(e.getKey()) + ":" + Json.str(e.getValue()))
                .collect(Collectors.joining(",", "{", "}"));
            send(ex, 400, "{\"status\":\"invalid\",\"errors\":" + errors + "}");
          } else {
            redirect(ex, NOT_SENT_PAGE);
          }
        }
        case ContactForm.Valid valid -> deliver(ex, valid.message(), json);
      }
    }
  }

  private void deliver(HttpExchange ex, ContactForm.Message m, boolean json) throws IOException {
    String visitor = RateLimiter.visitorKey(clientAddress(ex));
    long now = clock.getAsLong();
    switch (limiter.admit(visitor, m.text(), now)) {
      case DUPLICATE -> {
        Log.line("dropped duplicate");
        answer(ex, 200, "sent", json);
      }
      case SLOW_DOWN -> {
        Log.line("refused slow-down");
        answer(ex, 429, "slow-down", json);
      }
      case BUSY -> {
        Log.line("refused busy (daily limit " + config.dailyLimit() + ")");
        answer(ex, 429, "busy", json);
      }
      case OK -> {
        if (mailer.send(m)) {
          limiter.sent(m.text(), now);
          Log.line("sent");
          answer(ex, 200, "sent", json);
        } else {
          Log.line("failed");
          answer(ex, 502, "failed", json);
        }
      }
    }
  }

  /** Caddy puts the visitor's address in X-Forwarded-For; the port is open on 127.0.0.1 only. */
  private static String clientAddress(HttpExchange ex) {
    String forwarded = ex.getRequestHeaders().getFirst("X-Forwarded-For");
    if (forwarded != null && !forwarded.isBlank()) {
      String[] hops = forwarded.split(",");
      return hops[hops.length - 1].trim();
    }
    return ex.getRemoteAddress().getAddress().getHostAddress();
  }

  private static boolean wantsJson(HttpExchange ex) {
    String accept = ex.getRequestHeaders().getFirst("Accept");
    return accept != null && accept.contains("application/json");
  }

  /** The body as UTF-8 text, or null if it's over the size limit. Bad UTF-8 counts as empty. */
  private static String readBody(InputStream in) throws IOException {
    byte[] bytes = in.readNBytes(MAX_BODY_BYTES + 1);
    if (bytes.length > MAX_BODY_BYTES) {
      return null;
    }
    try {
      return StandardCharsets.UTF_8.newDecoder()
          .onMalformedInput(CodingErrorAction.REPORT)
          .onUnmappableCharacter(CodingErrorAction.REPORT)
          .decode(ByteBuffer.wrap(bytes))
          .toString();
    } catch (CharacterCodingException e) {
      return "";
    }
  }

  private static void answer(HttpExchange ex, int code, String status, boolean json) throws IOException {
    if (json) {
      send(ex, code, "{\"status\":" + Json.str(status) + "}");
    } else {
      redirect(ex, "sent".equals(status) ? SENT_PAGE : NOT_SENT_PAGE);
    }
  }

  private static void redirect(HttpExchange ex, String path) throws IOException {
    ex.getResponseHeaders().set("Location", path);
    ex.getResponseHeaders().set("Cache-Control", "no-store");
    ex.sendResponseHeaders(303, -1);
  }

  private static void send(HttpExchange ex, int code, String json) throws IOException {
    byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
    ex.getResponseHeaders().set("Content-Type", "application/json");
    ex.getResponseHeaders().set("Cache-Control", "no-store");
    ex.sendResponseHeaders(code, bytes.length);
    try (OutputStream out = ex.getResponseBody()) {
      out.write(bytes);
    }
  }
}
