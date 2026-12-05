
import jwt from "jsonwebtoken";

const protect = (req, res, next) => {
  try {
    const token = req.cookies?.robinToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in to view these messages.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "robin") {
      return res.status(403).json({
        success: false,
        message: "Access denied.",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
  }
};

export default protect;
