import express from "express";
import { loginUser, registerUser } from "../services/dataStore.js";

const router = express.Router();

router.post("/register", async (request, response) => {
  try {
    const { name, email, password, role } = request.body;
    if (!name || !email || !password) {
      return response.status(400).json({ message: "Name, email, and password are required." });
    }

    const result = await registerUser({ name, email, password, role });
    response.status(201).json(result);
  } catch (error) {
    response.status(400).json({ message: error.message });
  }
});

router.post("/login", async (request, response) => {
  try {
    const { email, password } = request.body;
    if (!email || !password) {
      return response.status(400).json({ message: "Email and password are required." });
    }

    const result = await loginUser({ email, password });
    response.json(result);
  } catch (error) {
    response.status(401).json({ message: error.message });
  }
});

export default router;
