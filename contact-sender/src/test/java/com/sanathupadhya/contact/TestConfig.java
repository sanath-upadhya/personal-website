package com.sanathupadhya.contact;

import java.net.URI;

final class TestConfig {
  private TestConfig() {}

  static Config with(URI brevoUrl, int dailyLimit) {
    return new Config("test-key", brevoUrl, "inbox@example.com", "no-reply@example.org",
        "sanathupadhya.com", "https://sanathupadhya.com", "127.0.0.1", 0, dailyLimit, false);
  }
}
