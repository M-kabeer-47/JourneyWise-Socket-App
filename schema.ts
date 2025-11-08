import {
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
  date,
  jsonb,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull(),
  image: text("image"),
  bio: text("bio"),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
  twoFactorEnabled: boolean("twoFactorEnabled"),
  country: text("country"),
  phoneNumber: text("phoneNumber"),
  phoneNumberVerified: boolean("phoneNumberVerified").default(false),
  dob: date("dob"),
  role: text("role").notNull().default("user"),
  banned: boolean("banned").default(false),
  banReason: text("banReason"),
  banExpires: timestamp("banExpires"),
});
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey(),
  senderID: text("senderID")
    .notNull()
    .references(() => user.id),
  recipientID: text("recipientID")
    .notNull()
    .references(() => user.id),
  attachments: jsonb("attachments"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  status: text({ enum: ["sent", "delivered", "seen", "deleted"] }).notNull(),
  message: text("message").notNull(),
});

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userID: text("userID")
    .notNull()
    .references(() => user.id),
  message: text("message").notNull(),
  type: text({ enum: ["booking", "message", "reminder", "alert"] }).notNull(),
  isRead: boolean("isRead").notNull(),
  createdAt: timestamp("createdAt").notNull().default(new Date()),
});
