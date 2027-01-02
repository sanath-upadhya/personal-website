package com.sanathupadhya.contact;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Settings, all from environment variables (the env file on the server, see the README), except
 * that the Brevo key can come from a file instead: BREVO_API_KEY_FILE, which the server's OpenBao
 * fills (docker-compose.openbao.yml). Nothing here is ever logged, since the Brevo key and the
 * inbox address are among them.
 */
record Config(
    String brevoApiKey,
    URI brevoUrl,
    String contactTo,
    String senderEmail,
    String senderName,
    String allowedOrigin,
    String bind,
    int port,
    int dailyLimit,
    boolean dryRun) {

  static Config fromEnv(Map<String, String> env) {
    boolean dryRun = Boolean.parseBoolean(env.getOrDefault("DRY_RUN", "false"));
    String key = brevoApiKey(env);
    if (key.isEmpty() && !dryRun) {
      throw new IllegalStateException("BREVO_API_KEY is not set (or set DRY_RUN=true)");
    }
    return new Config(
        key,
        URI.create(env.getOrDefault("BREVO_URL", "https://api.brevo.com/v3/smtp/email")),
        required(env, "CONTACT_TO"),
        required(env, "SENDER_EMAIL"),
        env.getOrDefault("SENDER_NAME", "sanathupadhya.com").trim(),
        env.getOrDefault("ALLOWED_ORIGIN", "https://sanathupadhya.com").trim(),
        env.getOrDefault("BIND", "0.0.0.0"),
        Integer.parseInt(env.getOrDefault("PORT", "3300")),
        Integer.parseInt(env.getOrDefault("DAILY_LIMIT", "30")),
        dryRun);
  }

  /** From the file BREVO_API_KEY_FILE names, if set (then BREVO_API_KEY is ignored), else BREVO_API_KEY. */
  static String brevoApiKey(Map<String, String> env) {
    String file = env.getOrDefault("BREVO_API_KEY_FILE", "").trim();
    if (file.isEmpty()) {
      return env.getOrDefault("BREVO_API_KEY", "").trim();
    }
    try {
      return Files.readString(Path.of(file)).trim();
    } catch (IOException e) {
      throw new IllegalStateException("BREVO_API_KEY_FILE (" + file + ") can't be read", e);
    }
  }

  private static String required(Map<String, String> env, String name) {
    String value = env.getOrDefault(name, "").trim();
    if (value.isEmpty()) {
      throw new IllegalStateException(name + " is not set");
    }
    return value;
  }
}
