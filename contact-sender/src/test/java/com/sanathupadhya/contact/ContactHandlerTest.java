package com.sanathupadhya.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ContactHandlerTest {

  private static final String GOOD =
      "name=Ada&email=ada%40example.com&message=Hello+Sanath%2C+nice+site!&website=&elapsed=9000";

  private HttpServer server;
  private final List<ContactForm.Message> sent = new CopyOnWriteArrayList<>();
  private final AtomicBoolean brevoUp = new AtomicBoolean(true);
  private final HttpClient http = HttpClient.newBuilder().proxy(HttpClient.Builder.NO_PROXY).build();

  @BeforeEach
  void start() throws IOException {
    Mailer fake = m -> {
      if (!brevoUp.get()) {
        return false;
      }
      sent.add(m);
      return true;
    };
    server = ContactSender.start(TestConfig.with(URI.create("http://unused"), 30), fake, new RateLimiter(30));
  }

  @AfterEach
  void stop() {
    server.stop(0);
  }

  private HttpResponse<String> post(String body, String... headers) throws Exception {
    HttpRequest.Builder b = HttpRequest.newBuilder(
            URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/api/contact"))
        .header("Content-Type", "application/x-www-form-urlencoded")
        .POST(HttpRequest.BodyPublishers.ofString(body));
    for (int i = 0; i < headers.length; i += 2) {
      b.header(headers[i], headers[i + 1]);
    }
    return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
  }

  private static final String[] PAGE = {"Accept", "application/json", "Origin", "https://sanathupadhya.com",
      "X-Forwarded-For", "203.0.113.7"};

  @Test
  void sendsAndAnswersJson() throws Exception {
    var r = post(GOOD, PAGE);
    assertEquals(200, r.statusCode());
    assertEquals("{\"status\":\"sent\"}", r.body());
    assertEquals("application/json", r.headers().firstValue("Content-Type").orElse(""));
    assertEquals(1, sent.size());
    assertEquals("ada@example.com", sent.get(0).email());
  }

  @Test
  void withoutTheScriptItRedirects() throws Exception {
    var r = post(GOOD, "X-Forwarded-For", "203.0.113.8");
    assertEquals(303, r.statusCode());
    assertEquals("/contact/sent/", r.headers().firstValue("Location").orElse(""));

    r = post("name=&email=&message=", "X-Forwarded-For", "203.0.113.8");
    assertEquals(303, r.statusCode());
    assertEquals("/contact/not-sent/", r.headers().firstValue("Location").orElse(""));
  }

  @Test
  void fieldErrorsComeBackForThePage() throws Exception {
    var r = post("name=Ada&email=nope&message=hi", PAGE);
    assertEquals(400, r.statusCode());
    assertTrue(r.body().startsWith("{\"status\":\"invalid\",\"errors\":{"), r.body());
    assertTrue(r.body().contains("\"email\":\"That email address doesn't look right.\""), r.body());
    assertTrue(r.body().contains("\"message\":"), r.body());
    assertEquals(0, sent.size());
  }

  @Test
  void botsAreToldItWentButNothingGoes() throws Exception {
    var r = post(GOOD.replace("website=", "website=http%3A%2F%2Fspam"), PAGE);
    assertEquals("{\"status\":\"sent\"}", r.body());
    r = post(GOOD.replace("elapsed=9000", "elapsed=200"), PAGE);
    assertEquals("{\"status\":\"sent\"}", r.body());
    assertEquals(0, sent.size());
  }

  @Test
  void otherSitesCantPost() throws Exception {
    var r = post(GOOD, "Accept", "application/json", "Origin", "https://evil.example");
    assertEquals(403, r.statusCode());
    r = post(GOOD, "Accept", "application/json", "Sec-Fetch-Site", "cross-site");
    assertEquals(403, r.statusCode());
    assertEquals(0, sent.size());
  }

  @Test
  void onlyFormPosts() throws Exception {
    URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/api/contact");
    var get = http.send(HttpRequest.newBuilder(uri).GET().build(), HttpResponse.BodyHandlers.ofString());
    assertEquals(405, get.statusCode());
    assertEquals("POST", get.headers().firstValue("Allow").orElse(""));

    var jsonBody = http.send(HttpRequest.newBuilder(uri).header("Content-Type", "application/json").header("Accept", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString("{}")).build(), HttpResponse.BodyHandlers.ofString());
    assertEquals(415, jsonBody.statusCode());

    var other = http.send(HttpRequest.newBuilder(URI.create(uri + "/x")).GET().build(), HttpResponse.BodyHandlers.ofString());
    assertEquals(404, other.statusCode());
  }

  @Test
  void bigBodiesAreRefused() throws Exception {
    var r = post("message=" + "x".repeat(ContactHandler.MAX_BODY_BYTES), PAGE);
    assertEquals(413, r.statusCode());
    assertEquals("{\"status\":\"too-large\"}", r.body());
  }

  @Test
  void rateLimitedPerVisitor() throws Exception {
    for (int i = 0; i < 3; i++) {
      assertEquals(200, post(GOOD.replace("site!", "site+" + i), PAGE).statusCode());
    }
    var r = post(GOOD.replace("site!", "site+again"), PAGE);
    assertEquals(429, r.statusCode());
    assertEquals("{\"status\":\"slow-down\"}", r.body());
    assertEquals(200, post(GOOD.replace("site!", "site+other"), "Accept", "application/json",
        "X-Forwarded-For", "198.51.100.4").statusCode());
  }

  @Test
  void aBrevoFailureIsReported() throws Exception {
    brevoUp.set(false);
    var r = post(GOOD, PAGE);
    assertEquals(502, r.statusCode());
    assertEquals("{\"status\":\"failed\"}", r.body());
    // Trying again once Brevo is back works: the failed one wasn't remembered as sent.
    brevoUp.set(true);
    assertEquals(200, post(GOOD, PAGE).statusCode());
  }

  @Test
  void healthCheck() throws Exception {
    var r = http.send(HttpRequest.newBuilder(
        URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/healthz")).build(),
        HttpResponse.BodyHandlers.ofString());
    assertEquals(200, r.statusCode());
  }
}
