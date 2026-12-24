package com.sanathupadhya.contact;

/** Sends one checked message to my inbox. */
interface Mailer {

  /** True once the mail service has accepted the message. */
  boolean send(ContactForm.Message message);
}
