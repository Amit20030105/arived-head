import express from "express";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // MongoDB Connection
  const MONGODB_URI = process.env.MONGODB_URI;
  
  if (!MONGODB_URI) {
    console.warn("WARNING: MONGODB_URI is not defined in environment variables. Database operations will fail.");
  } else {
    try {
      await mongoose.connect(MONGODB_URI);
      console.log("Connected to MongoDB");
    } catch (err) {
      console.error("MongoDB connection error:", err);
    }
  }

  // Schema
  const registrationSchema = new mongoose.Schema({
    type: { type: String, required: true, enum: ['email', 'phone'] },
    value: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  });

  const Registration = mongoose.model("Registration", registrationSchema);

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.post("/api/register", async (req, res) => {
    // Check if MongoDB is connected
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        error: "Database connection is not established. Please check your MONGODB_URI in the Settings menu." 
      });
    }

    try {
      const { type, value } = req.body;
      
      if (!type || !value) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const newRegistration = new Registration({ type, value });
      await newRegistration.save();

      res.status(201).json({ message: "Registration successful", id: newRegistration._id });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", mongodb: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
  });

  // Admin Routes
  app.get("/api/admin/registrations", async (req, res) => {
    try {
      if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ error: "Database not connected" });
      }
      const registrations = await Registration.find().sort({ createdAt: -1 });
      res.json(registrations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch registrations" });
    }
  });

  app.post("/api/admin/registrations/bulk", async (req, res) => {
    try {
      if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({ error: "Database not connected" });
      }
      const { data } = req.body;
      if (!Array.isArray(data)) {
        return res.status(400).json({ error: "Invalid data format. Expected an array." });
      }

      // Basic validation and cleaning
      const validData = data.filter(item => item.type && item.value);
      
      if (validData.length === 0) {
        return res.status(400).json({ error: "No valid data found to import." });
      }

      await Registration.insertMany(validData);
      res.json({ message: `Successfully imported ${validData.length} records.` });
    } catch (error) {
      console.error("Bulk import error:", error);
      res.status(500).json({ error: "Failed to import data" });
    }
  });

  app.delete("/api/admin/registrations/:id", async (req, res) => {
    try {
      await Registration.findByIdAndDelete(req.params.id);
      res.json({ message: "Deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
