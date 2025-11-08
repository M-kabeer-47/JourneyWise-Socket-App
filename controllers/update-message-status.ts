import { messages } from "../schema.ts";
import { AsyncHandler } from "../utils.ts";
import db from "../db/db.ts";
import { and, eq } from "drizzle-orm";
import { io } from "../server.ts";
export default async function updateMessageStatus({
  fromStatus,
  toStatus,
  recipientID,
}: {
  fromStatus: "sent" | "delivered" | "seen" | "deleted";
  toStatus: "sent" | "delivered" | "seen" | "deleted";
  recipientID: string;
}) {
  await AsyncHandler(async () => {
    let updatedMessages = await db
      .update(messages)
      .set({ status: toStatus })
      .where(
        and(
          eq(messages.recipientID, recipientID),
          eq(messages.status, fromStatus)
        )
      )
      .returning();

    // I need distinct senderIDs to notify only once per sender, but in one query
    const distinctSenderIDs = Array.from(
      new Set(
        updatedMessages.map((msg) => {
          return msg.senderID;
        })
      )
    );
    const messagesBySender = distinctSenderIDs.map((senderID) => {
      return {
        senderID,
        messages: updatedMessages.filter((msg) => msg.senderID === senderID),
      };
    });

    console.log("Notifying senders:", distinctSenderIDs);
    messagesBySender.forEach(({ senderID, messages }) => {
      io.to(`user_${senderID}`).emit("messageStatusUpdated", {
        messages,
        recipientID,
      });
    });

    // I need distinct senderIDs to notify only once per sender, but in one query
  });
}
