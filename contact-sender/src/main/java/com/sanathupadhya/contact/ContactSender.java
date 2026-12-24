package com.sanathupadhya.contact;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

/**
 * The contact form's sender: a small HTTP server that Caddy forwards /api/contact to. See
 * contact-sender/README.md for how it runs on the server.
 */
public final class ContactSender {

  private ContactSender() {}

  public static void main(String[] args) throws IOException {
    Config config = Config.fromEnv(System.getenv());
    Mailer mailer = config.dryRun()
        ? m -> {
            Log.line("dry run: would send " + m.text().length() + " characters");
            return true;
          }
        : new BrevoMailer(config);
    HttpServer server = start(config, mailer, new RateLimiter(config.dailyLimit()));
    Log.line("listening on " + config.bind() + ":" + server.getAddress().getPort()
        + (config.dryRun() ? " (dry run: nothing is sent)" : ""));
  }

  static HttpServer start(Config config, Mailer mailer, RateLimiter limiter) throws IOException {
    HttpServer server = HttpServer.create(new InetSocketAddress(config.bind(), config.port()), 16);
    server.createContext(ContactHandler.PATH,
        new ContactHandler(config, mailer, limiter, System::currentTimeMillis));
    server.createContext("/healthz", ex -> {
      try (ex) {
        byte[] ok = "ok".getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(200, ok.length);
        try (OutputStream out = ex.getResponseBody()) {
          out.write(ok);
        }
      }
    });
    // A few threads: each request waits at most ~10 s on Brevo.
    server.setExecutor(Executors.newFixedThreadPool(4));
    server.start();
    return server;
  }
}
