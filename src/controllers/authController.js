const User = require("../models/User");
const generateToken = require("../utils/generateToken");

function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

function validatePassword(password) {
  return typeof password === "string" && password.length >= 8;
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    isAdmin: user.isAdmin,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function sendAuthResponse(res, statusCode, message, user) {
  res.status(statusCode).json({
    message,
    token: generateToken(user._id.toString()),
    user: sanitizeUser(user),
  });
}

async function registerUser(req, res) {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ message: "Name, email, and password are required" });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();
    const trimmedPhone = phone ? phone.trim() : "";

    if (trimmedName.length < 2) {
      res.status(400).json({ message: "Name must be at least 2 characters long" });
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      res.status(400).json({ message: "Please provide a valid email address" });
      return;
    }

    if (!validatePassword(password)) {
      res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
      return;
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      res.status(409).json({ message: "User already exists" });
      return;
    }

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      password,
    });

    sendAuthResponse(res, 201, "User registered successfully", user);
  } catch (error) {
    if (error.code === 11000) {
      res.status(409).json({ message: "User already exists" });
      return;
    }

    if (error.name === "ValidationError") {
      const firstMessage = Object.values(error.errors || {})[0]?.message;
      res.status(400).json({ message: firstMessage || "Invalid input" });
      return;
    }

    if (error.name === "MongoServerError" && error.codeName === "Unauthorized") {
      res.status(500).json({ message: "Database authorization failed" });
      return;
    }

    const includeDetails = process.env.NODE_ENV !== "production";
    res.status(500).json({
      message: "Failed to register user",
      ...(includeDetails ? { details: error.message } : {}),
    });
  }
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      res.status(400).json({ message: "Please provide a valid email address" });
      return;
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    sendAuthResponse(res, 200, "Login successful", user);
  } catch (error) {
    const includeDetails = process.env.NODE_ENV !== "production";
    res.status(500).json({
      message: "Failed to login user",
      ...(includeDetails ? { details: error.message } : {}),
    });
  }
}

function getCurrentUser(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
