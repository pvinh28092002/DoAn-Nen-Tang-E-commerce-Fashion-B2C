import express from "express";
import cors from "cors";
import apiRouter from "./routes/index.js";
import "dotenv/config";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { handlePayOSWebhook } from "./controllers/order.controller.js";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "../swagger-output.json" with { type: "json" };
import { expireBankReservations } from "./services/order.service.js";
const app = express();
const PORT = process.env.PORT || 5000;
const corsOptions = {
    origin: (process.env.CORS_ORIGINS ?? "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    credentials: true,
};
const production = process.env.NODE_ENV === "production";
if (production && (!process.env.FRONTEND_URL?.startsWith("https://") ||
    !corsOptions.origin.includes(process.env.FRONTEND_URL) ||
    corsOptions.origin.some(origin => !origin.startsWith("https://") || new URL(origin).origin !== origin))) {
    throw new Error("Configure trusted HTTPS origins including FRONTEND_URL");
}
//Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.post("/api/v1/payments/payos/webhook", handlePayOSWebhook);
app.use((req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    const origin = req.get("Origin");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (origin ? !corsOptions.origin.includes(origin) : production)) {
        res.status(403).json({ success: false, message: "Untrusted origin" });
        return;
    }
    next();
});
app.use(cookieParser());
//Routes
app.use("/api/v1", apiRouter);
if (!production)
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
//Error handling middleware
app.use(errorMiddleware);
// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    async function sweep() {
        try {
            await expireBankReservations();
        }
        catch {
            console.warn("Unable to check bank reservations");
        }
        setTimeout(sweep, 60_000).unref();
    }
    void sweep();
});
//# sourceMappingURL=server.js.map