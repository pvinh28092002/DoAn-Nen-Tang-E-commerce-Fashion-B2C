import { AppError } from "../errors/app-error.js";
export function errorMiddleware(err, req, res, next) {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
        return;
    }
    if (err instanceof Error && "code" in err && err.code === "P2025") {
        res.status(409).json({ success: false, message: "Record changed. Refresh and try again." });
        return;
    }
    console.error("Unhandled request error", req.method, err instanceof Error ? err.name : "Unknown");
    res.status(500).json({
        success: false,
        message: "Internal server error.",
    });
}
//# sourceMappingURL=error.middleware.js.map