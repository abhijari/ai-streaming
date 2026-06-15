import OpenAI from "openai";
import { env } from "../../config/env.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Groq from "groq-sdk";

export const openai = new OpenAI({
  apiKey: env.OPENAI_API_KEY,
});

export const gemenai = new GoogleGenerativeAI(env.GOOGLE_AI_API_KEY)

export const groqai = new Groq({
  apiKey: env.GROQ_API_KEY,
});