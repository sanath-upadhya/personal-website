package com.sanathupadhya.contact;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Reads and checks one form post. Nothing a visitor types ever reaches a mail header. */
final class ContactForm {

  static final int NAME_MAX = 80;
  static final int EMAIL_MAX = 254;
  static final int MESSAGE_MIN = 10;
  static final int MESSAGE_MAX = 4000;
  static final int LINKS_MAX = 3;
  /** A person needs longer than this to fill in the form; a script usually doesn't wait. */
  static final long FASTEST_HUMAN_MS = 3000;

  /** A plain address check: something@domain.tld, with no spaces, angle brackets or quotes. */
  private static final Pattern EMAIL =
      Pattern.compile("[^\\s@<>()\\[\\],;:\"\\\\]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?"
          + "(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\\.[A-Za-z]{2,63}");
  private static final Pattern LINK = Pattern.compile("(?i)https?://|www\\.");
  /** Control characters, apart from the tab and line break a message may have. */
  private static final Pattern CONTROL = Pattern.compile("[\\p{Cc}\\p{Cf}&&[^\\t\\n]]");

  private ContactForm() {}

  record Message(String name, String email, String text) {}

  sealed interface Outcome permits Valid, Invalid, Spam {}

  record Valid(Message message) implements Outcome {}

  /** Field name to a sentence the page can show next to that field. */
  record Invalid(Map<String, String> errors) implements Outcome {}

  /** Looks like a bot: answered as if it was sent, but nothing goes out. */
  record Spam(String reason) implements Outcome {}

  /** Splits an application/x-www-form-urlencoded body. Throws IllegalArgumentException if it's malformed. */
  static Map<String, String> parse(String body) {
    Map<String, String> fields = new HashMap<>();
    if (body.isEmpty()) {
      return fields;
    }
    for (String pair : body.split("&")) {
      int eq = pair.indexOf('=');
      String key = URLDecoder.decode(eq < 0 ? pair : pair.substring(0, eq), StandardCharsets.UTF_8);
      String value = eq < 0 ? "" : URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8);
      fields.putIfAbsent(key, value);
    }
    return fields;
  }

  static Outcome check(Map<String, String> fields) {
    // The hidden "website" box is off screen and hidden from screen readers; only bots fill it in.
    if (!fields.getOrDefault("website", "").isEmpty()) {
      return new Spam("honeypot");
    }
    // The page's script sets "elapsed" (milliseconds since the page loaded). Without the script it's
    // missing, which is fine.
    String elapsed = fields.getOrDefault("elapsed", "").trim();
    if (!elapsed.isEmpty()) {
      try {
        if (Long.parseLong(elapsed) < FASTEST_HUMAN_MS) {
          return new Spam("too-fast");
        }
      } catch (NumberFormatException e) {
        return new Spam("bad-elapsed");
      }
    }

    Map<String, String> errors = new LinkedHashMap<>();

    String name = fields.getOrDefault("name", "").strip();
    if (name.isEmpty()) {
      errors.put("name", "Please add your name.");
    } else if (CONTROL.matcher(name).find() || name.contains("\n") || name.contains("\t")) {
      errors.put("name", "Please write your name on one line.");
    } else if (name.codePointCount(0, name.length()) > NAME_MAX) {
      errors.put("name", "Please keep your name under " + NAME_MAX + " characters.");
    } else if (LINK.matcher(name).find()) {
      errors.put("name", "Please leave links out of your name.");
    }

    String email = fields.getOrDefault("email", "").strip();
    if (email.isEmpty()) {
      errors.put("email", "Please add an email address I can reply to.");
    } else if (email.length() > EMAIL_MAX || !EMAIL.matcher(email).matches()) {
      errors.put("email", "That email address doesn't look right.");
    }

    String text = CONTROL.matcher(fields.getOrDefault("message", "").replace("\r\n", "\n").replace('\r', '\n'))
        .replaceAll("")
        .strip();
    int length = text.codePointCount(0, text.length());
    if (length < MESSAGE_MIN) {
      errors.put("message", "Please write a message of at least " + MESSAGE_MIN + " characters.");
    } else if (length > MESSAGE_MAX) {
      errors.put("message", "Please keep the message under 4,000 characters.");
    } else if (countLinks(text) > LINKS_MAX) {
      errors.put("message", "Please include no more than " + LINKS_MAX + " links.");
    }

    return errors.isEmpty() ? new Valid(new Message(name, email, text)) : new Invalid(errors);
  }

  private static int countLinks(String text) {
    Matcher m = LINK.matcher(text);
    int n = 0;
    while (m.find()) {
      n++;
    }
    return n;
  }
}
