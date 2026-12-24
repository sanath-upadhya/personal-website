package com.sanathupadhya.contact;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** One line per event on stdout (docker compose logs). Never a visitor's address, name or words. */
final class Log {

  private Log() {}

  static void line(String text) {
    System.out.println(Instant.now().truncatedTo(ChronoUnit.SECONDS) + " " + text);
  }
}
