import express from "express";
import cors from "cors";
import { clerkMiddleware } from "./middlewares/auth.js";
import notesRouter from "./routes/notes.js";
import collectionsRouter from "./routes/collections.js";
import tagsRouter from "./routes/tags.js";
import userRouter from "./routes/user.js";
import emailRouter from "./routes/email.js";
import unsubscribeRouter from "./routes/unsubscribe.js";
import billingRouter, { billingWebhook } from "./routes/billing.js";


export function createApp() {
  const app = express();

  // Signature verification needs the exact bytes Dodo signed. This route is
  // registered before express.json() and before Clerk, which has no session.
  app.post(
    "/billing/webhook",
    express.raw({ type: "application/json" }),
    billingWebhook,
  );

  app.use(express.json());

  app.use(cors({
    origin: true,
    credentials: true,
  }));

  // const allowlist = (
  //   process.env.CORS_ORIGINS
  //     ? process.env.CORS_ORIGINS.split(",")
  //     : [
  //         // production
  //         "https://brainexpo.me",
  //         "https://www.brainexpo.me",
  //         // local dev
  //         "http://localhost:5173",
  //         "http://localhost:3000",
  //       ]
  // )
  //   .map((s) => s.trim())
  //   .filter(Boolean);

  // app.use(
  //   cors({
  //     origin: (origin, cb) => {
  //       // Non-browser / same-origin requests may have no Origin header.
  //       if (!origin) return cb(null, true);
  //       if (allowlist.includes(origin)) return cb(null, true);
  //       return cb(null, false);
  //     },
  //     credentials: true,
  //     allowedHeaders: ["Content-Type", "Authorization"],
  //   }),
  // );
  // Liveness probe for the landing-page warm-up ping. Mounted before Clerk so
  // it needs no token, and it touches no database — the point is only to get
  // the sleeping instance booted, not to report on its dependencies.
  app.get("/health", (_req, res) => {
    console.log("Health check");
    console.log("API is warmed up!");
    res.status(200).json({ ok: true });
  });

  app.use(clerkMiddleware());

  app.use("/user", userRouter);
  app.use("/notes", notesRouter);
  app.use("/collections", collectionsRouter);
  app.use("/tags", tagsRouter);
  app.use("/email", emailRouter);
  app.use("/unsubscribe", unsubscribeRouter);
  app.use("/billing", billingRouter);

  return app;
}

