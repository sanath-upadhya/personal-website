package com.sanathupadhya.contact;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ContactFormTest {

  private static Map<String, String> good() {
    Map<String, String> f = new HashMap<>();
    f.put("name", "Ada Lovelace");
    f.put("email", "ada@example.com");
    f.put("message", "Hi Sanath, I'd like to talk about a role on our team.");
    f.put("website", "");
    f.put("elapsed", "12000");
    return f;
  }

  private static Map<String, String> errors(Map<String, String> f) {
    return assertInstanceOf(ContactForm.Invalid.class, ContactForm.check(f)).errors();
  }

  @Test
  void acceptsAGoodMessage() {
    var valid = assertInstanceOf(ContactForm.Valid.class, ContactForm.check(good()));
    assertEquals("Ada Lovelace", valid.message().name());
    assertEquals("ada@example.com", valid.message().email());
  }

  @Test
  void acceptsAMessageWithoutTheScript() {
    Map<String, String> f = good();
    f.remove("elapsed");
    f.remove("website");
    assertInstanceOf(ContactForm.Valid.class, ContactForm.check(f));
  }

  @Test
  void parsesAFormBody() {
    Map<String, String> f = ContactForm.parse("name=Ada+L%C3%B6velace&email=ada%40example.com&message=a%26b%3Dc&empty");
    assertEquals("Ada Lövelace", f.get("name"));
    assertEquals("ada@example.com", f.get("email"));
    assertEquals("a&b=c", f.get("message"));
    assertEquals("", f.get("empty"));
  }

  @Test
  void firstValueWinsWhenAFieldRepeats() {
    assertEquals("one", ContactForm.parse("name=one&name=two").get("name"));
  }

  @Test
  void malformedEncodingIsRefused() {
    assertThrows(IllegalArgumentException.class, () -> ContactForm.parse("name=%zz"));
  }

  @Test
  void honeypotAndSpeedAreSpam() {
    Map<String, String> f = good();
    f.put("website", "http://spam.example");
    assertEquals("honeypot", assertInstanceOf(ContactForm.Spam.class, ContactForm.check(f)).reason());

    f = good();
    f.put("elapsed", "800");
    assertEquals("too-fast", assertInstanceOf(ContactForm.Spam.class, ContactForm.check(f)).reason());

    f = good();
    f.put("elapsed", "soon");
    assertInstanceOf(ContactForm.Spam.class, ContactForm.check(f));
  }

  @Test
  void missingFieldsAreNamed() {
    Map<String, String> e = errors(new HashMap<>());
    assertEquals(3, e.size());
    assertTrue(e.containsKey("name") && e.containsKey("email") && e.containsKey("message"));
  }

  @Test
  void lineBreaksInNameOrEmailAreRefused() {
    // These would be header injection if they ever reached a mail header.
    Map<String, String> f = good();
    f.put("name", "Ada\r\nBcc: victim@example.com");
    assertTrue(errors(f).containsKey("name"));

    f = good();
    f.put("email", "ada@example.com\r\nBcc: victim@example.com");
    assertTrue(errors(f).containsKey("email"));
  }

  @Test
  void badAddressesAreRefused() {
    for (String bad : new String[] {"ada", "ada@", "@example.com", "ada@example", "a b@example.com",
        "Ada <ada@example.com>", "ada@example.com,eve@example.com", "ada@-example.com"}) {
      Map<String, String> f = good();
      f.put("email", bad);
      assertTrue(errors(f).containsKey("email"), bad);
    }
    Map<String, String> f = good();
    f.put("email", "first.last+tag@mail.example.co.uk");
    assertInstanceOf(ContactForm.Valid.class, ContactForm.check(f));
  }

  @Test
  void lengthLimits() {
    Map<String, String> f = good();
    f.put("name", "x".repeat(ContactForm.NAME_MAX + 1));
    assertTrue(errors(f).containsKey("name"));

    f = good();
    f.put("message", "short");
    assertTrue(errors(f).containsKey("message"));

    f = good();
    f.put("message", "y".repeat(ContactForm.MESSAGE_MAX + 1));
    assertTrue(errors(f).containsKey("message"));

    f = good();
    f.put("message", "y".repeat(ContactForm.MESSAGE_MAX));
    assertInstanceOf(ContactForm.Valid.class, ContactForm.check(f));
  }

  @Test
  void tooManyLinksAndLinksInNames() {
    Map<String, String> f = good();
    f.put("message", "see https://a.example http://b.example www.c.example https://d.example");
    assertTrue(errors(f).containsKey("message"));

    f = good();
    f.put("message", "My work: https://a.example and https://b.example");
    assertInstanceOf(ContactForm.Valid.class, ContactForm.check(f));

    f = good();
    f.put("name", "Cheap pills www.example.com");
    assertTrue(errors(f).containsKey("name"));
  }

  @Test
  void controlCharactersAreTakenOutOfTheMessage() {
    Map<String, String> f = good();
    f.put("message", "Hello\u0000 there,\r\nhow are you\u202e today?");
    var valid = assertInstanceOf(ContactForm.Valid.class, ContactForm.check(f));
    assertEquals("Hello there,\nhow are you today?", valid.message().text());
  }
}
