package com.sanathupadhya.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Against a stand-in for Brevo on localhost: nothing is ever sent for real. */
class BrevoMailerTest {

  private HttpServer fakeBrevo;
  private final AtomicReference<String> body = new AtomicReference<>();
  private final AtomicReference<String> key = new AtomicReference<>();
  private final AtomicInteger answer = new AtomicInteger(201);

  @BeforeEach
  void start() throws IOException {
    fakeBrevo = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    fakeBrevo.createContext("/v3/smtp/email", ex -> {
      try (ex) {
        key.set(ex.getRequestHeaders().getFirst("api-key"));
        body.set(new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
        byte[] out = (answer.get() == 201 ? "{\"messageId\":\"<1@x>\"}" : "{\"code\":\"unauthorized\",\"message\":\"Key not found\"}")
            .getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(answer.get(), out.length);
        ex.getResponseBody().write(out);
      }
    });
    fakeBrevo.start();
  }

  @AfterEach
  void stop() {
    fakeBrevo.stop(0);
  }

  private BrevoMailer mailer() {
    URI url = URI.create("http://127.0.0.1:" + fakeBrevo.getAddress().getPort() + "/v3/smtp/email");
    return new BrevoMailer(TestConfig.with(url, 30));
  }

  @Test
  void sendsFromTheFixedSenderWithTheVisitorAsReplyTo() {
    var m = new ContactForm.Message("Ada \"The Countess\"", "ada@example.com", "Line one\nLine \\two\" <b>");
    assertTrue(mailer().send(m));
    assertEquals("test-key", key.get());
    String json = body.get();
    assertTrue(json.contains("\"sender\":{\"name\":\"sanathupadhya.com\",\"email\":\"no-reply@example.org\"}"), json);
    assertTrue(json.contains("\"to\":[{\"email\":\"inbox@example.com\"}]"), json);
    assertTrue(json.contains("\"replyTo\":{\"email\":\"ada@example.com\"}"), json);
    assertTrue(json.contains("\"subject\":\"Website message from Ada \\\"The Countess\\\"\""), json);
    assertTrue(json.contains("Line one\\nLine \\\\two\\\" \\u003cb\\u003e"), json);
    assertFalse(json.contains("htmlContent"), json);
  }

  @Test
  void aRefusalIsAFailure() {
    answer.set(401);
    assertFalse(mailer().send(new ContactForm.Message("Ada", "ada@example.com", "Hello there!")));
  }

  @Test
  void anUnreachableServiceIsAFailure() {
    URI nowhere = URI.create("http://127.0.0.1:9/v3/smtp/email");
    assertFalse(new BrevoMailer(TestConfig.with(nowhere, 30))
        .send(new ContactForm.Message("Ada", "ada@example.com", "Hello there!")));
  }
}
