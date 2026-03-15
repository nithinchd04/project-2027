import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
import json
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="PaperTrail AI Backend")

# Allow requests from the Expo app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

@app.get("/")
def read_root():
    return {"message": "PaperTrail Backend is running!"}

@app.post("/analyze")
async def analyze_document(file: UploadFile = File(...), chat_history: str = Form(None)):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not set in the environment.")

    # Read the file contents into memory
    contents = await file.read()
    
    # Initialize the Gemini client
    client = genai.Client(api_key=GEMINI_API_KEY)
    
    # Determine the mime type (Gemini supports image/jpeg, image/png, application/pdf, etc.)
    mime_type = file.content_type
    if not mime_type:
        mime_type = "image/jpeg" # fallback
        
    try:
        # We need to construct the Part object to pass the raw bytes to Gemini
        document_part = types.Part.from_bytes(
            data=contents,
            mime_type=mime_type,
        )

        prompt = """
        You are an expert consumer protection advocate helping an everyday person.
        I have provided an image or PDF of a document (like a bill, ticket, or notice).
        
        1. Briefly analyze the document to understand what it is.
        2. Draft a dispute letter or response on my behalf.
           - CRITICAL: Make the letter concise, clear, and very easy for a normal person to read.
           - DO NOT use overly long, confusing, or complex "legalese". Use plain English.
           - Use a polite but firm tone with good, clear communication. Get straight to the point.
           - Keep the letter short (under 3 brief paragraphs).
           - EXTREMELY IMPORTANT: DO NOT invent, hallucinate, or include personal details (like names, addresses, phone numbers, or emails) unless they are explicitly written on the document I provided. If a detail is missing, use a simple placeholder like [Your Name] or [Your Phone Number].
        """

        if chat_history:
            try:
                history = json.loads(chat_history)
                prompt += f"\n\nThe user has provided feedback on previous drafts. Please incorporate their requests into your new draft:\nChat History:\n{json.dumps(history, indent=2)}\n"
            except Exception as e:
                print(f"Error parsing chat history: {e}")
                pass

        prompt += """
        Please format your response strictly as JSON with this structure:
        {
          "summary": "1 simple sentence explaining the situation and angle",
          "draft_letter": "The concise, plain-English text of the letter ready to send"
        }
        """

        # Call the Gemini 2.5 Flash model
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[document_part, prompt],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )

        # The response.text will be the JSON string requested
        return {"status": "success", "result": response.text}

    except Exception as e:
        print(f"Error during Gemini processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))
