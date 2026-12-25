import { existsSync } from "node:fs";

// Live tests read SARVAM_API_KEY from .env (never printed).
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.SARVAM_API_KEY) throw new Error("Live tests need SARVAM_API_KEY in .env");
