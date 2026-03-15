import { Platform } from 'react-native';

// Standard local development URL. 
// Note: Android emulator uses 10.0.2.2 to access localhost.
const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8000/analyze' : 'http://localhost:8000/analyze';

export const uploadDocumentToAI = async (fileObj: any, chatHistory?: any[]) => {
  try {
    const formData = new FormData();
    formData.append('file', fileObj);
    if (chatHistory && chatHistory.length > 0) {
      formData.append('chat_history', JSON.stringify(chatHistory));
    }
    
    const response = await fetch(API_URL, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json',
        // Note: Do not manually set Content-Type to multipart/form-data.
        // fetch automatically sets it along with the correct boundary!
      },
    });
    
    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Server error (${response.status}): ${errText}`);
    }
    
    const data = await response.json();
    if (data.status === 'success') {
      try {
        // Gemini returns the raw JSON string from our strict prompt format
        // Depending on prompt strictness, it might wrap it in ```json ... ``` blocks.
        let rawJSON = data.result;
        if (rawJSON.startsWith("```json")) {
            rawJSON = rawJSON.substring(7, rawJSON.length - 3).trim();
        } else if (rawJSON.startsWith("```")) {
            rawJSON = rawJSON.substring(3, rawJSON.length - 3).trim();
        }
        const parsedResult = JSON.parse(rawJSON);
        return { success: true, ...parsedResult };
      } catch (parseError) {
          console.error("Failed to parse Gemini output:", parseError, "Raw Data:", data.result);
          throw new Error("AI returned invalid JSON.");
      }
    } else {
      throw new Error(data.detail || "Unknown AI Processing Error");
    }
  } catch (error) {
    console.error("Upload error:", error);
    throw error;
  }
};
