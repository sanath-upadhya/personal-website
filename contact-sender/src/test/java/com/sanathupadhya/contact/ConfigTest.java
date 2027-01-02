package com.sanathupadhya.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ConfigTest {
  @TempDir Path dir;

  private static Map<String, String> base() {
    Map<String, String> env = new HashMap<>();
    env.put("CONTACT_TO", "inbox@example.com");
    env.put("SENDER_EMAIL", "no-reply@example.org");
    return env;
  }

  @Test
  void keyFromTheEnvironment() {
    Map<String, String> env = base();
    env.put("BREVO_API_KEY", " env-key ");
    assertEquals("env-key", Config.fromEnv(env).brevoApiKey());
  }

  @Test
  void keyFromAFileWinsOverTheEnvironment() throws Exception {
    Path file = dir.resolve("BREVO_API_KEY");
    Files.writeString(file, "file-key\n");
    Map<String, String> env = base();
    env.put("BREVO_API_KEY", "env-key");
    env.put("BREVO_API_KEY_FILE", file.toString());
    assertEquals("file-key", Config.fromEnv(env).brevoApiKey());
  }

  @Test
  void aMissingKeyFileStopsTheStart() {
    Map<String, String> env = base();
    env.put("BREVO_API_KEY_FILE", dir.resolve("missing").toString());
    assertThrows(IllegalStateException.class, () -> Config.fromEnv(env));
  }

  @Test
  void anEmptyKeyFileStopsTheStart() throws Exception {
    Path file = dir.resolve("BREVO_API_KEY");
    Files.writeString(file, "");
    Map<String, String> env = base();
    env.put("BREVO_API_KEY_FILE", file.toString());
    assertThrows(IllegalStateException.class, () -> Config.fromEnv(env));
  }
}
