import express from "express";
import http from "http";
import { Server } from "socket.io";
import { createClient } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";
import db from "./db/db";
import { messages } from "./schema";
import { betterFetch } from "@better-fetch/fetch";
import sendMessage from "./controllers/send-message.js";
import updateMessageStatus from "./controllers/update-message-status.js";
const app = express();

const server = http.createServer(app);
export const io = new Server(server, {
  cors: {
    credentials: true,
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"],
  },
});
const pubClient = createClient({ url: "redis://localhost:6379" });
const subClient = pubClient.duplicate();
await Promise.all([pubClient.connect(), subClient.connect()]);
io.adapter(createAdapter(pubClient, subClient));

io.use(async (socket, next) => {
  let cookieHeader = socket.handshake.headers.cookie || "";
  const sessionCookie = cookieHeader
    .split(";")
    .find((c) => c.trim().startsWith("better-auth.session_token="));

  const sessionToken = sessionCookie ? sessionCookie.split("=")[1] : "";

  console.log("Session Token: ", sessionToken);
  const { data } = await betterFetch("/api/auth/get-session", {
    baseURL: "http://localhost:3000",
    headers: {
      cookie: `better-auth.session_token=${sessionToken}`,
    },
  });
  if (data?.user) {
    socket.data.userID = data?.user?.id;
  }
  console.log("Session Data: ", data);
  next();
});

io.on("connection", (socket) => {
  socket.join(`user_${socket.data.userID}`);
  console.log("a user connected:", socket.id);

  const onlineUserIDs = Array.from(io.sockets.sockets.values())
    .map((s) => s.data.userID)
    .filter(Boolean);
  io.emit("onlineUsers", onlineUserIDs);


  socket.on("sendMessage", async (data, callback) => {
    sendMessage({ socket, onlineUserIDs, data, callback });
  });

  updateMessageStatus({
    fromStatus: "sent",
    toStatus: "delivered",
    recipientID: socket.data.userID,
  });

  socket.on("disconnect", () => {
    console.log("user disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(3001, () => {
  console.log(`Server is running on port 3001`);
});

app.get("/get", (req, res) => {
  res.send("JourneyWise Socket Server is running.");
});
