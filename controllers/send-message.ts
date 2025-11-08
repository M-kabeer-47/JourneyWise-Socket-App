import type { Server, Socket } from "socket.io";
import db from "../db/db.ts";
import { messages } from "../schema.ts";
import { io } from "../server.ts";
export default async function sendMessage({
  socket,
  data,
  callback,
  onlineUserIDs,
}: {
  socket: Socket;
  onlineUserIDs: string[];
  data: {
    id: string;
    recipientID: string;
    message: string;
    attachments?: any;
  };
  callback: (response: { status: "ok" | "error" }) => void;
}) {
  try {
    console.log(
      `message from ${socket.id}: ${data.message} with userID ${socket.data.userID}`
    );
    // 1. Save to DB first
    let messageStatus: "sent" | "delivered" | "seen" | "deleted" = "sent";
    if (onlineUserIDs.includes(data.recipientID)) {
      messageStatus = "delivered";
    }
    const [savedMessage] = await db
      .insert(messages)
      .values({
        id:data.id,
        senderID: socket.data.userID,
        recipientID: data.recipientID,
        message: data.message,
        attachments: data.attachments || null,
        status: messageStatus,
      })
      .returning(); // Get the inserted row with DB-generated values

    callback({ status: "ok" });
    // 2. Emit to recipient with actual DB data
    io.to(`user_${data.recipientID}`).emit("message", savedMessage);

    // 3. Confirm to sender
    socket.emit("messageDelivered", savedMessage);
  } catch (error) {
    console.error("Error saving message:", error);
    // 4. Notify sender of failure
    callback({ status: "error" });
  }
}
