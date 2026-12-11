import {index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid} from 'drizzle-orm/pg-core'

// Mirrors the original JetFormBuilder "Booking Form" on /contact-and-booking/.
export const enquiryStatus = pgEnum('enquiry_status', ['new', 'read', 'replied', 'archived', 'spam'])
export const emailStatus = pgEnum('email_status', ['pending', 'sent', 'failed'])

export const enquiries = pgTable(
  'enquiries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    createdAt: timestamp('created_at', {withTimezone: true}).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', {withTimezone: true})
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    serviceType: text('service_type'), // Dance | Photography | Videography | Other
    serviceOption: text('service_option'), // dependent select, e.g. "Private Coaching"
    message: text('message'),
    sourcePath: text('source_path'),
    status: enquiryStatus('status').notNull().default('new'),
    emailStatus: emailStatus('email_status').notNull().default('pending'),
    emailError: text('email_error'),
    emailSentAt: timestamp('email_sent_at', {withTimezone: true}),
    // sha256(email + message + UTC day) — blocks accidental double submits
    dedupeKey: text('dedupe_key').notNull(),
    // sha256(ip + secret salt) — for rate limiting without storing raw IPs
    ipHash: text('ip_hash'),
  },
  (t) => [
    uniqueIndex('enquiries_dedupe_key_idx').on(t.dedupeKey),
    index('enquiries_created_at_idx').on(t.createdAt),
    index('enquiries_status_idx').on(t.status),
    index('enquiries_ip_hash_created_idx').on(t.ipHash, t.createdAt),
  ],
)

export type Enquiry = typeof enquiries.$inferSelect
export type NewEnquiry = typeof enquiries.$inferInsert
