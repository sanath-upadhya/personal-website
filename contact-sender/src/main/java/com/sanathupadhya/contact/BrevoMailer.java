package com.sanathupadhya.contact;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Sends through Brevo's transactional email API (POST /v3/smtp/email).
 *
 * <p>The mail comes from the fixed sender in the settings and goes to the fixed inbox in the
 * settings. The visitor's address is only the Reply-To, after {@link ContactForm} checked it, so
 * pressing Reply answers them. The body is plain text only; nothing they type becomes HTML.
 */
final class BrevoMailer implements Mailer {

  private final Config config;
  private final HttpClient http;

  BrevoMailer(Config config) {
    this.config = config;
    this.http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .proxy(HttpClient.Builder.NO_PROXY)
        .build();
  }

  @Override
  public boolean send(ContactForm.Message m) {
    HttpRequest request = HttpRequest.newBuilder(config.brevoUrl())
        .timeout(Duration.ofSeconds(10))
        .header("api-key", config.brevoApiKey())
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString(requestBody(config, m)))
        .build();
    try {
      HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() / 100 == 2) {
        return true;
      }
      // Brevo's error answers say what's wrong (a revoked key, an IP it doesn't know, a sender it
      // hasn't verified) and hold no secrets; the message itself is never logged.
      String why = response.body() == null ? "" : response.body().replaceAll("\\s+", " ");
      Log.line("brevo refused status=" + response.statusCode() + " " + why.substring(0, Math.min(300, why.length())));
      return false;
    } catch (IOException e) {
      Log.line("brevo unreachable " + e.getClass().getSimpleName());
      return false;
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      return false;
    }
  }

  static String requestBody(Config c, ContactForm.Message m) {
    String subject = "Website message from " + m.name();
    String text = "Name: " + m.name() + "\n"
        + "Email: " + m.email() + "\n\n"
        + m.text() + "\n\n"
        + "-- \nSent from the contact form on sanathupadhya.com. Reply to this email to answer them.\n";
    return "{"
        + "\"sender\":{\"name\":" + Json.str(c.senderName()) + ",\"email\":" + Json.str(c.senderEmail()) + "},"
        + "\"to\":[{\"email\":" + Json.str(c.contactTo()) + "}],"
        + "\"replyTo\":{\"email\":" + Json.str(m.email()) + "},"
        + "\"subject\":" + Json.str(subject) + ","
        + "\"textContent\":" + Json.str(text) + ","
        + "\"tags\":[\"website-contact\"]"
        + "}";
  }
}
