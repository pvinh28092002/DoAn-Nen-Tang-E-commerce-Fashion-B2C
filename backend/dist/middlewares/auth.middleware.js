import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../errors/app-error.js";
export function authenticate(req, res, next) {
    try {
        const token = req.cookies.token;
        if (!token) {
            next(new AppError(401, "Authentication required"));
            return;
        }
        const payload = verifyToken(token);
        if (typeof payload.sub !== "string" || !payload.sub)
            throw new Error("Missing user ID");
        req.user = {
            id: payload.sub,
            role: payload.role,
        };
        next();
    }
    catch (error) {
        if (error instanceof AppError) {
            next(error);
            return;
        }
        next(new AppError(401, "Invalid or expired token"));
    }
}
//# sourceMappingURL=auth.middleware.js.map