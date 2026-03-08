"""
AI service that handles interactions with the GROQ API.
Provides summarization, Q&A, and quiz generation capabilities.
"""

import json
import logging
from typing import List, Dict, Optional

from groq import AsyncGroq, APIError

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def _get_client() -> AsyncGroq:
    """Create an async GROQ client."""
    if not settings.groq_api_key or settings.groq_api_key == "your-groq-api-key-here":
        raise RuntimeError(
            "GROQ_API_KEY is not configured. Please set it in your .env file."
        )
    return AsyncGroq(api_key=settings.groq_api_key)


async def summarize_text(content: str) -> str:
    """Generate a concise summary of the given study content."""
    client = _get_client()
    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert study assistant. Summarize the following study notes "
                        "into clear, concise key points. Use bullet points where appropriate. "
                        "Focus on the most important concepts, definitions, and relationships."
                    ),
                },
                {"role": "user", "content": content},
            ],
            temperature=0.3,
            max_tokens=1024,
        )
        return response.choices[0].message.content
    except APIError as e:
        logger.error(f"GROQ API error during summarization: {e}")
        raise RuntimeError(f"AI service error: {e.message}")


async def ask_question(question: str, context: str, history: Optional[List[Dict]] = None) -> str:
    """Answer a question based on the provided study note context."""
    client = _get_client()

    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert study assistant helping a student understand their notes. "
                "Answer questions based on the provided study material. If the question cannot "
                "be answered from the provided context, say so clearly and offer to help in "
                "another way. Be concise but thorough."
                f"\n\n--- STUDY NOTES ---\n{context}\n--- END NOTES ---"
            ),
        },
    ]

    # Include conversation history if provided
    if history:
        for msg in history:
            messages.append({"role": msg["role"], "content": msg["content"]})

    messages.append({"role": "user", "content": question})

    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=messages,
            temperature=0.4,
            max_tokens=1024,
        )
        return response.choices[0].message.content
    except APIError as e:
        logger.error(f"GROQ API error during Q&A: {e}")
        raise RuntimeError(f"AI service error: {e.message}")


async def generate_quiz_questions(content: str, num_questions: int = 5) -> List[Dict]:
    """
    Generate multiple-choice quiz questions from study material.
    Returns a list of dicts with keys: question_text, options, correct_answer, explanation.
    """
    client = _get_client()

    prompt = (
        f"Based on the following study material, generate exactly {num_questions} "
        "multiple-choice questions to test a student's understanding.\n\n"
        "Return ONLY a valid JSON array. Each element must have:\n"
        '- "question_text": the question string\n'
        '- "options": an object with keys "A", "B", "C", "D" and their answer strings\n'
        '- "correct_answer": the letter of the correct option (e.g. "A")\n'
        '- "explanation": a brief explanation of why the answer is correct\n\n'
        "Do NOT include markdown code fences or any text outside the JSON array.\n\n"
        f"Study Material:\n{content}"
    )

    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a quiz generator. You MUST respond with a valid JSON array only. "
                        "No markdown, no code fences, no explanation text outside the JSON."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.5,
            max_tokens=4096,
        )

        raw = response.choices[0].message.content.strip()

        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
        if raw.endswith("```"):
            raw = raw[:-3].strip()
        if raw.startswith("json"):
            raw = raw[4:].strip()

        questions = json.loads(raw)

        # Validate structure
        validated = []
        for q in questions[:num_questions]:
            if all(k in q for k in ("question_text", "options", "correct_answer")):
                validated.append(
                    {
                        "question_text": q["question_text"],
                        "options": q["options"],
                        "correct_answer": q["correct_answer"],
                        "explanation": q.get("explanation", ""),
                    }
                )

        if not validated:
            raise ValueError("No valid questions were generated")

        return validated

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse quiz JSON: {e}")
        raise RuntimeError("AI returned invalid quiz format. Please try again.")
    except APIError as e:
        logger.error(f"GROQ API error during quiz generation: {e}")
        raise RuntimeError(f"AI service error: {e.message}")


async def chat_with_ai(message: str, context: Optional[str] = None) -> str:
    """General AI chat without specific note context."""
    client = _get_client()

    system_msg = (
        "You are a helpful AI study assistant. Help students with their studies, "
        "explain concepts, suggest study strategies, and answer academic questions."
    )
    if context:
        system_msg += f"\n\n--- STUDY NOTES ---\n{context}\n--- END NOTES ---"

    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {"role": "system", "content": system_msg},
                {"role": "user", "content": message},
            ],
            temperature=0.5,
            max_tokens=1024,
        )
        return response.choices[0].message.content
    except APIError as e:
        logger.error(f"GROQ API error during chat: {e}")
        raise RuntimeError(f"AI service error: {e.message}")
