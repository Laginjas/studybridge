import User from "../models/User.js";
import jwt from "jsonwebtoken";

export async function verifyToken  (req, res, next) {
  const authHeader = req.headers.authorization; 
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

    const user = await User.findById(decoded.userId);

    if (!user || user.tokenVersion !== decoded.tokenVersion){
        return res.status(401).json({ error : "Session has been invalidated, please log in again"})
    }

    req.user = decoded;

    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token has expired, please log in again" });
    }
    return res.status(401).json({ error: "Invalid token" });
  }
}